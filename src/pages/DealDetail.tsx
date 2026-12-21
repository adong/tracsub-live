import { useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/Layout'
import { useToast } from '../components/Toast'
import { Badge, Button, Card, CardHeader } from '../components/ui'
import { isoFromToday, shortDate, usd } from '../lib/format'
import { useStore } from '../store'
import NotFound from './NotFound'

export default function DealDetail() {
  const { id } = useParams()
  const { deals, dismissDeal } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const deal = deals.find((d) => d.id === id)
  if (!deal) return <NotFound what="deal" />
  const nowTotal = deal.now.reduce((s, x) => s + x.price, 0)
  const afterTotal = deal.after.reduce((s, x) => s + x.price, 0)

  return (
    <>
      <PageHeader title={deal.title} back="/deals" subtitle={<Badge tone="warning">Offer ends {shortDate(isoFromToday(deal.endsInDays))}</Badge>} />
      <div className="grid max-w-4xl gap-4 lg:grid-cols-2">
        <Card aria-labelledby="now-h">
          <CardHeader id="now-h" title="Now" />
          <ul className="m-0 list-none p-0">
            {deal.now.map((l) => (
              <li key={l.label} className="flex justify-between border-b border-line py-2">
                <span>{l.label}</span>
                <span className="num">{usd(l.price)}/mo</span>
              </li>
            ))}
          </ul>
          <p className="num mb-0 flex justify-between pt-3 font-bold">
            <span>Total</span>
            <span>{usd(nowTotal)}/mo</span>
          </p>
        </Card>
        <Card aria-labelledby="after-h" className="ring-2 ring-primary">
          <CardHeader id="after-h" title="With this deal" />
          <ul className="m-0 list-none p-0">
            {deal.after.map((l) => (
              <li key={l.label} className="flex justify-between border-b border-line py-2">
                <span>
                  {l.label}
                  {l.note && <span className="block text-caption text-muted">{l.note}</span>}
                </span>
                <span className="num">{usd(l.price)}/mo</span>
              </li>
            ))}
          </ul>
          <p className="num mb-0 flex justify-between pt-3 font-bold">
            <span>Total</span>
            <span>{usd(afterTotal)}/mo</span>
          </p>
        </Card>
        <Card className="bg-mint lg:col-span-2">
          <p className="m-0 text-label font-bold text-on-mint">You save</p>
          <p className="num m-0 text-display font-black text-on-mint">
            {usd(deal.savePerMonth)}/mo <span className="text-heading font-bold">· {usd(deal.savePerMonth * 12)}/yr</span>
          </p>
        </Card>
        <Card className="lg:col-span-2" aria-labelledby="ch-h">
          <CardHeader id="ch-h" title="What changes" />
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {deal.changes.map((c) => (
              <li key={c} className="flex gap-2">
                <Icon name="check" className="text-primary-text" />
                {c}
              </li>
            ))}
          </ul>
          <p className="mb-0 flex items-center gap-2 text-caption text-muted">
            <Icon name="info" size={16} /> Tracsub may earn a referral fee from {deal.provider} if you take this deal.
          </p>
        </Card>
        <div className="flex flex-col gap-2 lg:col-span-2 lg:flex-row">
          <Button
            className="lg:flex-1"
            icon="external"
            onClick={() => toast({ text: `In the real app this opens ${deal.provider}'s site. This demo stays here.` })}
          >
            {deal.cta}
          </Button>
          <Button
            className="lg:flex-1"
            variant="secondary"
            onClick={() => {
              dismissDeal(deal.id)
              toast({ text: "Got it. We won't show this deal again." })
              nav('/deals')
            }}
          >
            Not interested
          </Button>
        </div>
      </div>
    </>
  )
}
