import type { BillingCycle, Subscription } from '../data/types'

const DAY = 86_400_000

/** Today at local midnight. */
export function today(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

/** ISO date (YYYY-MM-DD) for a day offset from today. */
export function isoFromToday(days: number): string {
  const d = today()
  d.setDate(d.getDate() + days)
  return toIso(d)
}

export function toIso(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function daysUntil(iso: string): number {
  return Math.round((parseIso(iso).getTime() - today().getTime()) / DAY)
}

export function addCycle(iso: string, cycle: BillingCycle, times = 1): string {
  const d = parseIso(iso)
  if (cycle === 'week') d.setDate(d.getDate() + 7 * times)
  if (cycle === 'month') d.setMonth(d.getMonth() + times)
  if (cycle === 'year') d.setFullYear(d.getFullYear() + times)
  return toIso(d)
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const moneyRound = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export function usd(n: number): string {
  return money.format(n)
}

/** Whole dollars for big yearly numbers: "$1,714". */
export function usdRound(n: number): string {
  return moneyRound.format(n)
}

/** "Dec 12", or "Dec 12, 2027" when not this year. */
export function shortDate(iso: string): string {
  const d = parseIso(iso)
  const sameYear = d.getFullYear() === today().getFullYear()
  return d.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' })
}

export function longDate(iso: string): string {
  return parseIso(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Design system rule: relative within 7 days, then the date. */
export function relativeDay(iso: string): string {
  const n = daysUntil(iso)
  if (n < -1) return `${-n} days ago`
  if (n === -1) return 'Yesterday'
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  if (n <= 7) return `In ${n} days`
  return shortDate(iso)
}

export function inDays(iso: string): string {
  const n = daysUntil(iso)
  if (n <= 0) return 'today'
  if (n === 1) return 'in 1 day'
  return `in ${n} days`
}

export const cycleShort: Record<BillingCycle, string> = { week: '/wk', month: '/mo', year: '/yr' }
export const cycleWord: Record<BillingCycle, string> = { week: 'week', month: 'month', year: 'year' }
export const cycleAdverb: Record<BillingCycle, string> = { week: 'weekly', month: 'monthly', year: 'yearly' }

/** What a plan costs per month, for totals. */
export function monthlyCost(price: number, cycle: BillingCycle): number {
  if (cycle === 'week') return (price * 52) / 12
  if (cycle === 'year') return price / 12
  return price
}

export function subMonthly(s: Subscription): number {
  if (s.status === 'cancelled') return 0
  return monthlyCost(s.price, s.billingCycle)
}

/** "Visa ending 4417" or "Checking ending 0921"; short: "Visa 4417". */
export function payMethod(s: Pick<Subscription, 'source' | 'cardLast4'>, short = false): string {
  const kind = s.source.startsWith('Checking') ? 'Checking' : 'Visa'
  return short ? `${kind} ${s.cardLast4}` : `${kind} ending ${s.cardLast4}`
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
