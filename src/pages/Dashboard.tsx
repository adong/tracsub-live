import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CategoryBreakdown, SpendBars } from '../components/Charts'
import { Icon } from '../components/Icon'
import { Avatar, Bell } from '../components/Layout'
import { SubRow } from '../components/SubRow'
import { Badge, ButtonLink, Card, CardHeader, EmptyState, ErrorState, Mono, Segmented, Skeleton, StatCard, type Tone } from '../components/ui'
import { byCategory, categoryLabel, dueWithin, expiring, live, monthlyTotal, priceAlerts, thisMonth, trials } from '../lib/derive'
import { cycleShort, daysUntil, inDays, payMethod, relativeDay, shortDate, today, toIso, usd, usdRound } from '../lib/format'
import { useTitle } from '../lib/a11y'
import type { Subscription } from '../data/types'
import { monthTrend } from '../lib/trend'
import { useLoad } from '../lib/useLoad'
import { useStore } from '../store'

export default function Dashboard() {
  const { subs, session, deals, dismissedDeals, checkinDone, settings } = useStore()
  const { phase, retry } = useLoad()
  const [range, setRange] = useState<'3' | '12'>('12')
  useTitle('Dashboard')
  const first = session.name.split(' ')[0] || 'there'
  const dateLine = today().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })

  const header = (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div>
        <p className="m-0 text-label text-muted">
          {session.accounts.length > 0 ? `Synced 2 min ago · ${session.accounts.length} accounts` : dateLine}
        </p>
        <h1 className="m-0 text-title font-bold">{subs.length ? `Hi, ${first}` : `Welcome, ${first}`}</h1>
      </div>
      <div className="flex items-center gap-2 lg:hidden">
        <Bell />
        <Link
          to="/subscriptions/add"
          aria-label="Add subscriptions"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-hover"
        >
          <Icon name="plus" />
        </Link>
        <Avatar />
      </div>
    </header>
  )

  if (phase === 'loading')
    return (
      <>
        {header}
        <Card>
          <Skeleton rows={5} />
        </Card>
      </>
    )
  if (phase === 'error')
    return (
      <>
        {header}
        <Card>
          <ErrorState onRetry={retry} />
        </Card>
      </>
    )

  if (!live(subs).length) {
    return (
      <>
        {header}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <StatCard emphasis large label="Monthly spend" value="$0.00" hint="Add a subscription to see your total." />
          <Card className="lg:col-span-2">
            <EmptyState
              icon="search"
              title="Find all your subscriptions in a minute"
              body="Connect your bank, card or email. Tracsub finds what you pay for and keeps it in sync."
              action={
                <div className="flex flex-col items-center gap-2 sm:flex-row">
                  <ButtonLink to="/onboarding/connect">Connect an account</ButtonLink>
                  <ButtonLink to="/subscriptions/add" variant="ghost">
                    Add one manually
                  </ButtonLink>
                </div>
              }
            />
            <p className="m-0 flex items-center justify-center gap-2 text-caption text-muted">
              <Icon name="lock" size={16} /> Read-only. We never see your passwords.
            </p>
          </Card>
        </div>
      </>
    )
  }

  const monthly = monthlyTotal(subs)
  const week = dueWithin(subs, 7)
  const weekTotal = week.reduce((s, x) => s + x.price, 0)
  const tr = trials(subs)
  const soonest = tr[0]
  const month = thisMonth(subs)
  const activeDeals = deals.filter((d) => !dismissedDeals.includes(d.id) && d.matches.every((m) => subs.some((s) => s.id === m && s.status !== 'cancelled')))
  const save = activeDeals.reduce((s, d) => s + d.savePerMonth, 0)
  const alert = priceAlerts(subs)[0]
  const coming = [...tr.filter((s) => daysUntil(s.trialEndDate!) <= 14), ...dueWithin(subs, 14), ...expiring(subs)]
    .sort((a, b) => (a.trialEndDate ?? a.nextPaymentDate ?? a.expirationDate ?? '').localeCompare(b.trialEndDate ?? b.nextPaymentDate ?? b.expirationDate ?? ''))
    .slice(0, 5)
  const checkinDue = settings.checkins && checkinDone !== toIso(today()).slice(0, 7)

  return (
    <>
      {header}

      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        <div className="col-span-2 lg:col-span-1">
          <StatCard emphasis large label="Monthly spend" value={usd(monthly)} hint={`${usdRound(monthly * 12)} a year · ${live(subs).length} subscriptions`} to="/activity" />
        </div>
        <div className="lg:col-span-1">
          <StatCard
            label="Due this week"
            value={usd(weekTotal)}
            hint={week.length ? <span className="font-bold text-warning">{`${week.length} payment${week.length === 1 ? '' : 's'}`}</span> : 'Nothing due'}
            to="/reminders"
          />
        </div>
        <StatCard
          label="Free trials"
          value={String(tr.length)}
          hint={soonest ? <span className="font-bold text-warning">1 ends {inDays(soonest.trialEndDate!)}</span> : 'None running'}
          to="/subscriptions?filter=trials"
        />
        <div className="hidden lg:block">
          <StatCard label="You could save" value={`${usd(save)}/mo`} hint={`${activeDeals.length} deals match your plans`} to="/deals" />
        </div>
      </div>

      {soonest && daysUntil(soonest.trialEndDate!) <= 3 && (
        <div className="mt-4 flex items-start gap-3 rounded-lg bg-warning-soft p-4">
          <Icon name="alert" className="mt-0.5 flex-none text-warning" />
          <div className="min-w-0 flex-1">
            <p className="m-0 font-bold text-ink">
              {soonest.name} trial ends {inDays(soonest.trialEndDate!)}
            </p>
            <p className="m-0 text-label text-ink">
              You'll be charged {usd(soonest.price)} on {shortDate(soonest.trialEndDate!)} unless you cancel.
            </p>
          </div>
          <Link to={`/subscriptions/${soonest.id}`} className="flex-none self-center font-bold text-primary-text">
            Review<span className="sr-only"> {soonest.name} trial</span>
          </Link>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        <Card className="lg:col-span-2" aria-labelledby="coming-h">
          <CardHeader
            id="coming-h"
            title="Due soon"
            action={
              <Link to="/reminders" className="font-bold text-primary-text">
                See all
              </Link>
            }
          />
          <ul className="m-0 list-none p-0">
            {coming.map((s) => (
              <SubRow
                key={s.id}
                sub={s}
                meta={
                  s.isTrial
                    ? `Trial ends ${shortDate(s.trialEndDate!)}`
                    : s.status === 'expiring'
                      ? `Ends ${shortDate(s.expirationDate!)}`
                      : `${s.plan} · ${shortDate(s.nextPaymentDate!)}`
                }
              />
            ))}
          </ul>
        </Card>

        {(alert?.upcomingPrice || checkinDue) && (
          <div className="flex flex-col gap-3 lg:col-span-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:[order:-1]">
        {alert?.upcomingPrice && (
          <Link to={`/alerts/price/${alert.id}`} className="flex items-center gap-3 rounded-lg bg-surface p-4 text-ink no-underline shadow-card card-link">
            <Mono name={alert.name} />
            <span className="flex-1">
              <span className="block font-bold">{alert.name} is raising its price</span>
              <span className="num block text-caption text-muted">
                {usd(alert.price)} to {usd(alert.upcomingPrice.price)} a month from {shortDate(alert.upcomingPrice.from)}
              </span>
            </span>
            <Badge tone="warning">Price going up</Badge>
            <Icon name="chevron" className="text-muted" />
          </Link>
        )}

        {checkinDue && (
          <Link to="/checkin" className="flex items-center gap-3 rounded-lg bg-surface p-4 text-ink no-underline shadow-card card-link">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-sm bg-info-soft text-info">
              <Icon name="spark" />
            </span>
            <span className="flex-1">
              <span className="block font-bold">Monthly check-in</span>
              <span className="block text-caption text-muted">Still using these? 5 quick questions, under a minute.</span>
            </span>
            <Icon name="chevron" className="text-muted" />
          </Link>
        )}
          </div>
        )}

        <Card aria-labelledby="month-h">
          <CardHeader id="month-h" title="This month" />
          <div className="mb-3 flex justify-between text-label">
            <span>
              <span className="block text-muted">Paid</span>
              <span className="num text-heading font-bold">{usd(month.paid)}</span>
            </span>
            <span className="text-right">
              <span className="block text-muted">Still to come</span>
              <span className="num text-heading font-bold">{usd(month.toCome)}</span>
            </span>
          </div>
          <div aria-hidden className="flex h-3 overflow-hidden rounded-full bg-sunken">
            <div className="bg-primary" style={{ width: `${(month.paid / Math.max(month.paid + month.toCome, 1)) * 100}%` }} />
          </div>
          <p className="mt-3 mb-0 text-caption text-muted">Includes trials that will charge if you keep them.</p>
        </Card>

        <Card className="hidden lg:col-span-2 lg:block" aria-labelledby="trend-h">
          <CardHeader
            id="trend-h"
            title="Monthly spend"
            action={
              <Segmented
                label="Chart range"
                value={range}
                onChange={setRange}
                options={[
                  { value: '3', label: '3 months' },
                  { value: '12', label: '12 months' },
                ]}
              />
            }
          />
          <SpendBars data={monthTrend(monthly, Number(range))} caption={`Monthly spend, last ${range} months`} />
        </Card>

        <Card aria-labelledby="cat-h">
          <CardHeader id="cat-h" title="By category" />
          <CategoryBreakdown data={byCategory(subs)} />
        </Card>

        <Card className="hidden lg:col-span-3 lg:block" aria-labelledby="upcoming-h">
          <CardHeader id="upcoming-h" title="Upcoming payments" action={<Link to="/subscriptions" className="font-bold text-primary-text">All subscriptions</Link>} />
          <UpcomingTable />
        </Card>
      </div>
    </>
  )
}

function UpcomingTable() {
  const { subs } = useStore()
  const rows = [...trials(subs), ...dueWithin(subs, 31)]
    .sort((a, b) => (a.trialEndDate ?? a.nextPaymentDate!).localeCompare(b.trialEndDate ?? b.nextPaymentDate!))
    .slice(0, 6)
  return (
    <table className="table-bleed border-collapse text-left">
      <thead>
        <tr className="text-label text-muted">
          <th scope="col" className="py-2 font-bold">Service</th>
          <th scope="col" className="py-2 font-bold">Plan</th>
          <th scope="col" className="py-2 text-right font-bold">Price</th>
          <th scope="col" className="py-2 font-bold pl-6">Next payment</th>
          <th scope="col" className="py-2 font-bold">Paid with</th>
          <th scope="col" className="py-2 font-bold">Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s) => (
          <tr key={s.id} className="row-link-host border-t border-line">
            <td className="py-3">
              <Link to={`/subscriptions/${s.id}`} className="row-link flex items-center gap-3 text-ink no-underline hover:underline">
                <Mono name={s.name} size={32} />
                <span>
                  <span className="block font-bold">{s.name}</span>
                  <span className="block text-caption text-muted">{categoryLabel[s.category]}</span>
                </span>
              </Link>
            </td>
            <td className="py-3">{s.plan}</td>
            <td className="num py-3 text-right font-bold">
              {usd(s.price)}
              <span className="font-normal text-muted">{cycleShort[s.billingCycle]}</span>
            </td>
            <td className="num py-3 pl-6">{shortDate((s.trialEndDate ?? s.nextPaymentDate)!)}</td>
            <td className="num py-3">{payMethod(s, true)}</td>
            <td className="py-3">
              <RowStatus sub={s} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** The mockup's status column: trial in blue, soon in amber, this week in gray, later in mint. Always in words. */
function RowStatus({ sub }: { sub: Subscription }) {
  let tone: Tone = 'mint'
  let text = 'Active'
  if (sub.isTrial) {
    tone = 'info'
    text = 'Free trial'
  } else if (!sub.autopay) {
    tone = 'warning'
    text = 'Manual pay'
  } else if (sub.nextPaymentDate) {
    const n = daysUntil(sub.nextPaymentDate)
    if (n <= 7) {
      tone = n <= 3 ? 'warning' : 'neutral'
      text = relativeDay(sub.nextPaymentDate)
    }
  }
  return <Badge tone={tone}>{text}</Badge>
}
