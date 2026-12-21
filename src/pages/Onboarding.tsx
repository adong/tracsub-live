import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { FlowLayout } from '../components/Layout'
import { Badge, Button, ButtonLink, Card, Mono } from '../components/ui'
import { sampleSubscriptions, scanMaybe } from '../data/sample'
import { cycleShort, isoFromToday, shortDate, subMonthly, usd } from '../lib/format'
import { useStore } from '../store'

/** Step 2: turn on reminders. */
export function Reminders() {
  const { setReminders, session } = useStore()
  const nav = useNavigate()
  if (!session.signedIn) return <Navigate to="/welcome" replace />
  const go = (on: boolean) => {
    setReminders(on)
    nav('/onboarding/connect')
  }
  return (
    <FlowLayout title="Turn on reminders" step="Step 2 of 3" back="/signup">
      <div className="flex flex-1 flex-col justify-center gap-6">
        <div aria-hidden className="flex flex-col gap-2">
          <div className="rounded-lg bg-surface p-4 shadow-overlay">
            <p className="m-0 text-caption text-muted">Tracsub · now</p>
            <p className="m-0 font-bold">Tunebox trial ends in 2 days</p>
            <p className="m-0 text-label">Cancel now to avoid a $16.99 charge.</p>
          </div>
          <div className="mx-3 rounded-lg bg-sunken p-3 shadow-card">
            <p className="m-0 text-label text-muted">Streamly renews Friday · $15.49</p>
          </div>
        </div>
        <div>
          <h1 className="m-0 text-title font-bold">Get a heads-up before you're charged</h1>
          <p className="mt-2 mb-0 text-muted">We'll remind you 3 days before payments, trial ends and expiry dates. Change the timing anytime.</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Button block onClick={() => go(true)}>
          Turn on reminders
        </Button>
        <Button variant="ghost" block onClick={() => go(false)}>
          Not now
        </Button>
      </div>
    </FlowLayout>
  )
}

/** Step 3: connect an account. Also reachable later from Settings and the empty dashboard. */
export function Connect() {
  const { session, finishOnboarding } = useStore()
  const nav = useNavigate()
  const [choice, setChoice] = useState<'bank' | 'email' | 'manual'>('bank')
  if (!session.signedIn) return <Navigate to="/welcome" replace />
  const opts = [
    { v: 'bank' as const, icon: 'bank' as const, title: 'Bank or card', badge: 'Recommended', body: 'Finds anything you pay for with a card or bank account.' },
    { v: 'email' as const, icon: 'mail' as const, title: 'Email', body: 'Catches free trials and receipts before the first charge.' },
    { v: 'manual' as const, icon: 'edit' as const, title: 'Add one manually', body: 'For cash, checks or anything we miss.' },
  ]
  return (
    <FlowLayout title="Connect an account" step={session.onboarded ? undefined : 'Step 3 of 3'} back={session.onboarded ? '/settings' : '/onboarding/reminders'}>
      <div className="flex flex-1 flex-col gap-5">
        <div>
          <h1 className="m-0 text-title font-bold">Find your subscriptions automatically</h1>
          <p className="mt-2 mb-0 text-muted">Connect where you pay. Tracsub finds every recurring charge and keeps your list up to date.</p>
        </div>
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="sr-only">How to connect</legend>
          {opts.map((o) => (
            <label
              key={o.v}
              className={`flex cursor-pointer items-start gap-3 rounded-md border bg-surface p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${choice === o.v ? 'border-primary ring-1 ring-primary' : 'border-line'}`}
            >
              <input type="radio" name="connect" checked={choice === o.v} onChange={() => setChoice(o.v)} className="sr-only" />
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-sm bg-teal-soft text-on-teal-soft">
                <Icon name={o.icon} />
              </span>
              <span className="flex-1">
                <span className="flex items-center gap-2 font-bold">
                  {o.title} {o.badge && <Badge tone="mint">{o.badge}</Badge>}
                </span>
                <span className="block text-label text-muted">{o.body}</span>
              </span>
              <span aria-hidden className={`mt-2 h-5 w-5 flex-none rounded-full border-2 ${choice === o.v ? 'border-primary bg-primary shadow-[inset_0_0_0_3px_var(--surface)]' : 'border-line-strong'}`} />
            </label>
          ))}
        </fieldset>
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-label text-muted">
          <li className="flex gap-2"><Icon name="lock" size={18} /> You sign in on your bank's own page. Tracsub never sees or stores your password.</li>
          <li className="flex gap-2"><Icon name="check" size={18} /> Read-only. Tracsub can't move money or make payments.</li>
          <li className="flex gap-2"><Icon name="settings" size={18} /> Disconnect any account in Settings at any time.</li>
        </ul>
      </div>
      <div className="mt-6 flex flex-col gap-2">
        <Button
          block
          onClick={() => {
            if (choice === 'manual') {
              finishOnboarding()
              nav('/subscriptions/add')
            } else nav(`/onboarding/bank?kind=${choice}`)
          }}
        >
          {choice === 'bank' ? 'Connect a bank or card' : choice === 'email' ? 'Connect email' : 'Add a subscription'}
        </Button>
        {!session.onboarded && (
          <Button
            variant="ghost"
            block
            onClick={() => {
              finishOnboarding()
              nav('/')
            }}
          >
            Skip for now
          </Button>
        )}
      </div>
    </FlowLayout>
  )
}

