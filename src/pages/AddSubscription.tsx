import { useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '../components/Layout'
import { useToast } from '../components/Toast'
import { Button, Card, Switch, TextField } from '../components/ui'
import type { BillingCycle, Category, Subscription } from '../data/types'
import { categoryLabel } from '../lib/derive'
import { daysUntil, isoFromToday } from '../lib/format'
import { useStore, useSub } from '../store'
import NotFound from './NotFound'

const categories: Category[] = ['entertainment', 'home', 'shopping', 'professional']
const cycles: { value: BillingCycle; label: string }[] = [
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly' },
]

type Errors = Partial<Record<'name' | 'price' | 'date' | 'card' | 'trialEnd', string>>

export default function AddSubscription() {
  const { id } = useParams()
  const editing = useSub(id)
  const { add, update } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)

  const [name, setName] = useState(editing?.name ?? '')
  const [category, setCategory] = useState<Category>(editing?.category ?? 'entertainment')
  const [plan, setPlan] = useState(editing?.plan ?? '')
  const [price, setPrice] = useState(editing ? String(editing.price) : '')
  const [cycle, setCycle] = useState<BillingCycle>(editing?.billingCycle ?? 'month')
  const [date, setDate] = useState(editing?.nextPaymentDate ?? editing?.trialEndDate ?? isoFromToday(14))
  const [card, setCard] = useState(editing?.cardLast4 ?? '')
  const [trial, setTrial] = useState(editing?.isTrial ?? false)
  const [trialEnd, setTrialEnd] = useState(editing?.trialEndDate ?? isoFromToday(7))
  const [errors, setErrors] = useState<Errors>({})

  if (id && !editing) return <NotFound what="subscription" />

  function validate(): Errors {
    const e: Errors = {}
    if (!name.trim()) e.name = 'Enter the service name, like Streamly.'
    const p = Number(price)
    if (!price.trim() || Number.isNaN(p) || p < 0) e.price = 'Enter a price, like 9.99.'
    if (!trial && (!date || daysUntil(date) < 0)) e.date = 'Pick a date that is today or later.'
    if (trial && (!trialEnd || daysUntil(trialEnd) < 0)) e.trialEnd = 'Pick the day the trial ends, today or later.'
    if (card && !/^\d{4}$/.test(card)) e.card = 'Enter only the last 4 digits, like 4417.'
    return e
  }

  function submit(ev: FormEvent) {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) {
      // Move focus to the first field with a problem.
      const first = Object.keys(e)[0]
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
      return
    }
    const p = Math.round(Number(price) * 100) / 100
    const base = {
      name: name.trim(),
      category,
      plan: plan.trim() || 'Standard',
      price: p,
      billingCycle: cycle,
      cardLast4: card || '0000',
      isTrial: trial,
      trialEndDate: trial ? trialEnd : null,
      nextPaymentDate: trial ? null : date,
      status: (trial ? 'trial' : 'active') as Subscription['status'],
    }
    if (editing) {
      update(editing.id, { ...base, status: editing.status === 'cancelled' ? 'cancelled' : base.status })
      toast({ text: `${base.name} saved` })
      nav(`/subscriptions/${editing.id}`)
      return
    }
    const sub: Subscription = {
      ...base,
      id: `${base.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
      kind: categoryLabel[category],
      lastPaymentDate: null,
      expirationDate: null,
      autopay: true,
      startDate: isoFromToday(0),
      priceHistory: [{ date: isoFromToday(0), price: p }],
      usageCheckins: [],
      payments: [],
      plans: [{ name: base.plan, detail: 'Your current plan', price: p, billingCycle: cycle }],
      helpLinks: {
        helpCenter: `${base.name.toLowerCase().replace(/\s+/g, '')}.example/help`,
        phone: 'Not listed',
        hours: '',
        email: `billing@${base.name.toLowerCase().replace(/\s+/g, '')}.example`,
        chat: 'Not listed',
      },
      source: 'Added by hand',
    }
    add(sub)
    toast({ text: `${sub.name} added` })
    nav(`/subscriptions/${sub.id}`)
  }

  return (
    <>
      <PageHeader title={editing ? `Edit ${editing.name}` : 'Add subscription'} back subtitle={editing ? undefined : 'For cash, checks, or anything we missed.'} />
      <form ref={formRef} onSubmit={submit} noValidate className="max-w-xl">
        <Card className="flex flex-col gap-5">
          <TextField name="name" label="Service name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} autoComplete="off" />

          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 text-label font-bold">Category</legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <label key={c} className={`flex h-9 cursor-pointer items-center rounded-full border px-4 text-label font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${category === c ? 'border-transparent bg-teal-soft text-on-teal-soft' : 'border-line hover:bg-hover'}`}>
                  <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)} className="sr-only" />
                  {categoryLabel[c]}
                </label>
              ))}
            </div>
          </fieldset>

          <TextField name="plan" label="Plan" hint="Optional, like Premium or Family." value={plan} onChange={(e) => setPlan(e.target.value)} />

          <div className="grid grid-cols-2 gap-4">
            <TextField name="price" label="Price" prefix="$" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} error={errors.price} placeholder="9.99" />
            <div className="flex flex-col gap-2">
              <label htmlFor="cycle" className="text-label font-bold">
                Billing cycle
              </label>
              <select id="cycle" value={cycle} onChange={(e) => setCycle(e.target.value as BillingCycle)} className="h-11 rounded-md border border-line-strong bg-surface px-3 text-body text-ink">
                {cycles.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-y border-line">
            <Switch label="This is a free trial" description="We'll remind you before it ends." checked={trial} onChange={setTrial} />
          </div>

          {trial ? (
            <TextField name="trialEnd" type="date" label="Trial ends" value={trialEnd} onChange={(e) => setTrialEnd(e.target.value)} error={errors.trialEnd} />
          ) : (
            <TextField name="date" type="date" label="Next payment date" hint="Pick the date of your next payment." value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
          )}

          <TextField
            name="card"
            label="Card used (last 4 digits)"
            hint="Only the last 4 digits. We never ask for full card numbers."
            inputMode="numeric"
            maxLength={4}
            value={card}
            onChange={(e) => setCard(e.target.value.replace(/\D/g, ''))}
            error={errors.card}
          />

          <Button type="submit" block>
            {editing ? 'Save changes' : 'Save subscription'}
          </Button>
        </Card>
      </form>
    </>
  )
}
