import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/Layout'
import { SubRow } from '../components/SubRow'
import { Badge, Card, CardHeader, EmptyState, Mono, Segmented } from '../components/ui'
import type { Subscription } from '../data/types'
import { attentionCount, dueWithin, expiring, live, priceAlerts, trials } from '../lib/derive'
import { addCycle, daysUntil, parseIso, payMethod, shortDate, toIso, today, usd } from '../lib/format'
import { useStore } from '../store'

export default function Reminders() {
  const { subs, settings, updateSettings } = useStore()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'calendar' ? 'calendar' : 'list'
  const count = attentionCount(subs, settings.remindDaysBefore)

  return (
    <>
      <PageHeader
        title="Reminders"
        subtitle={count ? `${count} need your attention this week` : 'Nothing needs you this week'}
        actions={
          <Segmented
            label="View"
            value={view}
            onChange={(v) => setParams(v === 'list' ? {} : { view: v }, { replace: true })}
            options={[
              { value: 'list', label: 'List' },
              { value: 'calendar', label: 'Calendar' },
            ]}
          />
        }
      />
      {view === 'list' ? <ReminderList /> : <Calendar />}
      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="remind-days" className="flex flex-col">
            <span className="font-bold">Remind me</span>
            <span className="text-caption text-muted">Payments, trial ends and expiry dates</span>
          </label>
          <select
            id="remind-days"
            value={settings.remindDaysBefore}
            onChange={(e) => updateSettings({ remindDaysBefore: Number(e.target.value) })}
            className="h-11 rounded-md border border-line-strong bg-surface px-3 font-bold text-ink"
          >
            {[1, 2, 3, 5, 7].map((n) => (
              <option key={n} value={n}>
                {n} day{n > 1 ? 's' : ''} before
              </option>
            ))}
          </select>
        </div>
      </Card>
    </>
  )
}

