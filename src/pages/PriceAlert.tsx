import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useTitle } from '../lib/a11y'
import { PageHeader } from '../components/Layout'
import { useToast } from '../components/Toast'
import { Badge, Button, ButtonLink, Card, Dialog, Mono, Switch } from '../components/ui'
import { longDate, shortDate, usd } from '../lib/format'
import { useStore, useSub } from '../store'
import NotFound from './NotFound'

export default function PriceAlert() {
  const { id } = useParams()
  const sub = useSub(id)
  const { keepPrice, settings, updateSettings } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [confirmKeep, setConfirmKeep] = useState(false)
  useTitle(sub?.upcomingPrice ? `${sub.name} is raising its price` : `${sub?.name ?? 'Not found'} price`)

  if (!sub) return <NotFound what="subscription" />
  const up = sub.upcomingPrice
  if (!up) {
    return (
      <>
        <PageHeader title={`${sub.name} price`} back />
        <Card>
          <p className="m-0">There's no price change coming for {sub.name}. You pay {usd(sub.price)} a month.</p>
          <ButtonLink to={`/subscriptions/${sub.id}`} variant="secondary" className="mt-4">
            See {sub.name}
          </ButtonLink>
        </Card>
      </>
    )
  }

  const delta = up.price - sub.price
  const pct = Math.round((delta / sub.price) * 100)
  const firstPrice = sub.priceHistory[0]?.price ?? sub.price
  const since = Math.round(((up.price - firstPrice) / firstPrice) * 100)
  const history = [...sub.priceHistory, { date: up.from, price: up.price }]

  const tiles = [
    { big: `+${usd(delta)}`, small: 'a month' },
    { big: `+${pct}%`, small: 'increase' },
    { big: `+${usd(delta * 12).replace(/\.00$/, '')}`, small: 'a year' },
  ]

  return (
    <>
      <button type="button" onClick={() => nav(-1)} aria-label="Back" className="-ml-2 mb-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-hover">
        <Icon name="back" />
      </button>
      <header className="mb-4 flex items-center gap-3">
        <Mono name={sub.name} size={48} />
        <div className="min-w-0">
          <Badge tone="critical">Price going up</Badge>
          <h1 className="m-0 mt-1 text-title font-bold">{sub.name} is raising its price</h1>
        </div>
      </header>

      <div className="grid max-w-4xl grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-end gap-3">
            <div>
              <p className="m-0 text-label text-muted">Now</p>
              <p className="num m-0 text-title font-bold text-muted line-through">{usd(sub.price)}</p>
            </div>
            <Icon name="chevron" className="mb-2 text-muted" />
            <div>
              <p className="m-0 text-label text-muted">From {shortDate(up.from)}</p>
              <p className="num m-0 text-display font-black">
                {usd(up.price)}
                <span className="text-body font-normal text-muted">/mo</span>
              </p>
            </div>
          </div>
          <ul className="m-0 mt-4 grid list-none grid-cols-3 gap-2 p-0">
            {tiles.map((t) => (
              <li key={t.small} className="rounded-md bg-critical-soft px-3 py-2">
                <span className="num block font-bold text-critical">{t.big}</span>
                <span className="block text-caption text-ink">{t.small}</span>
              </li>
            ))}
          </ul>
          <p className="mb-0 text-caption text-muted">
            Found in {sub.name}'s email on {shortDate(up.foundOn)}. Your next payment, on {shortDate(up.from)}, is the first at the new price.
          </p>
        </Card>

        <div className="flex flex-col gap-4">
          <Card aria-labelledby="ph-h">
            <h2 id="ph-h" className="mt-0 mb-2 text-heading font-bold">
              Price history <span className="text-caption font-bold text-critical">· up {since}% since you joined</span>
            </h2>
            <ol className="m-0 list-none p-0">
              {history.map((h, i) => {
                const last = i === history.length - 1
                return (
                  <li key={h.date + i} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
                    <span aria-hidden className={`h-2.5 w-2.5 flex-none rounded-full ${last ? 'bg-critical' : 'bg-muted'}`} />
                    <span className={`flex-1 ${last ? 'font-bold' : ''}`}>{longDate(h.date)}</span>
                    <span className="text-caption text-muted">{i === 0 ? 'When you joined' : `+${usd(h.price - history[i - 1].price)}`}</span>
                    <span className="num w-16 text-right font-bold">{usd(h.price)}</span>
                  </li>
                )
              })}
            </ol>
          </Card>
          <Card className="py-1 lg:py-1">
            <Switch label="Price alerts" description="Any increase of $1 or more" checked={settings.priceAlerts} onChange={(v) => updateSettings({ priceAlerts: v })} />
          </Card>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-2">
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setConfirmKeep(true)}>
              Keep at {usd(up.price)}
            </Button>
            <ButtonLink to={`/subscriptions/${sub.id}/plan`}>Compare plans</ButtonLink>
          </div>
          <Link to={`/subscriptions/${sub.id}`} className="flex min-h-11 items-center justify-center font-bold text-critical">
            Cancel before {shortDate(up.from)}
          </Link>
        </div>
      </div>

      <Dialog open={confirmKeep} onClose={() => setConfirmKeep(false)} title={`Keep ${sub.name} at ${usd(up.price)}?`}>
        <p className="m-0">Nothing changes on your plan. We'll update your totals and stop showing this alert.</p>
        <div className="flex flex-col gap-2">
          <Button
            block
            onClick={() => {
              keepPrice(sub.id)
              setConfirmKeep(false)
              toast({ text: `${sub.name} kept at ${usd(up.price)} a month` })
              nav(`/subscriptions/${sub.id}`)
            }}
          >
            Keep at {usd(up.price)}
          </Button>
          <Button variant="secondary" block onClick={() => setConfirmKeep(false)}>
            Not yet
          </Button>
        </div>
      </Dialog>
    </>
  )
}
