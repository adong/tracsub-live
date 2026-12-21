export type Category = 'entertainment' | 'home' | 'shopping' | 'professional'
export type BillingCycle = 'week' | 'month' | 'year'
export type Status = 'active' | 'trial' | 'expiring' | 'cancelled'
export type Usage = 'a lot' | 'a little' | 'not at all'

export interface PricePoint {
  date: string
  price: number
}

export interface PlanOption {
  name: string
  detail: string
  price: number
  billingCycle: BillingCycle
}

export interface Payment {
  date: string
  amount: number
}

export interface HelpLinks {
  helpCenter: string
  phone: string
  hours: string
  email: string
  chat: string
}

export interface Subscription {
  id: string
  name: string
  category: Category
  /** e.g. "Music", "Video", shown after the plan. */
  kind: string
  plan: string
  price: number
  billingCycle: BillingCycle
  nextPaymentDate: string | null
  lastPaymentDate: string | null
  /** Last day of access for plans that won't renew. */
  expirationDate: string | null
  cardLast4: string
  autopay: boolean
  isTrial: boolean
  trialEndDate: string | null
  status: Status
  startDate: string
  priceHistory: PricePoint[]
  /** A price increase found in the company's email, not yet in effect. */
  upcomingPrice?: { price: number; from: string; foundOn: string }
  usageCheckins: Usage[]
  payments: Payment[]
  plans: PlanOption[]
  helpLinks: HelpLinks
  /** Billed by an app store: only the person can cancel it there. */
  billedBy?: 'App Store'
  /** Tracsub's own plan. */
  isTracsub?: boolean
  /** Where Tracsub found it. */
  source: string
}

export interface Deal {
  id: string
  title: string
  savePerMonth: number
  summary: string
  matches: string[]
  endsInDays: number
  provider: string
  /** Lines for the comparison on the detail screen. */
  now: { label: string; price: number }[]
  after: { label: string; price: number; note?: string }[]
  changes: string[]
  cta: string
}

export interface ActivityEvent {
  id: string
  date: string
  subId?: string
  name: string
  text: string
  detail: string
  tone?: 'warning' | 'critical' | 'info' | 'mint'
}
