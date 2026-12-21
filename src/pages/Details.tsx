import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { useToast } from '../components/Toast'
import { Badge, Button, ButtonLink, Card, CardHeader, DetailRow, Dialog, Mono, Switch } from '../components/ui'
import type { Subscription } from '../data/types'
import { categoryLabel } from '../lib/derive'
import { cycleAdverb, cycleShort, cycleWord, daysUntil, inDays, isoFromToday, longDate, parseIso, payMethod, shortDate, today, usd } from '../lib/format'
import { useTitle } from '../lib/a11y'
import { useStore, useSub } from '../store'
import NotFound from './NotFound'

type Open = null | 'cancel' | 'remove' | 'autopay' | 'handoff'

export default function Details() {
  const { id } = useParams()
  const sub = useSub(id)
  const { cancel, remove, restore, setAutopay, session, deals, dismissedDeals } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [open, setOpen] = useState<Open>(null)
  useTitle(sub?.name ?? 'Not found')

  if (!sub) return <NotFound what="subscription" />

  const cancelled = sub.status === 'cancelled'
  const chargeDate = sub.isTrial ? sub.trialEndDate : sub.nextPaymentDate
  const noun = sub.isTrial ? 'trial' : sub.isTracsub ? 'Plus' : 'subscription'
  const deal = deals.find((d) => d.matches.includes(sub.id) && !dismissedDeals.includes(d.id))
  const thisYear = isoFromToday(0).slice(0, 4)
  const statusWord = cancelled ? 'Cancelled' : sub.isTrial ? 'Free trial' : sub.status === 'expiring' ? 'Expiring' : chargeDate && daysUntil(chargeDate) <= 7 ? `Payment ${inDays(chargeDate)}` : 'Active'
  const statusTone = sub.status === 'expiring' || (chargeDate && daysUntil(chargeDate) <= 3) ? 'warning' : chargeDate && daysUntil(chargeDate) <= 7 ? 'neutral' : 'mint'
  const autopaySwitch = (
    <Switch
      label="Autopay"
      description={
        cancelled
          ? 'Off. Nothing will be charged.'
          : sub.autopay
            ? `Pays ${usd(sub.price)} automatically${chargeDate ? ` on ${shortDate(chargeDate)}` : ''}.`
            : `Off. You pay ${sub.name} yourself.`
      }
      checked={sub.autopay && !cancelled}
      disabled={cancelled}
      onChange={() => setOpen('autopay')}
    />
  )
  const paidThisYear = sub.payments.filter((p) => p.date.slice(0, 4) === thisYear).reduce((s, p) => s + p.amount, 0)

  function doCancel() {
    cancel(sub!.id)
    setOpen(null)
    nav(`/subscriptions/${sub!.id}/done/cancel`)
  }

  function doRemove() {
    const removed = remove(sub!.id)
    setOpen(null)
    nav('/subscriptions')
    toast({ text: `${sub!.name} removed from Tracsub`, action: removed ? { label: 'Undo', run: () => restore(removed) } : undefined })
  }

  function doAutopay() {
    setAutopay(sub!.id, !sub!.autopay)
    setOpen(null)
    toast({ text: sub!.autopay ? `Autopay off for ${sub!.name}. You'll pay it yourself.` : `Autopay on for ${sub!.name}` })
  }

  const cancelLabel = sub.isTrial ? 'Cancel trial' : sub.isTracsub ? 'Cancel Plus' : 'Cancel subscription'
  const helpLabel = sub.isTracsub ? 'Get help from Tracsub' : `Get help from ${sub.name}`

  return (
    <>
      {/* Phone: back and Edit, as in the mockup. Desktop: a breadcrumb. */}
      <div className="-mt-2 mb-2 flex items-center justify-between lg:hidden">
        <button type="button" onClick={() => nav(-1)} aria-label="Back" className="-ml-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-hover">
          <Icon name="back" />
        </button>
        <Link to={`/subscriptions/${sub.id}/edit`} className="inline-flex h-11 items-center rounded-md px-2 font-bold text-primary-text">
          Edit<span className="sr-only"> {sub.name}</span>
        </Link>
      </div>
      <nav aria-label="Breadcrumb" className="mb-4 hidden text-label font-bold lg:block">
        <ol className="m-0 flex list-none items-center gap-2 p-0">
          <li>
            <Link to="/subscriptions" className="text-primary-text">
              Subscriptions
            </Link>
          </li>
          <li aria-hidden className="text-muted">
            <Icon name="chevron" size={14} />
          </li>
          <li aria-current="page">{sub.name}</li>
        </ol>
      </nav>

      {/* Header card */}
      <Card>
        <div className="flex flex-wrap items-start gap-4">
          <Mono name={sub.name} size={56} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="m-0 text-title font-bold">{sub.name}</h1>
              <Badge tone={cancelled ? 'neutral' : sub.isTrial ? 'info' : statusTone}>{statusWord}</Badge>
            </div>
            <p className="m-0 text-muted">
              {sub.plan} plan · {sub.kind}
              <span className="hidden lg:inline">
                {' '}
                · {categoryLabel[sub.category]} · <span className="text-primary-text">{sub.helpLinks.helpCenter.split('/')[0]}</span>
              </span>
            </p>
          </div>
          <div className="hidden text-right lg:block">
            <p className="num m-0 text-display font-black">
              {usd(sub.price)}
              <span className="text-body font-normal text-muted">/{cycleWord[sub.billingCycle]}</span>
            </p>
            <p className="m-0 text-label text-muted">
              {chargeDate && !cancelled ? `${sub.isTrial ? 'First payment' : 'Next payment'} ${shortDate(chargeDate)} · ${payMethod(sub, true)}` : 'No more payments'}
            </p>
          </div>
          <Link to={`/subscriptions/${sub.id}/edit`} className="hidden h-9 items-center gap-1 rounded-md px-2 text-label font-bold text-primary-text hover:bg-hover-teal lg:inline-flex">
            <Icon name="edit" size={16} /> Edit<span className="sr-only"> {sub.name}</span>
          </Link>
        </div>

        <StatusBanner sub={sub} />

        {/* Phone facts */}
        <dl className="m-0 mt-1 lg:hidden [&>div]:py-2.5">
          <DetailRow label={sub.isTrial ? 'Price after trial' : 'Price'}>
            {usd(sub.price)}
            <span className="font-normal text-muted"> {cycleShort[sub.billingCycle]}</span>
          </DetailRow>
          {cancelled && <DetailRow label="Access until">{sub.expirationDate ? shortDate(sub.expirationDate) : 'Ended'}</DetailRow>}
          <DetailRow label="Next payment">{chargeDate && !cancelled ? shortDate(chargeDate) : 'None'}</DetailRow>
          <DetailRow label="Payment method">{payMethod(sub)}</DetailRow>
          <div className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-muted">Payment history</dt>
            <dd className="m-0">
              <a href="#history" className="font-bold text-primary-text">
                {sub.payments.length ? `${sub.payments.length} payments` : 'None yet'}
              </a>
            </dd>
          </div>
        </dl>

        {/* Desktop actions in one row */}
        <div className="mt-4 hidden flex-wrap items-center gap-2 border-t border-line pt-4 whitespace-nowrap lg:flex">
          {!cancelled && (
            <ButtonLink to={`/subscriptions/${sub.id}/plan`} variant="secondary">
              Change plan
            </ButtonLink>
          )}
          {!cancelled && (
            <Button variant="danger" onClick={() => setOpen(sub.billedBy ? 'handoff' : 'cancel')}>
              {cancelLabel}
            </Button>
          )}
          <ButtonLink to={`/subscriptions/${sub.id}/help`} variant="ghost" className="px-3">
            {sub.isTracsub ? 'Get help' : `Help from ${sub.name}`}
          </ButtonLink>
          <Button variant="ghost" className="px-3 xl:ml-auto" onClick={() => setOpen('remove')}>
            Remove from Tracsub
          </Button>
          {sub.isTracsub && !cancelled && <span className="text-caption text-muted">One tap, no calls. You keep Plus until {chargeDate ? shortDate(chargeDate) : 'the end of the period'}.</span>}
        </div>
      </Card>

      {/* Phone: autopay, actions and cancel come right after the facts */}
      <div className="mt-3 flex flex-col gap-3 lg:hidden">
        <Card className="py-1 lg:py-1">{autopaySwitch}</Card>
        <Card className="py-1 lg:py-1">
          <ul className="m-0 list-none p-0">
            {!cancelled && <ActionRow icon="sliders" label="Change plan" to={`/subscriptions/${sub.id}/plan`} />}
            <ActionRow icon="info" label={helpLabel} to={`/subscriptions/${sub.id}/help`} />
            <ActionRow icon="close" label="Remove from Tracsub" onClick={() => setOpen('remove')} />
          </ul>
        </Card>
        {!cancelled ? (
          <>
            <Button variant="danger" block onClick={() => setOpen(sub.billedBy ? 'handoff' : 'cancel')}>
              {cancelLabel}
            </Button>
            {sub.isTracsub && <p className="-mt-2 mb-0 text-center text-caption text-muted">One tap, no calls. You keep Plus until {chargeDate ? shortDate(chargeDate) : 'the end of the period'}.</p>}
          </>
        ) : (
          <ButtonLink to="/subscriptions" block>
            Back to subscriptions
          </ButtonLink>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:mt-6 lg:grid-cols-3 lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <Card aria-labelledby="hist-h" id="history" className="scroll-mt-4">
            <CardHeader id="hist-h" title={`Payment history, ${thisYear}`} action={paidThisYear > 0 ? <span className="num text-caption text-muted">{usd(paidThisYear)} paid this year</span> : undefined} />
            <PriceNote sub={sub} />
            {sub.payments.length ? (
              <>
                <PaymentBars sub={sub} />
                <table className="table-bleed mt-4 border-collapse text-left">
                  <caption className="sr-only">Payments for {sub.name}</caption>
                  <thead>
                    <tr className="text-label text-muted">
                      <th scope="col" className="py-2 font-bold">Date</th>
                      <th scope="col" className="py-2 text-right font-bold">Amount</th>
                      <th scope="col" className="hidden py-2 pl-6 font-bold sm:table-cell">Paid with</th>
                      <th scope="col" className="py-2 pl-4 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sub.payments.slice(0, 6).map((p) => (
                      <tr key={p.date} className="border-t border-line">
                        <td className="num py-3">{longDate(p.date)}</td>
                        <td className="num py-3 text-right font-bold">{usd(p.amount)}</td>
                        <td className="num hidden py-3 pl-6 sm:table-cell">{payMethod(sub, true)}</td>
                        <td className="py-3 pl-4">
                          <Badge tone="mint">Paid</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <p className="m-0 py-2 text-muted">None yet. {sub.isTrial ? `The first payment is on ${shortDate(sub.trialEndDate!)} if you keep the trial.` : ''}</p>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card aria-labelledby="facts-h">
            <CardHeader id="facts-h" title="Details" />
            <dl className="m-0">
              <DetailRow label="Billing">{`${cycleAdverb[sub.billingCycle][0].toUpperCase()}${cycleAdverb[sub.billingCycle].slice(1)}`}</DetailRow>
              <DetailRow label={sub.isTracsub ? 'Member since' : 'Started'}>{longDate(sub.startDate)}</DetailRow>
              <DetailRow label="Paid with">{payMethod(sub)}</DetailRow>
              <DetailRow label="Found from">{sub.source}</DetailRow>
            </dl>
            <div className="hidden border-t border-line lg:block">{autopaySwitch}</div>
          </Card>

          {sub.isTracsub && (
            <Card aria-labelledby="money-h">
              <CardHeader id="money-h" title="How Tracsub makes money" />
              <p className="mt-0 text-muted">We list our own plan like any other subscription, so you can see it, track it and cancel it the same way.</p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {['Your plan pays for Tracsub.', 'Some deals pay us a referral fee. We label every one.', 'We never sell your data.'].map((t) => (
                  <li key={t} className="flex gap-2">
                    <Icon name="check" className="text-primary-text" /> {t}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {deal && !cancelled && (
            <Card aria-labelledby="deal-h">
              <CardHeader id="deal-h" title="Deal for this plan" />
              <p className="m-0 font-bold">{deal.title}</p>
              <p className="mt-1 mb-3 text-muted">
                Save <span className="num font-bold text-primary-text">{usd(deal.savePerMonth)}/mo</span>. {deal.summary}
              </p>
              <ButtonLink to={`/deals/${deal.id}`} variant="secondary" size="sm">
                Compare
              </ButtonLink>
            </Card>
          )}

          <Card aria-labelledby="help-h" className="hidden lg:block">
            <CardHeader id="help-h" title={`Help from ${sub.isTracsub ? 'Tracsub' : sub.name}`} />
            <p className="mt-0 text-caption text-muted">{sub.isTracsub ? 'Tracsub' : sub.name} handles its own billing and refunds.</p>
            <ul className="m-0 flex list-none flex-col gap-2 p-0 text-label">
              <li className="flex items-center gap-2"><Icon name="globe" size={16} className="text-muted" /> {sub.helpLinks.helpCenter}</li>
              <li className="flex items-center gap-2"><Icon name="chat" size={16} className="text-muted" /> Billing chat · {sub.helpLinks.chat.toLowerCase()}</li>
              <li className="flex items-center gap-2"><Icon name="phone" size={16} className="text-muted" /> {sub.helpLinks.phone}</li>
            </ul>
          </Card>
        </div>
      </div>

      {/* Confirm: cancel */}
      <Dialog open={open === 'cancel'} onClose={() => setOpen(null)} title={sub.isTrial ? `Cancel your ${sub.name} trial?` : sub.isTracsub ? 'Cancel Tracsub Plus?' : `Cancel ${sub.name}?`}>
        <p className="m-0">
          {sub.isTrial
            ? `You won't be charged ${usd(sub.price)} on ${shortDate(chargeDate!)}. You can keep using it until then.`
            : `You won't be charged again. You keep access until ${chargeDate ? shortDate(chargeDate) : 'the end of this period'}.`}
        </p>
        <dl className="m-0 rounded-md bg-sunken px-4">
          <DetailRow label="Charged today">$0.00</DetailRow>
          <DetailRow label="Access ends">{chargeDate ? shortDate(chargeDate) : 'Today'}</DetailRow>
          <DetailRow label="Saves">{`${usd(sub.price)} a ${cycleWord[sub.billingCycle]}`}</DetailRow>
          <DetailRow label="Confirmation email">{session.email || 'your email'}</DetailRow>
        </dl>
        <div className="flex flex-col gap-2">
          <Button variant="danger" block onClick={doCancel}>
            {sub.isTrial ? 'Cancel trial' : sub.isTracsub ? 'Cancel Plus' : `Cancel ${noun}`}
          </Button>
          <Button variant="secondary" block onClick={() => setOpen(null)}>
            Keep {sub.isTrial ? 'trial' : sub.name}
          </Button>
        </div>
      </Dialog>

      {/* Cancel through an app store: only the person can do it there. */}
      <Dialog open={open === 'handoff'} onClose={() => setOpen(null)} title={`Cancel ${sub.name} in the ${sub.billedBy}`}>
        <p className="m-0">
          {sub.name} bills through the {sub.billedBy}, so only you can cancel it there. It takes about a minute.
        </p>
        {chargeDate && (
          <div className="rounded-md bg-warning-soft p-3 text-ink">
            <p className="m-0 font-bold">Cancel by {shortDate(isoFromToday(daysUntil(chargeDate) - 1))}</p>
            <p className="m-0 text-label">
              Your {sub.isTrial ? 'trial ends' : 'next payment is'} {shortDate(chargeDate)}, then {usd(sub.price)} a {cycleWord[sub.billingCycle]}.
            </p>
          </div>
        )}
        <ol className="m-0 flex flex-col gap-2 pl-5">
          <li>Open {sub.billedBy} subscriptions.</li>
          <li>Tap {sub.name}.</li>
          <li>Tap Cancel and confirm. You keep access until {chargeDate ? shortDate(chargeDate) : 'the end of the period'}.</li>
        </ol>
        <div className="flex flex-col gap-2">
          <Button block onClick={doCancel}>
            I cancelled it
          </Button>
          <Button variant="secondary" block onClick={() => setOpen(null)}>
            Remind me later
          </Button>
        </div>
      </Dialog>

      {/* Confirm: remove from Tracsub */}
      <Dialog open={open === 'remove'} onClose={() => setOpen(null)} title={`Remove ${sub.name} from Tracsub?`}>
        <p className="m-0">This only takes it off your list. It doesn't cancel your plan with {sub.name}.</p>
        {!cancelled && chargeDate && (
          <p className="m-0 rounded-md bg-warning-soft p-3 text-ink">
            You'll still be charged <strong className="num">{usd(sub.price)}</strong> on <strong>{shortDate(chargeDate)}</strong>, and we won't remind you.
          </p>
        )}
        <div className="flex flex-col gap-2">
          <Button variant="danger" block onClick={doRemove}>
            Remove from Tracsub
          </Button>
          {!cancelled && (
            <Button variant="secondary" block onClick={() => setOpen(sub.billedBy ? 'handoff' : 'cancel')}>
              {sub.isTrial ? 'Cancel the trial instead' : 'Cancel it instead'}
            </Button>
          )}
          <Button variant="ghost" block onClick={() => setOpen(null)}>
            Keep it
          </Button>
        </div>
      </Dialog>

      {/* Confirm: autopay */}
      <Dialog open={open === 'autopay'} onClose={() => setOpen(null)} title={sub.autopay ? `Turn off autopay for ${sub.name}?` : `Turn on autopay for ${sub.name}?`}>
        <p className="m-0">
          {sub.autopay
            ? `${sub.name} won't charge your ${payMethod(sub)} automatically.`
            : `${sub.name} will charge your ${payMethod(sub)} automatically on each payment date.`}
        </p>
        {sub.autopay && chargeDate && (
          <div className="rounded-md bg-warning-soft p-3 text-ink">
            <p className="m-0 font-bold">You'll need to pay by {shortDate(chargeDate)}</p>
            <p className="m-0 text-label">If you don't, {sub.name} may pause your plan or charge a late fee.</p>
          </div>
        )}
        <dl className="m-0 rounded-md bg-sunken px-4">
          <DetailRow label="Next payment">{chargeDate ? `${shortDate(chargeDate)} · ${usd(sub.price)}` : 'None'}</DetailRow>
          <DetailRow label="After this">{sub.autopay ? `You pay ${sub.name} yourself` : 'Paid automatically'}</DetailRow>
        </dl>
        {sub.autopay && (
          <p className="m-0 text-label text-muted">
            Want to stop paying altogether?{' '}
            <button type="button" className="font-bold text-primary-text underline" onClick={() => setOpen(sub.billedBy ? 'handoff' : 'cancel')}>
              Cancel the {noun} instead
            </button>
            .
          </p>
        )}
        <div className="flex flex-col gap-2">
          <Button block onClick={doAutopay}>
            {sub.autopay ? 'Turn off autopay' : 'Turn on autopay'}
          </Button>
          <Button variant="secondary" block onClick={() => setOpen(null)}>
            {sub.autopay ? 'Keep autopay' : 'Not now'}
          </Button>
        </div>
      </Dialog>
    </>
  )
}

function StatusBanner({ sub }: { sub: Subscription }) {
  if (sub.status === 'cancelled') {
    return (
      <p className="mt-4 mb-0 rounded-md bg-sunken p-3">
        <strong>Cancelled.</strong> {sub.expirationDate && daysUntil(sub.expirationDate) >= 0 ? `You keep access until ${shortDate(sub.expirationDate)}. ` : ''}Nothing more will be charged.
      </p>
    )
  }
  if (sub.isTrial && sub.trialEndDate) {
    const soon = daysUntil(sub.trialEndDate) <= 3
    return (
      <div className={`mt-4 rounded-md p-3 text-ink ${soon ? 'bg-warning-soft' : 'bg-info-soft'}`}>
        <p className="m-0 font-bold">Trial ends {inDays(sub.trialEndDate)}</p>
        <p className="m-0 text-label">
          On {shortDate(sub.trialEndDate)} your {payMethod(sub)} will be charged {usd(sub.price)}, then every {cycleWord[sub.billingCycle]}.
        </p>
      </div>
    )
  }
  if (sub.status === 'expiring' && sub.expirationDate) {
    return (
      <p className="mt-4 mb-0 rounded-md bg-warning-soft p-3 text-ink">
        <strong>Won't renew.</strong> Your last day is {shortDate(sub.expirationDate)}. Nothing more will be charged.
      </p>
    )
  }
  if (sub.upcomingPrice) {
    return (
      <Link to={`/alerts/price/${sub.id}`} className="mt-4 flex items-center gap-3 rounded-md bg-warning-soft p-3 text-ink no-underline">
        <span className="flex-1">
          <span className="block font-bold">Price going up {inDays(sub.upcomingPrice.from)}</span>
          <span className="num block text-label">
            {usd(sub.price)} to {usd(sub.upcomingPrice.price)} a month from {shortDate(sub.upcomingPrice.from)}
          </span>
        </span>
        <Icon name="chevron" />
      </Link>
    )
  }
  return null
}

function PriceNote({ sub }: { sub: Subscription }) {
  const h = sub.priceHistory
  if (h.length < 2) return null
  const a = h[h.length - 2]
  const b = h[h.length - 1]
  if (a.price === b.price) return null
  return (
    <p className="mt-0 flex items-center gap-2 rounded-md bg-warning-soft px-3 py-2 text-label text-ink">
      <Icon name="trend" size={16} />
      <span>
        <strong>Price {b.price > a.price ? 'went up' : 'went down'} {longDate(b.date)}</strong> from {usd(a.price)} to {usd(b.price)} a {cycleWord[sub.billingCycle]}.
      </span>
    </p>
  )
}

/** A bar per month this year; the month the price changed is dark teal, the current month lighter. */
function PaymentBars({ sub }: { sub: Subscription }) {
  const t = today()
  const months = Array.from({ length: 12 }, (_, m) => {
    const total = sub.payments.filter((p) => {
      const d = parseIso(p.date)
      return d.getFullYear() === t.getFullYear() && d.getMonth() === m
    }).reduce((s, p) => s + p.amount, 0)
    return { m, label: new Date(t.getFullYear(), m, 1).toLocaleDateString('en-US', { month: 'short' }), total }
  })
  const max = Math.max(...months.map((x) => x.total), 1)
  const changeMonth = sub.priceHistory.length > 1 ? parseIso(sub.priceHistory[sub.priceHistory.length - 1].date) : null
  const changed = changeMonth && changeMonth.getFullYear() === t.getFullYear() ? changeMonth.getMonth() : -1
  if (!months.some((x) => x.total)) return null
  return (
    <figure className="m-0">
      <div aria-hidden className="flex h-36 items-end gap-1.5 sm:gap-2">
        {months.map((x) => (
          <div key={x.m} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className={`num text-caption font-bold ${x.m === changed ? '' : 'invisible'}`}>{usd(x.total || sub.price)}</span>
            <div className="flex w-full flex-1 items-end justify-center">
            <div
              className="w-full max-w-10 rounded-t-sm"
              style={{
                height: x.total ? `${Math.max(8, (x.total / max) * 100)}%` : '3px',
                background: x.m === changed ? 'var(--primary)' : x.m === t.getMonth() ? 'var(--teal)' : 'var(--mint)',
                opacity: x.total ? (x.m === changed ? 1 : x.m === t.getMonth() ? 0.55 : 0.6) : 0.25,
              }}
            />
            </div>
            <span className={`text-caption ${x.m === t.getMonth() ? 'font-bold text-ink' : 'text-muted'}`}>{x.label[0]}<span className="hidden sm:inline">{x.label.slice(1)}</span></span>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">Payments by month this year. The payments table below lists each one.</figcaption>
    </figure>
  )
}

function ActionRow({ icon, label, to, onClick }: { icon: IconName; label: string; to?: string; onClick?: () => void }) {
  const cls = 'row-bleed flex w-[calc(100%+2*var(--card-px,0.5rem))] items-center gap-3 py-3 text-left font-bold text-ink no-underline hover:bg-hover'
  const inner = (
    <>
      <Icon name={icon} className="text-muted" />
      <span className="flex-1">{label}</span>
      <Icon name="chevron" className="text-muted" />
    </>
  )
  return <li className="border-b border-line last:border-b-0">{to ? <Link to={to} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>}</li>
}
