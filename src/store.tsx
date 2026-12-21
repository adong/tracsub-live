import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cornerCoffeeSub, sampleActivity, sampleDeals, sampleSubscriptions } from './data/sample'
import type { ActivityEvent, Deal, PlanOption, Subscription, Usage } from './data/types'
import { addCycle, isoFromToday, payMethod, toIso, today, usd } from './lib/format'

const KEY = 'tracsub-demo-v2'

export interface Session {
  signedIn: boolean
  name: string
  email: string
  /** Finished onboarding (or skipped it as the demo user). */
  onboarded: boolean
  remindersOn: boolean
  accounts: { id: string; name: string; kind: 'bank' | 'card' | 'email'; needsAttention?: boolean }[]
}

export interface Settings {
  remindDaysBefore: number
  priceAlerts: boolean
  checkins: boolean
  emailNotices: boolean
  simulateError: boolean
}

export interface State {
  session: Session
  subs: Subscription[]
  deals: Deal[]
  dismissedDeals: string[]
  activity: ActivityEvent[]
  /** Month (YYYY-MM) the check-in was finished. */
  checkinDone: string | null
  settings: Settings
}

const demoAccounts: Session['accounts'] = [
  { id: 'harbor', name: 'Harbor Bank checking', kind: 'bank' },
  { id: 'visa', name: 'Visa ending 4417', kind: 'card' },
  { id: 'email', name: 'david@example.com', kind: 'email', needsAttention: true },
]

function demoState(): State {
  return {
    session: { signedIn: true, name: 'David R.', email: 'david@example.com', onboarded: true, remindersOn: true, accounts: demoAccounts },
    subs: sampleSubscriptions(),
    deals: sampleDeals(),
    dismissedDeals: [],
    activity: sampleActivity(),
    checkinDone: null,
    settings: { remindDaysBefore: 3, priceAlerts: true, checkins: true, emailNotices: true, simulateError: false },
  }
}

function signedOutState(): State {
  return { ...demoState(), session: { signedIn: false, name: '', email: '', onboarded: false, remindersOn: false, accounts: [] } }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as State
  } catch {
    /* fall through to a fresh state */
  }
  return signedOutState()
}

let eventId = 0
function event(sub: Pick<Subscription, 'id' | 'name'>, text: string, detail: string, tone?: ActivityEvent['tone']): ActivityEvent {
  return { id: `e${Date.now()}-${eventId++}`, date: toIso(today()), subId: sub.id, name: sub.name, text, detail, tone }
}

interface Actions {
  signIn(name: string, email: string): void
  startOnboarding(name: string, email: string): void
  continueAsDemo(): void
  setReminders(on: boolean): void
  connectAccount(account: Session['accounts'][number]): void
  disconnectAccount(id: string): void
  importFound(ids: string[]): void
  finishOnboarding(): void
  signOut(): void
  resetDemo(): void
  cancel(id: string): void
  undoCancel(id: string): void
  changePlan(id: string, plan: PlanOption): void
  setAutopay(id: string, on: boolean): void
  remove(id: string): Subscription | undefined
  restore(sub: Subscription): void
  add(sub: Subscription): void
  update(id: string, patch: Partial<Subscription>): void
  keepPrice(id: string): void
  recordUsage(id: string, usage: Usage): void
  finishCheckin(): void
  dismissDeal(id: string): void
  updateSettings(patch: Partial<Settings>): void
}

