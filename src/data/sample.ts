import { addCycle, isoFromToday } from '../lib/format'
import type { ActivityEvent, BillingCycle, Category, Deal, HelpLinks, PlanOption, Subscription } from './types'

/**
 * Fake sample data for the demo. Names are fictional; no real logos.
 * Every date is relative to the day the demo is opened, so the story
 * ("Tunebox trial ends in 2 days") is always true when someone clicks through.
 */

function help(slug: string, phone: string): HelpLinks {
  return {
    helpCenter: `${slug}.example/help`,
    phone,
    hours: 'Every day, 6 am to 9 pm PT',
    email: `billing@${slug}.example`,
    chat: 'Usually replies in 5 minutes',
  }
}

/** Past payments back from the next one, each at the price in effect that day, never before the start date. */
function pastPayments(next: string | null, cycle: BillingCycle, count: number, history: { date: string; price: number }[], start: string) {
  if (!next) return []
  const out = []
  for (let i = 1; i <= count; i++) {
    const date = addCycle(next, cycle, -i)
    if (date < start) break
    const inEffect = [...history].reverse().find((h) => h.date <= date) ?? history[0]
    out.push({ date, amount: inEffect.price })
  }
  return out
}

interface Seed {
  id: string
  name: string
  category: Category
  kind: string
  plan: string
  price: number
  billingCycle?: BillingCycle
  next?: number | null
  trialEnds?: number
  expires?: number
  card?: string
  autopay?: boolean
  startMonthsAgo: number
  history?: number
  plans?: PlanOption[]
  priceHistory?: { monthsAgo: number; price: number }[]
  source?: string
  extra?: Partial<Subscription>
}

function monthsAgo(n: number) {
  return isoFromToday(-Math.round(n * 30.4))
}

function make(s: Seed): Subscription {
  const cycle = s.billingCycle ?? 'month'
  const isTrial = s.trialEnds !== undefined
  const expiring = s.expires !== undefined
  const next = isTrial ? isoFromToday(s.trialEnds!) : s.next === null || expiring ? null : isoFromToday(s.next ?? 10)
  const lastFromNext = next && !isTrial ? addCycle(next, cycle, -1) : null
  const startDate = monthsAgo(s.startMonthsAgo)
  const priceHistory = (s.priceHistory ?? [{ monthsAgo: s.startMonthsAgo, price: s.price }]).map((p) => ({ date: monthsAgo(p.monthsAgo), price: p.price }))
  const defaultCount = cycle === 'year' ? 3 : cycle === 'week' ? 10 : 12
  const payments = isTrial ? [] : pastPayments(next ?? (expiring ? isoFromToday(s.expires! + 1) : null), cycle, s.history ?? defaultCount, priceHistory, startDate)
  return {
    id: s.id,
    name: s.name,
    category: s.category,
    kind: s.kind,
    plan: s.plan,
    price: s.price,
    billingCycle: cycle,
    nextPaymentDate: next,
    lastPaymentDate: payments[0]?.date ?? lastFromNext,
    expirationDate: expiring ? isoFromToday(s.expires!) : null,
    cardLast4: s.card ?? '4417',
    autopay: s.autopay ?? !expiring,
    isTrial,
    trialEndDate: isTrial ? isoFromToday(s.trialEnds!) : null,
    status: isTrial ? 'trial' : expiring ? 'expiring' : 'active',
    startDate,
    priceHistory,
    usageCheckins: [],
    payments,
    plans: s.plans ?? [
      { name: s.plan, detail: 'Your current plan', price: s.price, billingCycle: cycle },
    ],
    helpLinks: help(s.name.toLowerCase().replace(/\s+/g, ''), '1-800-555-0' + (100 + s.name.length * 7)),
    source: s.source ?? (cycle === 'year' ? 'Checking · yearly' : `Visa ${s.card ?? '4417'} · ${cycle === 'week' ? 'weekly' : 'monthly'}`),
    ...s.extra,
  }
}

