import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../components/Layout'
import { SubRow } from '../components/SubRow'
import { Badge, Button, Card, Chip, EmptyState, Segmented, Skeleton, StatCard, Switch, TextField } from '../components/ui'
import { sampleSubscriptions } from '../data/sample'
import { useTitle } from '../lib/a11y'

/** The component set on one page, for checking both themes side by side. */
export default function Components() {
  useTitle('Components')
  const [on, setOn] = useState(true)
  const [seg, setSeg] = useState<'list' | 'calendar'>('list')
  const [chip, setChip] = useState(true)
  const subs = sampleSubscriptions()
  const swatches = ['bg', 'surface', 'surface-sunken', 'ink', 'ink-muted', 'teal', 'primary', 'teal-soft', 'mint', 'warning', 'critical', 'info']

  const panel = (theme: 'light' | 'dark') => (
    <div data-theme={theme} className="flex flex-col gap-6 rounded-lg bg-bg p-6 text-ink">
      <div className="flex items-center justify-between">
        <Logo />
        <Badge>{theme}</Badge>
      </div>
      <div className="grid grid-cols-6 gap-2">
        {swatches.map((s) => (
          <div key={s} className="flex flex-col gap-1">
            <span className="h-8 rounded-sm border border-line" style={{ background: `var(--${s})` }} />
            <span className="truncate text-caption text-muted">{s}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Cancel plan</Button>
        <Button disabled>Disabled</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge>Neutral</Badge>
        <Badge tone="mint">Active</Badge>
        <Badge tone="info">Free trial</Badge>
        <Badge tone="warning">Trial · 2 days</Badge>
        <Badge tone="critical">Payment failed</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <StatCard emphasis label="Monthly spend" value="$142.86" hint="$1,714 a year" />
        <StatCard label="Due this week" value="$43.47" hint="3 payments" />
      </div>
      <Card>
        <TextField label="Price" prefix="$" placeholder="9.99" hint="What you pay each cycle." />
        <TextField className="mt-4" label="Card used (last 4 digits)" defaultValue="44" error="Enter only the last 4 digits, like 4417." />
        <Switch label="Autopay" description="Pays $15.49 automatically on the 12th" checked={on} onChange={setOn} />
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="View" value={seg} onChange={setSeg} options={[{ value: 'list', label: 'List' }, { value: 'calendar', label: 'Calendar' }]} />
          <Chip selected={chip} onClick={() => setChip(!chip)}>
            Trials 2
          </Chip>
        </div>
      </Card>
      <Card>
        <ul className="m-0 list-none p-0">
          {subs.slice(0, 4).map((s) => (
            <SubRow key={s.id} sub={s} to="/components" />
          ))}
        </ul>
      </Card>
      <Card>
        <Skeleton rows={2} />
      </Card>
      <Card>
        <EmptyState title="No subscriptions yet" body="Connect an account and we'll find them." />
      </Card>
    </div>
  )

  return (
    <main id="main" className="mx-auto max-w-[1280px] p-4 lg:p-8">
      <header className="mb-6">
        <Link to="/settings" className="font-bold text-primary-text">
          Back to the app
        </Link>
        <h1 className="m-0 mt-2 text-title font-bold">Tracsub components</h1>
        <p className="m-0 text-muted">Built from the Tracsub design system tokens. Light and dark side by side.</p>
      </header>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {panel('light')}
        {panel('dark')}
      </div>
    </main>
  )
}