function ReminderList() {
  const { subs } = useStore()
  const tr = trials(subs)
  const week = dueWithin(subs, 7)
  const exp = expiring(subs)
  const alerts = priceAlerts(subs)
  if (!tr.length && !week.length && !exp.length && !alerts.length) {
    return (
      <Card>
        <EmptyState icon="bell" title="You're all caught up" body="No trials ending, payments due or plans expiring in the next week." />
      </Card>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {tr.length > 0 && (
        <Group title="Trials ending" count={tr.length}>
          {tr.map((s) => (
            <SubRow key={s.id} sub={s} meta={`Free until ${shortDate(s.trialEndDate!)}`} />
          ))}
        </Group>
      )}
      {alerts.length > 0 && (
        <Group title="Price going up" count={alerts.length}>
          {alerts.map((s) => (
            <SubRow key={s.id} sub={s} to={`/alerts/price/${s.id}`} meta={`${usd(s.price)} to ${usd(s.upcomingPrice!.price)} from ${shortDate(s.upcomingPrice!.from)}`} />
          ))}
        </Group>
      )}
      {week.length > 0 && (
        <Group title="Due this week" count={week.length}>
          {week.map((s) => (
            <SubRow key={s.id} sub={s} meta={s.autopay ? `Autopay · ${payMethod(s, true)}` : 'Pay manually'} />
          ))}
        </Group>
      )}
      {exp.length > 0 && (
        <Group title="Expiring this month" count={exp.length}>
          {exp.map((s) => (
            <SubRow key={s.id} sub={s} meta="Won't renew" />
          ))}
        </Group>
      )}
    </div>
  )
}

function Group({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mt-0 mb-2 text-heading font-bold">
        {title} <span className="num text-muted">{count}</span>
      </h2>
      <Card className="py-1 lg:py-1">
      <ul className="m-0 list-none p-0">{children}</ul>
      </Card>
    </section>
  )
}

interface CalEvent {
  sub: Subscription
  kind: 'payment' | 'trial' | 'expires' | 'price'
  amount: number
}

/** Project every charge, trial end and expiry into one month. */
function eventsFor(subs: Subscription[], year: number, month: number) {
  const map = new Map<string, CalEvent[]>()
  const push = (iso: string, e: CalEvent) => {
    const d = parseIso(iso)
    if (d.getFullYear() !== year || d.getMonth() !== month) return
    map.set(iso, [...(map.get(iso) ?? []), e])
  }
  const end = toIso(new Date(year, month + 1, 0))
  for (const s of live(subs)) {
    if (s.isTrial && s.trialEndDate) {
      push(s.trialEndDate, { sub: s, kind: 'trial', amount: s.price })
      let n = addCycle(s.trialEndDate, s.billingCycle)
      while (n <= end) {
        push(n, { sub: s, kind: 'payment', amount: s.price })
        n = addCycle(n, s.billingCycle)
      }
    }
    if (s.status === 'expiring' && s.expirationDate) push(s.expirationDate, { sub: s, kind: 'expires', amount: 0 })
    if (s.nextPaymentDate) {
      let n = s.nextPaymentDate
      let guard = 0
      while (n <= end && guard++ < 60) {
        const isPrice = s.upcomingPrice && n === s.upcomingPrice.from
        push(n, { sub: s, kind: isPrice ? 'price' : 'payment', amount: isPrice ? s.upcomingPrice!.price : s.price })
        n = addCycle(n, s.billingCycle)
      }
    }
  }
  return map
}

const kindLabel: Record<CalEvent['kind'], string> = { payment: 'Payment', trial: 'Trial ends', expires: 'Plan ends', price: 'New price' }
function describe(ev: CalEvent[]) {
  const n = (k: CalEvent['kind']) => ev.filter((e) => e.kind === k).length
  const parts: string[] = []
  if (n('payment')) parts.push(`${n('payment')} payment${n('payment') > 1 ? 's' : ''}`)
  if (n('trial')) parts.push(`${n('trial')} trial ending`)
  if (n('price')) parts.push(`${n('price')} new price`)
  if (n('expires')) parts.push(`${n('expires')} plan ending`)
  return parts.join(', ')
}

const kindTone = { payment: 'mint', trial: 'warning', expires: 'neutral', price: 'warning' } as const

function Calendar() {
  const { subs } = useStore()
  const t = today()
  const [cursor, setCursor] = useState({ y: t.getFullYear(), m: t.getMonth() })
  const [selected, setSelected] = useState(toIso(t))
  const events = useMemo(() => eventsFor(subs, cursor.y, cursor.m), [subs, cursor])
  const first = new Date(cursor.y, cursor.m, 1)
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate()
  const lead = first.getDay()
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
  const gridRef = useRef<HTMLTableSectionElement>(null)

  /** Arrow keys move by a day or a week; Home and End go to the start and end of the week; Page keys change month. */
  function onDayKey(e: React.KeyboardEvent<HTMLButtonElement>) {
    const cur = parseIso(selected)
    const d = new Date(cur)
    const k = e.key
    if (k === 'ArrowLeft') d.setDate(d.getDate() - 1)
    else if (k === 'ArrowRight') d.setDate(d.getDate() + 1)
    else if (k === 'ArrowUp') d.setDate(d.getDate() - 7)
    else if (k === 'ArrowDown') d.setDate(d.getDate() + 7)
    else if (k === 'Home') d.setDate(d.getDate() - d.getDay())
    else if (k === 'End') d.setDate(d.getDate() + (6 - d.getDay()))
    else if (k === 'PageUp') d.setMonth(d.getMonth() - 1)
    else if (k === 'PageDown') d.setMonth(d.getMonth() + 1)
    else return
    e.preventDefault()
    if (d.getMonth() !== cursor.m || d.getFullYear() !== cursor.y) setCursor({ y: d.getFullYear(), m: d.getMonth() })
    setSelected(toIso(d))
    pendingFocus.current = d.getDate()
  }
  const pendingFocus = useRef<number | null>(null)
  useEffect(() => {
    if (pendingFocus.current == null) return
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${pendingFocus.current}"]`)?.focus()
    pendingFocus.current = null
  }, [selected, cursor])
  const monthName = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const monthTotal = [...events.values()].flat().reduce((s, e) => s + e.amount, 0)
  const dayEvents = events.get(selected) ?? []

  const move = (delta: number) => {
    const d = new Date(cursor.y, cursor.m + delta, 1)
    setCursor({ y: d.getFullYear(), m: d.getMonth() })
    setSelected(toIso(d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear() ? t : d))
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-hover">
            <Icon name="back" />
          </button>
          <div className="text-center">
            <h2 className="m-0 text-heading font-bold" aria-live="polite">
              {monthName}
            </h2>
            <p className="num m-0 text-caption text-muted">{usd(monthTotal)} due</p>
          </div>
          <button type="button" onClick={() => move(1)} aria-label="Next month" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-hover">
            <Icon name="chevron" />
          </button>
        </div>
        <table role="grid" aria-label={`${monthName}. Use arrow keys to move between days.`} className="w-full table-fixed border-separate border-spacing-1">
          <thead>
            <tr>
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                <th key={d} scope="col" abbr={d} className="py-1 text-center text-caption font-bold text-muted">
                  <span aria-hidden>{d[0]}</span>
                  <span className="sr-only">{d}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={gridRef}>
            {weeks.map((week, w) => (
              <tr key={w}>
                {week.map((day, i) => {
                  if (!day) return <td key={`b${w}-${i}`} />
                  const iso = toIso(new Date(cursor.y, cursor.m, day))
                  const ev = events.get(iso) ?? []
                  const isToday = iso === toIso(t)
                  const isSel = iso === selected
                  return (
                    <td key={iso} className="p-0">
                      <button
                        type="button"
                        data-day={day}
                        tabIndex={isSel ? 0 : -1}
                        onClick={() => setSelected(iso)}
                        onKeyDown={onDayKey}
                        aria-pressed={isSel}
                        aria-current={isToday ? 'date' : undefined}
                        aria-label={`${parseIso(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${isToday ? ', today' : ''}${ev.length ? `, ${describe(ev)}` : ', nothing due'}`}
                        className={`flex aspect-square w-full flex-col items-center justify-start gap-1 rounded-md pt-1.5 text-label sm:aspect-[4/3] ${
                          isSel ? 'bg-primary text-on-primary' : isToday ? 'bg-teal-soft font-bold text-on-teal-soft' : 'hover:bg-hover'
                        }`}
                      >
                        <span className="num">{day}</span>
                        {ev.length > 0 && (
                          <span className="flex gap-0.5" aria-hidden>
                            {ev.slice(0, 3).map((e, j) =>
                              e.kind === 'payment' ? (
                                <span key={j} className="h-1.5 w-1.5 rounded-full" style={{ background: isSel ? 'var(--on-primary)' : 'var(--teal)' }} />
                              ) : (
                                // Trial ends, new prices and plan ends are a ring, not just another color.
                                <span key={j} className="h-1.5 w-1.5 rounded-full border-[1.5px]" style={{ borderColor: isSel ? 'var(--on-primary)' : 'var(--warning)' }} />
                              ),
                            )}
                          </span>
                        )}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mb-0 flex flex-wrap gap-4 text-caption text-muted" aria-hidden>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-teal" /> Payment
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full border-[1.5px] border-warning" /> Trial ends, new price or plan ends
          </span>
        </p>
      </Card>

      <Card aria-live="polite">
        <CardHeader title={parseIso(selected).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} />
        {dayEvents.length ? (
          <ul className="m-0 list-none p-0">
            {dayEvents.map((e) => (
              <li key={e.sub.id + e.kind} className="border-b border-line last:border-b-0">
                <Link to={e.kind === 'price' ? `/alerts/price/${e.sub.id}` : `/subscriptions/${e.sub.id}`} className="row-bleed flex items-center gap-3 py-3 text-ink no-underline hover:bg-hover">
                  <Mono name={e.sub.name} />
                  <span className="flex-1">
                    <span className="block font-bold">{e.sub.name}</span>
                    <Badge tone={kindTone[e.kind]}>{kindLabel[e.kind]}</Badge>
                  </span>
                  <span className="num font-bold">{e.amount ? usd(e.amount) : ''}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-muted">{daysUntil(selected) < 0 ? 'Nothing was due this day.' : 'Nothing due this day.'}</p>
        )}
      </Card>
    </div>
  )
}
