import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/Layout'
import { Badge, Button, Card, DetailRow, Dialog } from '../components/ui'
import type { PlanOption } from '../data/types'
import { cycleShort, cycleWord, monthlyCost, payMethod, shortDate, usd } from '../lib/format'
import { useStore, useSub } from '../store'
import NotFound from './NotFound'

export default function ChangePlan() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const sub = useSub(id)
  const { changePlan } = useStore()
  const nav = useNavigate()
  const suggested = params.get('plan')
  const [choice, setChoice] = useState<string | null>(suggested)
  const [confirming, setConfirming] = useState(false)

  if (!sub) return <NotFound what="subscription" />

  const plans = sub.plans.some((p) => p.name === sub.plan && p.price === sub.price)
    ? sub.plans
    : [{ name: sub.plan, detail: 'Your current plan', price: sub.price, billingCycle: sub.billingCycle }, ...sub.plans.filter((p) => p.name !== sub.plan)]
  const picked = plans.find((p) => p.name === choice && p.name !== sub.plan)
  const startDate = sub.trialEndDate ?? sub.nextPaymentDate
  const diff = picked ? monthlyCost(sub.price, sub.billingCycle) - monthlyCost(picked.price, picked.billingCycle) : 0

  function confirm(p: PlanOption) {
    changePlan(sub!.id, p)
    setConfirming(false)
    nav(`/subscriptions/${sub!.id}/done/plan`, { replace: true })
  }

  return (
    <>
      <PageHeader
        title={`Change your ${sub.name} plan`}
        back
        subtitle={sub.isTrial && startDate ? `Your trial ends ${shortDate(startDate)}. The new plan starts then.` : startDate ? `The new plan starts on your next payment, ${shortDate(startDate)}.` : undefined}
      />
      <div className="max-w-xl">
        <Card>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-3 text-heading font-bold">Choose a plan</legend>
            {plans.length < 2 && <p className="m-0 text-muted">{sub.name} has only one plan we know about. Check their site for others.</p>}
            <div className="flex flex-col gap-2">
              {plans.map((p) => {
                const current = p.name === sub.plan
                const yearlySave = p.billingCycle === 'year' && sub.billingCycle === 'month' ? sub.price * 12 - p.price : 0
                return (
                  <label
                    key={p.name}
                    className={`flex cursor-pointer items-center gap-3 rounded-md border p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                      choice === p.name ? 'border-primary bg-teal-soft' : 'border-line hover:bg-hover'
                    } ${current ? 'cursor-default' : ''}`}
                  >
                    <input
                      type="radio"
                      name="plan"
                      value={p.name}
                      checked={choice === p.name}
                      disabled={current}
                      onChange={() => setChoice(p.name)}
                      className="h-5 w-5 accent-[var(--primary)]"
                    />
                    <span className="flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-bold">
                        {p.name}
                        {current && <Badge>Current</Badge>}
                        {suggested === p.name && !current && <Badge tone="mint">Suggested</Badge>}
                        {yearlySave > 0 && <Badge tone="mint">Save {usd(yearlySave)}</Badge>}
                      </span>
                      <span className="block text-caption text-muted">{p.detail}</span>
                    </span>
                    <span className="num font-bold">
                      {usd(p.price)}
                      <span className="font-normal text-muted">{cycleShort[p.billingCycle]}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
          <p className="mb-0 text-caption text-muted">
            Some services finish plan changes on their own site. If {sub.name} does, we'll open it for you and update your list after.
          </p>
        </Card>

        <div className="sticky bottom-20 mt-4 rounded-lg bg-surface p-4 shadow-overlay lg:static lg:shadow-card">
          {picked ? (
            <p className="mt-0 mb-3 flex justify-between gap-4">
              <span>
                From {startDate ? shortDate(startDate) : 'your next payment'}: <strong className="num">{usd(picked.price)}</strong> a {cycleWord[picked.billingCycle]}
              </span>
              <strong className={`num ${diff > 0 ? 'text-primary-text' : 'text-warning'}`}>
                {diff > 0 ? `Save ${usd(diff)}/mo` : `+${usd(-diff)}/mo`}
              </strong>
            </p>
          ) : (
            <p className="mt-0 mb-3 text-muted">Pick a plan to see what changes.</p>
          )}
          <Button block disabled={!picked} onClick={() => setConfirming(true)}>
            {picked ? `Switch to ${picked.name}` : 'Switch plan'}
          </Button>
        </div>
      </div>

      {picked && (
        <Dialog open={confirming} onClose={() => setConfirming(false)} title={`Switch ${sub.name} to ${picked.name}?`}>
          <p className="m-0">{sub.isTrial ? 'The change starts when your trial ends.' : 'The change starts on your next payment.'}</p>
          <dl className="m-0 rounded-md bg-sunken px-4">
            <DetailRow label={`Now · ${sub.plan}`}>{`${usd(sub.price)} a ${cycleWord[sub.billingCycle]}`}</DetailRow>
            <DetailRow label={`${startDate ? `From ${shortDate(startDate)}` : 'Next'} · ${picked.name}`}>{`${usd(picked.price)} a ${cycleWord[picked.billingCycle]}`}</DetailRow>
            <DetailRow label="Paid with">{payMethod(sub)}</DetailRow>
          </dl>
          {/(family|duo)/i.test(sub.plan) && !/(family|duo)/i.test(picked.name) && (
            <div className="rounded-md bg-warning-soft p-3 text-ink">
              <p className="m-0 font-bold">Others on your plan lose access</p>
              <p className="m-0 text-label">{picked.name} is for 1 person. Everyone else on your {sub.plan} plan will be removed.</p>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Button block onClick={() => confirm(picked)}>
              Switch plan
            </Button>
            <Button variant="secondary" block onClick={() => setConfirming(false)}>
              Keep {sub.plan}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