export function sampleSubscriptions(): Subscription[] {
  return [
    make({
      id: 'tunebox', name: 'Tunebox', category: 'entertainment', kind: 'Music', plan: 'Family', price: 16.99,
      trialEnds: 2, startMonthsAgo: 1, source: 'Trial found in your email',
      plans: [
        { name: 'Individual', detail: '1 listener', price: 10.99, billingCycle: 'month' },
        { name: 'Duo', detail: '2 listeners', price: 14.99, billingCycle: 'month' },
        { name: 'Family', detail: 'Up to 6 listeners', price: 16.99, billingCycle: 'month' },
        { name: 'Family yearly', detail: 'Up to 6 listeners, billed yearly', price: 169.99, billingCycle: 'year' },
      ],
    }),
    make({
      id: 'streamly', name: 'Streamly', category: 'entertainment', kind: 'Video', plan: 'Premium', price: 15.49,
      next: 3, startMonthsAgo: 21,
      priceHistory: [{ monthsAgo: 21, price: 13.99 }, { monthsAgo: 9, price: 15.49 }],
      plans: [
        { name: 'Basic', detail: 'HD, 1 screen, with ads', price: 7.99, billingCycle: 'month' },
        { name: 'Standard', detail: 'Full HD, 2 screens', price: 11.99, billingCycle: 'month' },
        { name: 'Premium', detail: '4K, 4 screens', price: 15.49, billingCycle: 'month' },
      ],
      extra: { usageCheckins: ['a little', 'a little'] },
    }),
    make({
      id: 'freshcrate', name: 'Freshcrate', category: 'shopping', kind: 'Meal kits', plan: 'Weekly box', price: 14.99,
      billingCycle: 'week', next: 5, startMonthsAgo: 7,
      plans: [
        { name: 'Every other week', detail: '3 meals for 2, twice a month', price: 14.99, billingCycle: 'week' },
        { name: 'Weekly box', detail: '3 meals for 2, every week', price: 14.99, billingCycle: 'week' },
      ],
    }),
    make({
      id: 'fitloop', name: 'FitLoop', category: 'home', kind: 'Fitness', plan: 'Monthly', price: 11.99,
      next: 6, autopay: false, startMonthsAgo: 23, card: '0921', source: 'Checking · monthly',
      priceHistory: [{ monthsAgo: 23, price: 9.99 }, { monthsAgo: 9, price: 11.99 }],
      plans: [
        { name: 'Monthly', detail: 'All classes', price: 11.99, billingCycle: 'month' },
        { name: 'Yearly', detail: 'All classes, billed yearly', price: 119, billingCycle: 'year' },
      ],
      extra: { upcomingPrice: { price: 12.99, from: isoFromToday(6), foundOn: isoFromToday(-9) } },
    }),
    make({
      id: 'gamevault', name: 'Gamevault', category: 'entertainment', kind: 'Games', plan: 'Standard', price: 9.99,
      trialEnds: 9, startMonthsAgo: 0.2, source: 'Trial found in your email',
      extra: { billedBy: 'App Store' },
    }),
    make({
      id: 'newsleaf', name: 'Newsleaf', category: 'entertainment', kind: 'News', plan: 'Digital', price: 4.99,
      expires: 22, startMonthsAgo: 14, source: 'Visa 4417 · monthly',
    }),
    make({
      id: 'cloudnest', name: 'CloudNest', category: 'professional', kind: 'Storage', plan: '2 TB', price: 99.99,
      billingCycle: 'year', next: 84, startMonthsAgo: 34, card: '0921',
      plans: [
        { name: '200 GB', detail: 'Billed yearly', price: 29.99, billingCycle: 'year' },
        { name: '2 TB', detail: 'Includes Inkwell Pro', price: 99.99, billingCycle: 'year' },
      ],
    }),
    make({
      id: 'inkwell', name: 'Inkwell Pro', category: 'professional', kind: 'Writing', plan: 'Pro', price: 9.99,
      next: 17, startMonthsAgo: 11,
    }),
    make({
      id: 'codehub', name: 'Codehub', category: 'professional', kind: 'Developer tools', plan: 'Pro', price: 7.0,
      next: 20, startMonthsAgo: 26, card: '2208',
    }),
    make({
      id: 'pagewise', name: 'Pagewise', category: 'entertainment', kind: 'Audiobooks', plan: '1 credit a month', price: 11.99,
      next: 12, startMonthsAgo: 16,
      extra: { usageCheckins: ['not at all'] },
    }),
    make({
      id: 'homeguard', name: 'Homeguard', category: 'home', kind: 'Home security', plan: 'Cameras plus', price: 19.99,
      next: 14, startMonthsAgo: 30, card: '0921', source: 'Checking · monthly',
    }),
    make({
      id: 'kidspark', name: 'Kidspark', category: 'home', kind: 'Kids learning', plan: 'Family', price: 6.99,
      next: 25, startMonthsAgo: 5,
    }),
    make({
      id: 'snapframe', name: 'Snapframe', category: 'home', kind: 'Photos', plan: '100 GB', price: 2.99,
      next: 9, startMonthsAgo: 40,
    }),
    make({
      id: 'leafcart', name: 'Leafcart', category: 'shopping', kind: 'Delivery', plan: 'Member', price: 9.99,
      next: 27, startMonthsAgo: 13,
    }),
    make({
      id: 'tracsub-plus', name: 'Tracsub Plus', category: 'professional', kind: 'Finance', plan: 'Plus', price: 3.99,
      next: 31, startMonthsAgo: 3, source: 'Your Tracsub plan',
      plans: [
        { name: 'Free', detail: 'Tracking, reminders and one-tap cancel', price: 0, billingCycle: 'month' },
        { name: 'Plus', detail: 'Unlimited accounts, price alerts, check-ins', price: 3.99, billingCycle: 'month' },
        { name: 'Plus yearly', detail: 'Same as Plus, billed yearly', price: 39.99, billingCycle: 'year' },
      ],
      extra: { isTracsub: true },
    }),
  ]
}

