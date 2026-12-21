import type { Subscription } from '../data/types'
import { cycleShort, daysUntil, relativeDay, shortDate, usd } from '../lib/format'
import { Badge, Mono, RowLink, type Tone } from './ui'

/** Status always in words (design system rule: never color alone). */
export function statusOf(s: Subscription): { meta: string; badge?: string; side?: string; sideTone?: Tone; tone: Tone } {
  if (s.status === 'cancelled') {
    const until = s.expirationDate
    return { meta: until && daysUntil(until) >= 0 ? `Access until ${shortDate(until)}` : 'Cancelled', badge: 'Cancelled', tone: 'neutral' }
  }
  if (s.status === 'trial' && s.trialEndDate) {
    const n = daysUntil(s.trialEndDate)
    return {
      meta: `Trial ends ${shortDate(s.trialEndDate)}`,
      badge: n <= 3 ? `Trial · ${n <= 0 ? 'today' : n === 1 ? '1 day' : `${n} days`}` : 'Free trial',
      tone: n <= 3 ? 'warning' : 'info',
    }
  }
  if (s.status === 'expiring' && s.expirationDate) {
    return { meta: `Ends ${shortDate(s.expirationDate)}`, badge: 'Expiring', tone: 'warning' }
  }
  if (s.nextPaymentDate) {
    const n = daysUntil(s.nextPaymentDate)
    return {
      meta: `${s.plan} · ${shortDate(s.nextPaymentDate)}`,
      side: n <= 7 ? relativeDay(s.nextPaymentDate) : undefined,
      sideTone: n <= 3 ? 'warning' : 'neutral',
      badge: n > 7 ? 'Active' : undefined,
      tone: 'mint',
    }
  }
  return { meta: s.plan, badge: 'Active', tone: 'mint' }
}

export function SubRow({ sub, meta, to }: { sub: Subscription; meta?: string; to?: string }) {
  const st = statusOf(sub)
  return (
    <RowLink to={to ?? `/subscriptions/${sub.id}`}>
      <Mono name={sub.name} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-bold">{sub.name}</span>
        <span className="truncate text-caption text-muted">{meta ?? st.meta}</span>
      </span>
      <span className="flex flex-col items-end gap-1">
        <span className={`num font-bold ${sub.status === 'cancelled' ? 'text-muted line-through' : ''}`}>
          {usd(sub.price)}
          <span className="text-caption font-normal text-muted"> {cycleShort[sub.billingCycle]}</span>
        </span>
        {st.side ? <Badge tone={st.sideTone ?? 'neutral'}>{st.side}</Badge> : st.badge ? <Badge tone={st.tone}>{st.badge}</Badge> : null}
      </span>
    </RowLink>
  )
}
