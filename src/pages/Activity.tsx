import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CategoryBreakdown, SpendBars } from '../components/Charts'
import { Icon, type IconName } from '../components/Icon'
import { PageHeader } from '../components/Layout'
import { Badge, Card, CardHeader, Chip, EmptyState, ErrorState, Skeleton, StatCard } from '../components/ui'
import type { ActivityEvent, Category, Subscription } from '../data/types'
import { byCategory, categoryColor, categoryLabel, live, monthlyTotal } from '../lib/derive'
import { monthlyCost, shortDate, today, usd } from '../lib/format'
import { monthTrend } from '../lib/trend'
import { useLoad } from '../lib/useLoad'
import { useStore } from '../store'

type Kind = 'all' | 'payment' | 'price' | 'trial' | 'cancel'
const kindOf = (e: ActivityEvent): Exclude<Kind, 'all'> =>
  /price|kept/i.test(e.text) ? 'price' : /trial/i.test(e.text) ? 'trial' : /cancel|end|removed/i.test(e.text) ? 'cancel' : 'payment'

const kindInfo: Record<Exclude<Kind, 'all'>, { label: string; icon: IconName; bg: string; fg: string }> = {
  payment: { label: 'Payment', icon: 'check', bg: 'bg-teal-soft', fg: 'text-on-teal-soft' },
  price: { label: 'Price change', icon: 'trend', bg: 'bg-warning-soft', fg: 'text-warning' },
  trial: { label: 'Trial', icon: 'calendar', bg: 'bg-info-soft', fg: 'text-info' },
  cancel: { label: 'Cancellation', icon: 'close', bg: 'bg-sunken', fg: 'text-muted' },
}

/** What the event cost, in words a table can show. */
function amountOf(e: ActivityEvent): string {
  const k = kindOf(e)
  if (k === 'payment') return e.text.match(/\$[\d,.]+/)?.[0] ?? '—'
  if (k === 'trial') return '$0.00'
  if (k === 'price') {
    const [a, b] = (e.detail.match(/\$[\d.]+/g) ?? []).map((x) => Number(x.slice(1)))
    return a && b ? `${b > a ? '+' : '−'}${usd(Math.abs(b - a))}/mo` : '—'
  }
  return '—'
}

/** How much more a month you pay now (and soon) than when each plan started. */
function priceIncrease(subs: Subscription[]) {
  let total = 0
  let count = 0
  for (const s of live(subs)) {
    const start = s.priceHistory[0]?.price ?? s.price
    const now = s.upcomingPrice?.price ?? s.price
    if (now > start) {
      count++
      total += monthlyCost(now - start, s.billingCycle)
    }
  }
  return { count, total }
}