/** The provider's own sign-in page (fictional Harbor Bank), then the consent step. */
export function BankSignIn() {
  const { session, connectAccount } = useStore()
  const nav = useNavigate()
  const [step, setStep] = useState<'signin' | 'consent'>('signin')
  const [shareChecking, setShareChecking] = useState(true)
  const [shareCard, setShareCard] = useState(true)
  const isEmail = new URLSearchParams(location.search).get('kind') === 'email'
  if (!session.signedIn) return <Navigate to="/welcome" replace />
  const provider = isEmail ? 'Postbox Mail' : 'Harbor Bank'
  const host = isEmail ? 'postbox.example' : 'harborbank.example'

  return (
    <FlowLayout title={`Sign in to ${isEmail ? 'Postbox Mail' : 'Harbor Bank'}`} back="/onboarding/connect">
      <p className="mt-0 mb-3 flex items-center gap-2 text-label font-bold text-muted">
        <span className="h-2 w-2 animate-pulse rounded-full bg-warning" /> Connecting… finish signing in to {isEmail ? 'your email' : 'your bank'}.
      </p>
      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-overlay">
        <div className="flex items-center gap-2 border-b border-line bg-sunken px-3 py-2 text-caption text-muted">
          <Icon name="lock" size={14} />
          <span className="font-bold text-ink">{host}</span>
          <span className="ml-auto">Secure sign-in, opened by Tracsub</span>
        </div>
        {step === 'signin' ? (
          <form
            className="flex flex-col gap-4 p-6"
            onSubmit={(e) => {
              e.preventDefault()
              setStep('consent')
            }}
          >
            <p className="m-0 text-heading font-black text-info">{provider}</p>
            <h1 className="m-0 text-title font-bold">Sign in to share your {isEmail ? 'receipts' : 'accounts'} with Tracsub</h1>
            <p className="m-0 rounded-md bg-info-soft p-3 text-label text-ink">Demo: {provider} is made up. Just press Sign in; the fields aren't read or saved.</p>
            <label className="flex flex-col gap-2 text-label font-bold">
              {isEmail ? 'Email' : 'Username'}
              <input autoComplete="off" name="demo-user" className="h-11 rounded-md border border-line-strong bg-surface px-3 text-body font-normal text-ink" />
            </label>
            <label className="flex flex-col gap-2 text-label font-bold">
              Password
              <input type="password" autoComplete="off" name="demo-pass" className="h-11 rounded-md border border-line-strong bg-surface px-3 text-body font-normal text-ink" />
            </label>
            <Button type="submit" block>
              Sign in
            </Button>
          </form>
        ) : (
          <div className="flex flex-col gap-4 p-6">
            <p className="m-0 text-heading font-black text-info">{provider}</p>
            <h1 className="m-0 text-title font-bold">Tracsub wants read-only access</h1>
            {isEmail ? (
              <p className="m-0 text-muted">Tracsub will read only receipts and free-trial emails. It can't send email, and it never reads anything else.</p>
            ) : (
              <>
                <p className="m-0 text-muted">Choose the accounts to share. Tracsub sees account names and transactions. It can't move money.</p>
                <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                  <legend className="sr-only">Accounts to share</legend>
                  <label className="flex items-center gap-3 rounded-md border border-line p-3">
                    <input type="checkbox" checked={shareChecking} onChange={(e) => setShareChecking(e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" />
                    Checking ending 0921
                  </label>
                  <label className="flex items-center gap-3 rounded-md border border-line p-3">
                    <input type="checkbox" checked={shareCard} onChange={(e) => setShareCard(e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" />
                    Visa ending 4417
                  </label>
                </fieldset>
              </>
            )}
            <Button
              block
              disabled={!isEmail && !shareChecking && !shareCard}
              onClick={() => {
                if (isEmail) connectAccount({ id: 'email', name: session.email || 'Your email', kind: 'email' })
                if (!isEmail && shareChecking) connectAccount({ id: 'harbor', name: 'Harbor Bank checking', kind: 'bank' })
                if (!isEmail && shareCard) connectAccount({ id: 'visa', name: 'Visa ending 4417', kind: 'card' })
                nav('/onboarding/scanning', { replace: true })
              }}
            >
              Allow read-only access
            </Button>
            <Button variant="ghost" block onClick={() => nav('/onboarding/connect')}>
              Don't allow
            </Button>
          </div>
        )}
      </div>
    </FlowLayout>
  )
}

/** Scanning: counts up, then moves on to review. */
export function Scanning() {
  const { session } = useStore()
  const nav = useNavigate()
  const [found, setFound] = useState(0)
  const [stage, setStage] = useState(0)
  const total = 16
  const done = useRef(false)
  useEffect(() => {
    const t = setInterval(() => {
      setFound((f) => {
        const n = Math.min(total, f + 1 + Math.round(Math.random()))
        if (n >= total && !done.current) {
          done.current = true
          setTimeout(() => nav('/onboarding/review', { replace: true }), 600)
        }
        return n
      })
      setStage((s) => Math.min(3, s + 0.34))
    }, 280)
    return () => clearInterval(t)
  }, [nav])
  if (!session.signedIn) return <Navigate to="/welcome" replace />
  const steps = ['Connected your accounts', 'Spotting recurring charges', 'Checking for free trials']
  return (
    <FlowLayout title="Finding your subscriptions">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-teal-soft">
          <span className="num text-display font-black text-on-teal-soft" aria-hidden>
            {found}
          </span>
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="46" fill="none" stroke="var(--primary)" strokeWidth="4" strokeDasharray={`${(found / total) * 289} 289`} strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <h1 className="m-0 text-title font-bold">Finding your subscriptions</h1>
          <p className="mt-2 mb-0 text-muted" role="status">
            {found} found so far, from 90 days of charges on {Math.max(1, session.accounts.length)} account{session.accounts.length === 1 ? '' : 's'}.
          </p>
        </div>
        <ul className="m-0 flex w-full max-w-xs list-none flex-col gap-2 p-0 text-left">
          {steps.map((s, i) => (
            <li key={s} className={`flex items-center gap-2 ${stage >= i + 1 ? 'text-ink' : 'text-muted'}`}>
              <span className={`flex h-5 w-5 items-center justify-center rounded-full ${stage >= i + 1 ? 'bg-primary text-on-primary' : 'border border-line-strong'}`}>
                {stage >= i + 1 && <Icon name="check" size={14} />}
              </span>
              {s}
            </li>
          ))}
        </ul>
        <p className="m-0 text-caption text-muted">Usually under a minute. You can leave this screen.</p>
      </div>
    </FlowLayout>
  )
}

/** Review what was found; uncheck anything that isn't a subscription. */
export function Review() {
  const { session, importFound, finishOnboarding, subs } = useStore()
  const nav = useNavigate()
  const found = sampleSubscriptions()
  const [picked, setPicked] = useState<Set<string>>(() => new Set(found.map((s) => s.id)))
  if (!session.signedIn) return <Navigate to="/welcome" replace />
  const already = new Set(subs.map((s) => s.id))
  const rows = found.filter((s) => !already.has(s.id))
  const total = rows.filter((s) => picked.has(s.id)).reduce((sum, s) => sum + subMonthly(s), 0)
  const n = rows.filter((s) => picked.has(s.id)).length
  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  if (!rows.length) {
    return (
      <FlowLayout title="Nothing new found">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <h1 className="m-0 text-title font-bold">Nothing new found</h1>
          <p className="m-0 text-muted">Everything on these accounts is already on your list.</p>
          <ButtonLink to="/">Go to dashboard</ButtonLink>
        </div>
      </FlowLayout>
    )
  }

  return (
    <FlowLayout title="Review found subscriptions">
      <div className="flex flex-1 flex-col gap-4">
        <div>
          <h1 className="m-0 text-title font-bold">We found {rows.length + 1} subscriptions</h1>
          <p className="mt-2 mb-0 text-muted">Uncheck anything that isn't one. You can edit them all later.</p>
        </div>
        <p className="num m-0 font-bold" aria-live="polite">
          {n} of {rows.length + 1} selected · {usd(total)} a month
        </p>
        <Card className="p-2 lg:p-2">
          <ul className="m-0 list-none p-0">
            {rows.map((s) => (
              <li key={s.id} className="border-b border-line last:border-b-0">
                <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-3 hover:bg-hover">
                  <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} className="h-5 w-5 flex-none accent-[var(--primary)]" />
                  <Mono name={s.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{s.name}</span>
                    <span className="block truncate text-caption text-muted">{s.isTrial ? `Trial ends ${shortDate(s.trialEndDate!)}` : s.source}</span>
                  </span>
                  <span className="num font-bold">
                    {usd(s.price)}
                    <span className="font-normal text-muted">{cycleShort[s.billingCycle]}</span>
                  </span>
                </label>
              </li>
            ))}
            <li>
              <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-3 hover:bg-hover">
                <input type="checkbox" checked={picked.has(scanMaybe.id)} onChange={() => toggle(scanMaybe.id)} className="h-5 w-5 flex-none accent-[var(--primary)]" />
                <Mono name={scanMaybe.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{scanMaybe.name}</span>
                  <span className="block truncate text-caption text-muted">{scanMaybe.detail}</span>
                </span>
                <Badge tone="warning">Maybe not</Badge>
              </label>
            </li>
          </ul>
        </Card>
      </div>
      <div className="sticky bottom-0 mt-4 bg-bg py-3">
        <Button
          block
          disabled={n === 0}
          onClick={() => {
            importFound([...picked])
            finishOnboarding()
            nav('/')
          }}
        >
          Add {n} subscription{n === 1 ? '' : 's'}
        </Button>
        <p className="mt-2 mb-0 text-center text-caption text-muted">Synced {shortDate(isoFromToday(0))}</p>
      </div>
    </FlowLayout>
  )
}
