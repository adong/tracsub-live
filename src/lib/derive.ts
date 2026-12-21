import type { Category, Subscription } from '../data/types'
import { daysUntil, parseIso, subMonthly, today } from './format'
import { nextCharge } from '../store'

export const categoryLabel: Record<Category, string> = {
  entertainment: 'Entertainment',
  home: 'Home',
  shopping: 'Shopping',
  professional: 'Professional',
}

/** Category colors from the design system: used as dots and bars, never as text. */
export const categoryColor: Record<Category, string> = {
  entertainment: 'var(--accent-orange)',
  home: 'var(--mint)',
  professional: 'var(--accent-blue)',
  shopping: 'var(--accent-yellow)',
}

export function live(subs: Subscription[]) {
  return subs.filter((s) => s.status !== 'cancelled')
}

export function monthlyTotal(subs: Subscription[]) {
  // Trials cost nothing until they convert, but the case study counts what you'll pay.
  return live(subs).reduce((sum, s) => sum + subMonthly(s), 0)
}

export function trials(subs: Subscription[]) {
  return subs
    .filter((s) => s.status === 'trial' && s.trialEndDate)
    .sort((a, b) => a.trialEndDate!.localeCompare(b.trialEndDate!))
}

export function dueWithin(subs: Subscription[], days: number) {
  return live(subs)
    .filter((s) => !s.isTrial && s.nextPaymentDate && daysUntil(s.nextPaymentDate) >= 0 && daysUntil(s.nextPaymentDate) <= days)
    .sort((a, b) => a.nextPaymentDate!.localeCompare(b.nextPaymentDate!))
}

export function expiring(subs: Subscription[], days = 31) {
  return subs
    .filter((s) => s.status === 'expiring' && s.expirationDate && daysUntil(s.expirationDate) <= days)
    .sort((a, b) => a.expirationDate!.localeCompare(b.expirationDate!))
}

export function priceAlerts(subs: Subscription[]) {
  return live(subs).filter((s) => s.upcomingPrice)
}

/** Everything ordered by when money next leaves. */
export function byNextCharge(subs: Subscription[]) {
  return [...subs].sort((a, b) => {
    const da = nextCharge(a) ?? a.expirationDate ?? '9999'
    const db = nextCharge(b) ?? b.expirationDate ?? '9999'
    if (a.status === 'cancelled' && b.status !== 'cancelled') return 1
    if (b.status === 'cancelled' && a.status !== 'cancelled') return -1
    return da.localeCompare(db)
  })
}

/** Items that need attention this week: the bell count. */
export function attentionCount(subs: Subscription[], remindDays: number) {
  const t = trials(subs).filter((s) => daysUntil(s.trialEndDate!) <= Math.max(7, remindDays)).length
  return t + dueWithin(subs, 7).length + priceAlerts(subs).length
}

/** This calendar month: what has been paid and what is still to come. */
export function thisMonth(subs: Subscription[]) {
  const t = today()
  const m = t.getMonth()
  const y = t.getFullYear()
  let paid = 0
  let toCome = 0
  for (const s of subs) {
    for (const p of s.payments) {
      const d = parseIso(p.date)
      if (d.getMonth() === m && d.getFullYear() === y && d <= t) paid += p.amount
    }
    if (s.status === 'cancelled') continue
    let next = s.isTrial ? s.trialEndDate : s.nextPaymentDate
    // Weekly plans can charge more than once in the rest of the month.
    let guard = 0
    while (next && guard++ < 6) {
      const d = parseIso(next)
      if (d.getMonth() !== m || d.getFullYear() !== y) break
      if (d >= t) toCome += s.price
      if (s.billingCycle !== 'week') break
      d.setDate(d.getDate() + 7)
      next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }
  }
  return { paid, toCome }
}

export function byCategory(subs: Subscription[]) {
  const out: Record<Category, number> = { entertainment: 0, home: 0, shopping: 0, professional: 0 }
  for (const s of live(subs)) out[s.category] += subMonthly(s)
  return (Object.keys(out) as Category[]).map((c) => ({ category: c, amount: out[c] })).sort((a, b) => b.amount - a.amount)
}

/** Light use for the last three check-ins: suggest a cheaper plan. */
export function cheaperPlan(s: Subscription) {
  const recent = s.usageCheckins.slice(-3)
  const light = recent.length === 3 && recent.every((u) => u !== 'a lot')
  if (!light) return null
  const cheaper = s.plans.filter((p) => p.billingCycle === s.billingCycle && p.price < s.price).sort((a, b) => a.price - b.price)[0]
  return cheaper ?? null
}