function EventIcon({ e }: { e: ActivityEvent }) {
  const k = kindInfo[kindOf(e)]
  return (
    <span aria-hidden className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${k.bg} ${k.fg}`}>
      <Icon name={k.icon} size={18} />
    </span>
  )
}

export default function Activity() {
  const { subs, activity, session } = useStore()
  const { phase, retry } = useLoad()
  const [kind, setKind] = useState<Kind>('all')
  const monthly = monthlyTotal(subs)
  const six = monthTrend(monthly, 6)
  const year = monthTrend(monthly, 12)
  const change = monthly - six[0].value
  const yearNow = today().getFullYear()
  const paidThisYear = subs.flatMap((s) => s.payments).filter((p) => p.date.startsWith(String(yearNow))).reduce((a, p) => a + p.amount, 0)
  const ups = priceIncrease(subs)
  const events = activity.filter((e) => kind === 'all' || kindOf(e) === kind)
  const monthName = today().toLocaleDateString('en-US', { month: 'long' })

  const filters = (
    <div role="group" aria-label="Filter activity" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {(
        [
          ['all', 'All'],
          ['payment', 'Payments'],
          ['price', 'Price changes'],
          ['trial', 'Trials'],
          ['cancel', 'Cancellations'],
        ] as [Kind, string][]
      ).map(([k, l]) => (
        <Chip key={k} selected={kind === k} onClick={() => setKind(k)}>
          {l}
        </Chip>
      ))}
    </div>
  )
  const linkFor = (e: ActivityEvent) => (e.subId && subs.some((s) => s.id === e.subId) ? `/subscriptions/${e.subId}` : undefined)

  return (
    <>
      <PageHeader title="Activity" subtitle={<><span className="lg:hidden">Your spending and recent changes</span><span className="hidden lg:inline">Your spending and every change, in one place</span></>} tabTitle="Activity" />
      {phase === 'loading' ? (
        <Card>
          <Skeleton rows={5} />
        </Card>
      ) : phase === 'error' ? (
        <Card>
          <ErrorState title="We couldn't load your activity" onRetry={retry} />
        </Card>
      ) : !live(subs).length ? (
        <Card>
          <EmptyState icon="activity" title="No activity yet" body="Once you add subscriptions, your spending and every change show up here." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:gap-6">
          {/* Phone: one spend card with six months of bars */}
          <Card className="lg:hidden" aria-labelledby="m-h">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="m-h" className="m-0 text-label font-bold">
                  {monthName}
                </h2>
                <p className="num m-0 text-title font-bold">{usd(monthly)}</p>
              </div>
              <Badge tone={change >= 0 ? 'warning' : 'mint'}>
                {change >= 0 ? 'Up' : 'Down'} {usd(Math.abs(change))} since {six[0].label}
              </Badge>
            </div>
            <SpendBars data={six} caption="Monthly spend, last six months" />
          </Card>

          {/* Desktop: four stat cards */}
          <div className="hidden grid-cols-2 gap-4 lg:grid">
            <StatCard emphasis large label="This month" value={usd(monthly)} hint={`${live(subs).length} subscriptions`} />
            <StatCard large label="Monthly average" value={usd(year.reduce((a, x) => a + x.value, 0) / year.length)} hint={`${year[0].label} to ${year[11].label}`} />
            <StatCard large label="Paid this year" value={usd(paidThisYear)} hint={`Across ${session.accounts.length || 1} account${session.accounts.length === 1 ? '' : 's'}`} />
            <StatCard
              large
              label="Price increases"
              value={String(ups.count)}
              hint={ups.count ? <span className="font-bold text-warning">+{usd(ups.total)} a month in total</span> : 'None since you joined'}
            />
          </div>

          <Card className="hidden lg:block" aria-labelledby="cat12-h">
            <CardHeader id="cat12-h" title="Monthly spend by category" action={<Legend />} />
            <StackedBars months={year} subs={subs} />
          </Card>

          <Card className="lg:hidden" aria-labelledby="bc-h">
            <CardHeader id="bc-h" title="By category" />
            <CategoryBreakdown data={byCategory(subs)} />
          </Card>

          {/* Phone: a short list. Desktop: a table. */}
          <section aria-labelledby="re-h" className="lg:hidden">
            <h2 id="re-h" className="mt-2 mb-3 text-heading font-bold">
              Recent
            </h2>
            <div className="mb-3">{filters}</div>
            <Card className="py-1 lg:py-1">
              {events.length ? (
                <ul className="m-0 list-none p-0">
                  {events.map((e) => {
                    const to = linkFor(e)
                    const body = (
                      <>
                        <EventIcon e={e} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold">{e.text}</span>
                          <span className="block text-caption text-muted">
                            {e.detail} · {shortDate(e.date)}
                          </span>
                        </span>
                      </>
                    )
                    return (
                      <li key={e.id} className="border-b border-line last:border-b-0">
                        {to ? (
                          <Link to={to} className="row-bleed flex items-center gap-3 py-3 text-ink no-underline hover:bg-hover">
                            {body}
                          </Link>
                        ) : (
                          <div className="flex items-center gap-3 py-3">{body}</div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="m-0 py-4 text-muted">Nothing here yet.</p>
              )}
            </Card>
          </section>

          <Card className="hidden lg:block" aria-labelledby="red-h">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 id="red-h" className="m-0 text-heading font-bold">
                Recent activity
              </h2>
              {filters}
            </div>
            {events.length ? (
              <table className="table-bleed border-collapse text-left">
                <thead>
                  <tr className="text-label text-muted">
                    <th scope="col" className="py-2 font-bold">Date</th>
                    <th scope="col" className="py-2 font-bold">What happened</th>
                    <th scope="col" className="py-2 font-bold">Type</th>
                    <th scope="col" className="py-2 text-right font-bold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((e) => {
                    const to = linkFor(e)
                    return (
                      <tr key={e.id} className={`${to ? 'row-link-host ' : ''}border-t border-line`}>
                        <td className="num py-3">{shortDate(e.date)}</td>
                        <td className="py-3">
                          <span className="flex items-center gap-3">
                            <EventIcon e={e} />
                            <span>
                              {to ? (
                                <Link to={to} className="row-link block font-bold text-ink no-underline hover:underline">
                                  {e.text}
                                </Link>
                              ) : (
                                <span className="block font-bold">{e.text}</span>
                              )}
                              <span className="block text-caption text-muted">{e.detail}</span>
                            </span>
                          </span>
                        </td>
                        <td className="py-3">{kindInfo[kindOf(e)].label}</td>
                        <td className="num py-3 text-right font-bold">{amountOf(e)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              <p className="m-0 py-4 text-muted">Nothing here yet.</p>
            )}
          </Card>
        </div>
      )}
    </>
  )
}

function Legend() {
  return (
    <ul aria-hidden className="m-0 flex list-none flex-wrap gap-4 p-0 text-label">
      {(['entertainment', 'home', 'professional', 'shopping'] as Category[]).map((c) => (
        <li key={c} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: categoryColor[c] }} />
          {categoryLabel[c]}
        </li>
      ))}
    </ul>
  )
}

/** Twelve months, each bar split by category. Earlier months keep today's category mix. */
function StackedBars({ months, subs }: { months: { label: string; value: number }[]; subs: Subscription[] }) {
  const cats = byCategory(subs)
  const total = cats.reduce((a, c) => a + c.amount, 0) || 1
  const order: Category[] = ['entertainment', 'home', 'professional', 'shopping']
  const max = Math.max(...months.map((m) => m.value), 1)
  return (
    <figure className="m-0">
      <div aria-hidden className="flex h-56 items-end gap-3">
        {months.map((m, i) => (
          <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className={`num text-caption font-bold ${i === months.length - 1 ? '' : 'invisible'}`}>{usd(m.value)}</span>
            <div className="flex w-full flex-1 items-end justify-center">
              <div className="flex w-full max-w-12 flex-col-reverse overflow-hidden rounded-t-sm" style={{ height: `${(m.value / max) * 100}%` }}>
                {order.map((c) => {
                  const share = (cats.find((x) => x.category === c)?.amount ?? 0) / total
                  return <div key={c} style={{ height: `${share * 100}%`, background: categoryColor[c] }} />
                })}
              </div>
            </div>
            <span className={`text-caption ${i === months.length - 1 ? 'font-bold text-ink' : 'text-muted'}`}>{m.label}</span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>Monthly spend by category, last 12 months</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Total</th>
            {order.map((c) => (
              <th key={c} scope="col">
                {categoryLabel[c]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.label}>
              <th scope="row">{m.label}</th>
              <td>{usd(m.value)}</td>
              {order.map((c) => (
                <td key={c}>{usd((m.value * (cats.find((x) => x.category === c)?.amount ?? 0)) / total)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
