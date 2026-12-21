import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Button, ButtonLink, Card, Mono } from '../components/ui'
import type { Usage } from '../data/types'
import { cheaperPlan, live } from '../lib/derive'
import { monthlyCost, today, usd } from '../lib/format'
import { useStore } from '../store'
import { useTitle } from '../lib/a11y'

const answers: { value: Usage; label: string; hint: string }[] = [
  { value: 'a lot', label: 'A lot', hint: 'Most weeks' },
  { value: 'a little', label: 'A little', hint: 'A few times' },
  { value: 'not at all', label: 'Not at all', hint: 'Did not open it' },
]

/** Monthly check-in: "Still using it?" for up to 5 paid plans, priciest first. */
export default function Checkin() {
  const { subs, recordUsage, finishCheckin } = useStore()
  useTitle('Monthly check-in')
  const nav = useNavigate()
  const queue = useMemo(
    () =>
      live(subs)
        .filter((s) => !s.isTrial && !s.isTracsub && s.status === 'active')
        .sort((a, b) => b.usageCheckins.length - a.usageCheckins.length || monthlyCost(b.price, b.billingCycle) - monthlyCost(a.price, a.billingCycle))
        .slice(0, 5)
        .map((s) => s.id),
    // Fix the queue when the check-in starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const [i, setI] = useState(0)
  const [answered, setAnswered] = useState<Usage | null>(null)
  const sub = subs.find((s) => s.id === queue[i])
  const lastMonth = new Date(today().getFullYear(), today().getMonth() - 1, 1).toLocaleDateString('en-US', { month: 'long' })

  function next() {
    setAnswered(null)
    if (i + 1 >= queue.length) {
      finishCheckin()
      setI(queue.length)
    } else setI(i + 1)
  }

  if (!sub || i >= queue.length) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-10 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-mint text-on-mint">
          <Icon name="check" size={32} />
        </span>
        <h1 className="m-0 text-title font-bold">Check-in done</h1>
        <p className="m-0 text-muted">Thanks. We'll ask again next month, and suggest cheaper plans for anything you use lightly.</p>
        <ButtonLink to="/" className="mt-2">
          Back to dashboard
        </ButtonLink>
      </div>
    )
  }

  const suggestion = answered && answered !== 'a lot' ? cheaperPlan({ ...sub, usageCheckins: [...sub.usageCheckins, answered] }) : null
  const lightMonths = answered ? [...sub.usageCheckins, answered].slice(-3).filter((u) => u !== 'a lot').length : 0

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex items-center justify-between">
        <p className="m-0 text-label font-bold text-muted">
          Monthly check-in · {i + 1} of {queue.length}
        </p>
        <button type="button" onClick={next} className="h-11 rounded-md px-3 font-bold text-primary-text hover:bg-hover-teal">
          Skip
        </button>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
        <div className="h-full bg-primary transition-[width]" style={{ width: `${((i + (answered ? 1 : 0)) / queue.length) * 100}%` }} />
      </div>
      <Card>
        <div className="mb-4 flex items-center gap-3">
          <Mono name={sub.name} />
          <div>
            <p className="m-0 font-bold">{sub.name}</p>
            <p className="num m-0 text-caption text-muted">
              {sub.plan} · {usd(sub.price)} a {sub.billingCycle}
            </p>
          </div>
        </div>
        <h1 id="checkin-q" className="mt-0 mb-4 text-title font-bold">
          How much did you use {sub.name} in {lastMonth}?
        </h1>
        <div role="group" aria-labelledby="checkin-q">
          <div className="flex flex-col gap-2">
            {answers.map((a) => (
              <button
                key={a.value}
                type="button"
                disabled={!!answered}
                aria-pressed={answered === a.value}
                onClick={() => {
                  setAnswered(a.value)
                  recordUsage(sub.id, a.value)
                }}
                className={`flex items-center justify-between rounded-md border p-4 text-left disabled:cursor-default ${
                  answered === a.value ? 'border-primary bg-teal-soft text-on-teal-soft' : 'border-line hover:bg-hover'
                } ${answered && answered !== a.value ? 'opacity-50' : ''}`}
              >
                <span className="font-bold">{a.label}</span>
                <span className="text-caption">{a.hint}</span>
              </button>
            ))}
          </div>
        </div>

        {answered && (
          <div aria-live="polite" className="mt-4">
            {suggestion ? (
              <div className="rounded-md bg-info-soft p-4 text-ink">
                <p className="m-0 font-bold">Light use {lightMonths} months in a row</p>
                <p className="mt-1 mb-3 text-label">
                  That's {usd(sub.price * 3)} over three months. {sub.name} {suggestion.name} is {usd(suggestion.price)} a month and would save you about{' '}
                  {usd((sub.price - suggestion.price) * 12)} a year.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button variant="secondary" onClick={next}>
                    Keep {sub.plan}
                  </Button>
                  <Button onClick={() => nav(`/subscriptions/${sub.id}/plan?plan=${encodeURIComponent(suggestion.name)}`)}>Switch to {suggestion.name}</Button>
                </div>
              </div>
            ) : answered === 'not at all' ? (
              <div className="rounded-md bg-warning-soft p-4 text-ink">
                <p className="m-0 font-bold">Not used last month. Keep it?</p>
                <p className="mt-1 mb-3 text-label">
                  It costs {usd(sub.price)} a {sub.billingCycle}. You can cancel in a few taps.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button variant="secondary" onClick={next}>
                    Keep it
                  </Button>
                  <ButtonLink variant="danger" to={`/subscriptions/${sub.id}`}>
                    Review {sub.name}
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <Button block onClick={next}>
                {i + 1 >= queue.length ? 'Finish' : 'Next'}
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}
