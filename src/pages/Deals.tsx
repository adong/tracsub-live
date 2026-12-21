import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/Layout'
import { Badge, Card, EmptyState, StatCard } from '../components/ui'
import { live } from '../lib/derive'
import { usd } from '../lib/format'
import { useStore } from '../store'

export function useActiveDeals() {
  const { deals, dismissedDeals, subs } = useStore()
  return deals.filter((d) => !dismissedDeals.includes(d.id) && d.matches.every((m) => subs.some((s) => s.id === m && s.status !== 'cancelled')))
}

export default function Deals() {
  const { subs } = useStore()
  const deals = useActiveDeals()
  const save = deals.reduce((s, d) => s + d.savePerMonth, 0)
  const name = (id: string) => subs.find((s) => s.id === id)?.name ?? id

  return (
    <>
      <PageHeader title="Deals and offers" subtitle={`Matched to the ${live(subs).length} plans you already have`} />
      {deals.length ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <StatCard emphasis label="You could save" value={`${usd(save)} a month`} hint={`${deals.length} offers for plans you already pay for`} />
          <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 lg:col-span-2">
            {deals.map((d) => (
              <li key={d.id}>
                <Link to={`/deals/${d.id}`} className="flex gap-4 rounded-lg bg-surface p-4 text-ink no-underline shadow-card card-link lg:p-6">
                  <span className="flex-1">
                    <span className="flex items-start justify-between gap-3">
                      <span className="text-heading font-bold">{d.title}</span>
                      <span className="flex-none">
                        <Badge tone="mint">Save {usd(d.savePerMonth)}/mo</Badge>
                      </span>
                    </span>
                    <span className="mt-1 block">{d.summary}</span>
                    <span className="mt-2 block text-caption font-bold text-primary-text">Matches {d.matches.map(name).join(' and ')}</span>
                  </span>
                  <Icon name="chevron" className="self-center text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Card>
          <EmptyState icon="tag" title="No deals right now" body="We'll show offers here when there's a better price for a plan you already have." />
        </Card>
      )}
      <p className="mt-6 flex items-center gap-2 text-caption text-muted">
        <Icon name="info" size={16} /> Offers come from the providers. Tracsub may earn a referral fee, and we label every deal that pays one.
      </p>
    </>
  )
}