const Ctx = createContext<(State & Actions) | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load)
  const stateRef = useRef(state)
  useLayoutEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage blocked: the demo still works for this visit */
    }
  }, [state])

  const mapSub = useCallback((id: string, fn: (s: Subscription) => Subscription, log?: (before: Subscription) => ActivityEvent) => {
    setState((st) => {
      const before = st.subs.find((s) => s.id === id)
      if (!before) return st
      return {
        ...st,
        subs: st.subs.map((s) => (s.id === id ? fn(s) : s)),
        activity: log ? [log(before), ...st.activity] : st.activity,
      }
    })
  }, [])

  const actions: Actions = useMemo(
    () => ({
      signIn(name, email) {
        setState((st) => ({ ...demoState(), session: { ...demoState().session, name: name || st.session.name || 'David R.', email } }))
      },
      startOnboarding(name, email) {
        setState(() => ({
          ...demoState(),
          subs: [],
          activity: [],
          session: { signedIn: true, name, email, onboarded: false, remindersOn: false, accounts: [] },
        }))
      },
      continueAsDemo() {
        setState(demoState())
      },
      setReminders(on) {
        setState((st) => ({ ...st, session: { ...st.session, remindersOn: on } }))
      },
      connectAccount(account) {
        setState((st) => ({
          ...st,
          session: { ...st.session, accounts: [...st.session.accounts.filter((a) => a.id !== account.id), account] },
        }))
      },
      disconnectAccount(id) {
        setState((st) => ({ ...st, session: { ...st.session, accounts: st.session.accounts.filter((a) => a.id !== id) } }))
      },
      importFound(ids) {
        setState((st) => {
          const found = [...sampleSubscriptions(), cornerCoffeeSub()].filter((s) => ids.includes(s.id))
          const existing = new Set(st.subs.map((s) => s.id))
          return { ...st, subs: [...st.subs, ...found.filter((s) => !existing.has(s.id))], activity: st.activity.length ? st.activity : sampleActivity() }
        })
      },
      finishOnboarding() {
        setState((st) => ({ ...st, session: { ...st.session, onboarded: true } }))
      },
      signOut() {
        setState(signedOutState())
      },
      resetDemo() {
        setState(demoState())
      },
      cancel(id) {
        mapSub(
          id,
          (s) => ({
            ...s,
            status: 'cancelled',
            autopay: false,
            expirationDate: s.trialEndDate ?? s.nextPaymentDate ?? s.expirationDate,
            nextPaymentDate: null,
          }),
          (s) => event(s, s.isTrial ? `${s.name} trial cancelled` : `${s.name} cancelled`, s.isTrial ? 'You won\u2019t be charged' : `Saves ${usd(s.price)} a ${s.billingCycle}`, 'mint'),
        )
      },
      undoCancel(id) {
        const fresh = sampleSubscriptions().find((s) => s.id === id)
        mapSub(id, (s) => {
          const end = s.expirationDate ?? isoFromToday(30)
          return {
            ...s,
            status: s.isTrial ? 'trial' : 'active',
            autopay: true,
            nextPaymentDate: s.isTrial ? s.trialEndDate : end,
            expirationDate: fresh?.expirationDate ?? null,
          }
        })
      },
      changePlan(id, plan) {
        mapSub(
          id,
          (s) => ({
            ...s,
            plan: plan.name,
            price: plan.price,
            billingCycle: plan.billingCycle,
            priceHistory: [...s.priceHistory, { date: s.trialEndDate ?? s.nextPaymentDate ?? toIso(today()), price: plan.price }],
            upcomingPrice: undefined,
          }),
          (s) => event(s, `${s.name} changed to ${plan.name}`, `${usd(s.price)} to ${usd(plan.price)} a ${plan.billingCycle}`, 'mint'),
        )
      },
      setAutopay(id, on) {
        mapSub(
          id,
          (s) => ({ ...s, autopay: on }),
          (s) => event(s, `${s.name} autopay turned ${on ? 'on' : 'off'}`, on ? payMethod(s) : 'You pay it yourself'),
        )
      },
      remove(id) {
        const removed = stateRef.current.subs.find((s) => s.id === id)
        setState((st) => ({ ...st, subs: st.subs.filter((s) => s.id !== id) }))
        return removed
      },
      restore(sub) {
        setState((st) => (st.subs.some((s) => s.id === sub.id) ? st : { ...st, subs: [...st.subs, sub] }))
      },
      add(sub) {
        setState((st) => ({ ...st, subs: [...st.subs, sub], activity: [event(sub, `${sub.name} added`, 'Added by hand', 'info'), ...st.activity] }))
      },
      update(id, patch) {
        mapSub(id, (s) => ({ ...s, ...patch }))
      },
      keepPrice(id) {
        mapSub(
          id,
          (s) =>
            s.upcomingPrice
              ? { ...s, price: s.upcomingPrice.price, priceHistory: [...s.priceHistory, { date: s.upcomingPrice.from, price: s.upcomingPrice.price }], upcomingPrice: undefined }
              : s,
          (s) => event(s, `Kept ${s.name} at the new price`, s.upcomingPrice ? `${usd(s.upcomingPrice.price)} a month` : ''),
        )
      },
      recordUsage(id, usage) {
        mapSub(id, (s) => ({ ...s, usageCheckins: [...s.usageCheckins, usage] }))
      },
      finishCheckin() {
        setState((st) => ({ ...st, checkinDone: toIso(today()).slice(0, 7) }))
      },
      dismissDeal(id) {
        setState((st) => ({ ...st, dismissedDeals: [...st.dismissedDeals, id] }))
      },
      updateSettings(patch) {
        setState((st) => ({ ...st, settings: { ...st.settings, ...patch } }))
      },
    }),
    [mapSub],
  )

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore outside StoreProvider')
  return v
}

export function useSub(id: string | undefined) {
  const { subs } = useStore()
  return subs.find((s) => s.id === id)
}

/** Next date money leaves for a subscription, or null. */
export function nextCharge(s: Subscription): string | null {
  if (s.status === 'cancelled') return null
  if (s.isTrial) return s.trialEndDate
  return s.nextPaymentDate
}

export { addCycle }