/** Found during the simulated bank scan: one isn't a subscription. */
export const scanMaybe = {
  id: 'corner-coffee',
  name: 'Corner Coffee',
  detail: '4 charges, amounts vary',
  price: 6.2,
}

/** Corner Coffee as a tracked plan, if the person ticks it on the review screen. */
export function cornerCoffeeSub(): Subscription {
  return make({
    id: scanMaybe.id, name: scanMaybe.name, category: 'shopping', kind: 'Coffee', plan: 'Pay as you go', price: scanMaybe.price,
    next: 9, autopay: false, startMonthsAgo: 4, history: 4, card: '4417', source: 'Visa · 4 charges, amounts vary',
  })
}

export function sampleDeals(): Deal[] {
  return [
    {
      id: 'bundle', title: 'Bundle Streamly and Tunebox', savePerMonth: 7.5,
      summary: 'Same two plans, one bill. Starts when your Tunebox trial ends.',
      matches: ['streamly', 'tunebox'], endsInDays: 22, provider: 'Streamly',
      now: [{ label: 'Streamly', price: 15.49 }, { label: 'Tunebox', price: 16.99 }],
      after: [{ label: 'Both plans', price: 24.98, note: 'Billed by Streamly' }],
      changes: [
        'One bill from Streamly, each month',
        'Your Tunebox trial ends first, then the bundle starts',
        'Tunebox stays Family, with up to 6 listeners',
      ],
      cta: 'Get this deal on Streamly',
    },
    {
      id: 'storage', title: "You're paying twice for storage", savePerMonth: 9.99,
      summary: 'Your CloudNest 2 TB plan already includes Inkwell Pro.',
      matches: ['cloudnest', 'inkwell'], endsInDays: 60, provider: 'CloudNest',
      now: [{ label: 'CloudNest 2 TB', price: 8.33 }, { label: 'Inkwell Pro', price: 9.99 }],
      after: [{ label: 'CloudNest 2 TB', price: 8.33, note: 'Inkwell Pro included' }],
      changes: ['Turn on Inkwell Pro in your CloudNest account', 'Then cancel your separate Inkwell Pro plan'],
      cta: 'Turn on Inkwell in CloudNest',
    },
    {
      id: 'fitloop-yearly', title: 'FitLoop yearly plan', savePerMonth: 3.07,
      summary: 'Pay $119 a year instead of $155.88.',
      matches: ['fitloop'], endsInDays: 30, provider: 'FitLoop',
      now: [{ label: 'FitLoop Monthly', price: 12.99 }],
      after: [{ label: 'FitLoop Yearly', price: 9.92, note: '$119 billed once a year' }],
      changes: ['One payment of $119 a year', 'Locks in your price for 12 months'],
      cta: 'Switch to yearly on FitLoop',
    },
    {
      id: 'newsleaf-stay', title: 'Newsleaf stay offer', savePerMonth: 2.5,
      summary: 'Half price for 6 months if you renew before your plan ends.',
      matches: ['newsleaf'], endsInDays: 22, provider: 'Newsleaf',
      now: [{ label: 'Newsleaf Digital', price: 4.99 }],
      after: [{ label: 'Newsleaf Digital', price: 2.49, note: 'For 6 months, then $4.99' }],
      changes: ['Your plan renews instead of ending', 'Half price for the next 6 months'],
      cta: 'Renew on Newsleaf',
    },
  ]
}

export function sampleActivity(): ActivityEvent[] {
  return [
    { id: 'a1', date: isoFromToday(-9), subId: 'fitloop', name: 'FitLoop', text: 'FitLoop is raising its price', detail: '$11.99 to $12.99 a month', tone: 'warning' },
    { id: 'a2', date: isoFromToday(-12), subId: 'streamly', name: 'Streamly', text: 'Streamly charged $15.49', detail: 'Visa ending 4417' },
    { id: 'a3', date: isoFromToday(-28), subId: 'tunebox', name: 'Tunebox', text: 'Tunebox free trial started', detail: 'Ends in 30 days', tone: 'info' },
    { id: 'a4', date: isoFromToday(-31), subId: 'newsleaf', name: 'Newsleaf', text: 'Newsleaf set to end', detail: 'Turned off renewal', tone: 'warning' },
  ]
}

/** Monthly spend for the five months before this one, as a share of today's total. */
/** Spend in each of the 11 months before this one, as a share of this month. */
export const spendTrendShape = [0.68, 0.7, 0.71, 0.74, 0.76, 0.79, 0.82, 0.86, 0.91, 0.97, 1.0]
