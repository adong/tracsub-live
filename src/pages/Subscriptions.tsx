import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/Layout'
import { SubRow } from '../components/SubRow'
import { Button, ButtonLink, Card, Chip, Dialog, EmptyState, ErrorState, Skeleton } from '../components/ui'
import { byNextCharge, categoryLabel, dueWithin, expiring, live, monthlyTotal, trials } from '../lib/derive'
import { subMonthly, usd } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import { useStore } from '../store'

type Filter = 'all' | 'trials' | 'week' | 'expiring' | 'cancelled'
type Sort = 'next' | 'price' | 'name'

const sortLabel: Record<Sort, string> = { next: 'Next payment', price: 'Price, high to low', name: 'Name, A to Z' }

export default function Subscriptions() {
  const { subs } = useStore()
  const { phase, retry } = useLoad()
  const [params, setParams] = useSearchParams()
  const filter = (params.get('filter') as Filter) || 'all'
  const [q, setQ] = useState(params.get('q') ?? '')
  const [sort, setSort] = useState<Sort>('next')
  const [sortOpen, setSortOpen] = useState(false)
  // A search from the desktop top bar arrives as ?q=.
  const [lastQ, setLastQ] = useState(params.get('q'))
  if (params.get('q') !== lastQ) {
    setLastQ(params.get('q'))
    if (params.get('q') != null) setQ(params.get('q')!)
  }

  const counts = {
    all: live(subs).length,
    trials: trials(subs).length,
    week: dueWithin(subs, 7).length,
    expiring: expiring(subs).length,
    cancelled: subs.filter((s) => s.status === 'cancelled').length,
  }

  const shown = useMemo(() => {
    let list = subs
    if (filter === 'all') list = live(subs)
    if (filter === 'trials') list = trials(subs)
    if (filter === 'week') list = dueWithin(subs, 7)
    if (filter === 'expiring') list = expiring(subs)
    if (filter === 'cancelled') list = subs.filter((s) => s.status === 'cancelled')
    const needle = q.trim().toLowerCase()
    if (needle) {
      list = list.filter((s) => [s.name, s.plan, s.kind, categoryLabel[s.category]].some((f) => f.toLowerCase().includes(needle)))
    }
    if (sort === 'next') return byNextCharge(list)
    if (sort === 'price') return [...list].sort((a, b) => subMonthly(b) - subMonthly(a))
    return [...list].sort((a, b) => a.name.localeCompare(b.name))
  }, [subs, filter, q, sort])

  const setFilter = (f: Filter) => setParams(f === 'all' ? {} : { filter: f }, { replace: true })

  return (
    <>
      <PageHeader
        title="Subscriptions"
        subtitle={`${counts.all} subscriptions · ${usd(monthlyTotal(subs))} a month`}
        actions={
          <ButtonLink to="/subscriptions/add" variant="secondary" size="sm" icon="plus">
            Add
          </ButtonLink>
        }
      />

      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="flex h-11 flex-1 items-center gap-2 rounded-md border border-line-strong bg-surface px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
          <Icon name="search" className="text-muted" />
          <span className="sr-only">Search subscriptions</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search subscriptions"
            className="min-w-0 flex-1 border-0 bg-transparent text-body text-ink outline-none placeholder:text-muted"
          />
        </label>
        <Button variant="secondary" icon="sliders" className="lg:hidden" onClick={() => setSortOpen(true)} aria-haspopup="dialog">
          Sort: {sortLabel[sort]}
        </Button>
        <label className="hidden items-center gap-2 text-label font-bold text-muted lg:flex">
          Sort by
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="h-11 rounded-md border border-line-strong bg-surface px-3 text-body font-bold text-ink"
          >
            {(Object.keys(sortLabel) as Sort[]).map((s) => (
              <option key={s} value={s}>
                {sortLabel[s]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div role="group" aria-label="Filter" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
        <Chip selected={filter === 'all'} onClick={() => setFilter('all')}>All <span className="num">{counts.all}</span></Chip>
        <Chip selected={filter === 'trials'} onClick={() => setFilter('trials')}>Trials <span className="num">{counts.trials}</span></Chip>
        <Chip selected={filter === 'week'} onClick={() => setFilter('week')}>Due this week <span className="num">{counts.week}</span></Chip>
        <Chip selected={filter === 'expiring'} onClick={() => setFilter('expiring')}>Expiring <span className="num">{counts.expiring}</span></Chip>
        {counts.cancelled > 0 && (
          <Chip selected={filter === 'cancelled'} onClick={() => setFilter('cancelled')}>Cancelled <span className="num">{counts.cancelled}</span></Chip>
        )}
      </div>

      <Dialog open={sortOpen} onClose={() => setSortOpen(false)} title="Sort subscriptions">
        <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
          <legend className="sr-only">Sort by</legend>
          {(Object.keys(sortLabel) as Sort[]).map((k) => (
            <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-hover">
              <input type="radio" name="sort" value={k} checked={sort === k} onChange={() => setSort(k)} className="h-5 w-5 accent-[var(--primary)]" />
              <span className="font-bold">{sortLabel[k]}</span>
            </label>
          ))}
        </fieldset>
        <Button block onClick={() => setSortOpen(false)}>
          Done
        </Button>
      </Dialog>

      <Card>
        {phase === 'loading' ? (
          <Skeleton rows={6} />
        ) : phase === 'error' ? (
          <ErrorState onRetry={retry} />
        ) : !subs.length ? (
          <EmptyState
            title="No subscriptions yet"
            body="Connect an account and we'll find them, or add one by hand."
            action={<ButtonLink to="/onboarding/connect">Connect an account</ButtonLink>}
          />
        ) : !shown.length ? (
          <EmptyState
            icon="search"
            title={q ? `Nothing matches "${q}"` : 'Nothing here right now'}
            body={q ? 'Check the spelling, or add it if we missed it.' : 'Try another filter.'}
            action={
              q ? (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setQ('')}>
                    Clear search
                  </Button>
                  <ButtonLink to="/subscriptions/add" variant="ghost">
                    Add it by hand
                  </ButtonLink>
                </div>
              ) : (
                <Button variant="secondary" onClick={() => setFilter('all')}>
                  Show all
                </Button>
              )
            }
          />
        ) : (
          <>
            <p className="sr-only" aria-live="polite">
              {shown.length} shown, sorted by {sortLabel[sort].toLowerCase()}
            </p>
            <ul className="m-0 list-none p-0">
              {shown.map((s) => (
                <SubRow key={s.id} sub={s} />
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  )
}
