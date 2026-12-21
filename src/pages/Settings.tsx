import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/Layout'
import { useToast } from '../components/Toast'
import { Badge, Button, ButtonLink, Card, CardHeader, Dialog, Segmented, Switch } from '../components/ui'
import { usd } from '../lib/format'
import { useStore } from '../store'

type Theme = 'system' | 'light' | 'dark'

function applyTheme(t: Theme) {
  try {
    localStorage.setItem('tracsub-theme', t)
  } catch {
    /* storage blocked */
  }
  const resolved = t === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t
  document.documentElement.dataset.theme = resolved
}

export default function Settings() {
  const { session, settings, updateSettings, setReminders, subs, resetDemo, signOut } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return (localStorage.getItem('tracsub-theme') as Theme) || 'system'
    } catch {
      return 'system'
    }
  })
  const [confirm, setConfirm] = useState<null | 'reset' | 'disconnect'>(null)
  const [disconnectId, setDisconnectId] = useState<string | null>(null)
  const plus = subs.find((s) => s.isTracsub)
  const { connectAccount, disconnectAccount } = useStore()

  return (
    <>
      <PageHeader title="Settings" subtitle="Your profile, connections and reminders" />
      <div className="grid max-w-4xl gap-4 lg:grid-cols-2">
        <Card className="flex items-center gap-4 lg:col-span-2">
          <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-soft text-heading font-bold text-on-teal-soft">
            {session.name
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)}
          </span>
          <div className="flex-1">
            <p className="m-0 font-bold">{session.name}</p>
            <p className="m-0 text-muted">{session.email}</p>
          </div>
        </Card>

        <Card aria-labelledby="acc-h">
          <CardHeader id="acc-h" title="Connected accounts" action={<ButtonLink to="/onboarding/connect" variant="ghost" size="sm" icon="plus">Add</ButtonLink>} />
          <p className="mt-0 text-caption text-muted">Read-only. Tracsub spots recurring charges and can't move money.</p>
          {session.accounts.length ? (
            <ul className="m-0 list-none p-0">
              {session.accounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                  <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-teal-soft text-on-teal-soft">
                    <Icon name={a.kind === 'email' ? 'mail' : a.kind === 'card' ? 'card' : 'bank'} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{a.name}</span>
                    {a.needsAttention ? <Badge tone="warning">Sign in again</Badge> : <span className="block text-caption text-muted">Synced 2 min ago</span>}
                  </span>
                  {a.needsAttention ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        connectAccount({ ...a, needsAttention: false })
                        toast({ text: `${a.name} reconnected` })
                      }}
                    >
                      Reconnect
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Disconnect ${a.name}`}
                      onClick={() => {
                        setDisconnectId(a.id)
                        setConfirm('disconnect')
                      }}
                    >
                      Disconnect
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-muted">No accounts connected.</p>
          )}
        </Card>

        <Card aria-labelledby="rem-h">
          <CardHeader id="rem-h" title="Notifications" />
          <Switch label="Reminders" description={`${settings.remindDaysBefore} days before payments, trial ends and expiry dates`} checked={session.remindersOn} onChange={setReminders} />
          <Switch label="Price alerts" description="Any increase of $1 or more" checked={settings.priceAlerts} onChange={(v) => updateSettings({ priceAlerts: v })} />
          <Switch label="Monthly check-in" description="Ask if I still use my plans" checked={settings.checkins} onChange={(v) => updateSettings({ checkins: v })} />
          <Switch label="Email me too" description={session.email} checked={settings.emailNotices} onChange={(v) => updateSettings({ emailNotices: v })} />
        </Card>

        <Card aria-labelledby="app-h">
          <CardHeader id="app-h" title="Appearance" />
          <Segmented
            label="Theme"
            value={theme}
            onChange={(t) => {
              setTheme(t)
              applyTheme(t)
            }}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </Card>

        <Card aria-labelledby="plan-h">
          <CardHeader id="plan-h" title="Your Tracsub plan" />
          {plus && plus.status !== 'cancelled' ? (
            <Link to={`/subscriptions/${plus.id}`} className="row-bleed flex items-center justify-between py-2 text-ink no-underline hover:bg-hover">
              <span>
                <span className="block font-bold">Tracsub Plus</span>
                <span className="num block text-caption text-muted">{usd(plus.price)} a month</span>
              </span>
              <Badge tone="mint">Active</Badge>
            </Link>
          ) : (
            <p className="m-0 text-muted">Tracsub Free. Tracking, reminders and one-tap cancel are always free.</p>
          )}
        </Card>

        <Card className="lg:col-span-2" aria-labelledby="demo-h">
          <CardHeader id="demo-h" title="Demo controls" />
          <p className="mt-0 text-caption text-muted">This is a portfolio demo with fake data, saved only in this browser.</p>
          <Switch
            label="Simulate a load error"
            description="Shows the error state on the next screen you open"
            checked={settings.simulateError}
            onChange={(v) => updateSettings({ simulateError: v })}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" icon="refresh" onClick={() => setConfirm('reset')}>
              Reset demo
            </Button>
            <ButtonLink variant="ghost" to="/components">
              Component library
            </ButtonLink>
            <Button
              variant="ghost"
              onClick={() => {
                signOut()
                nav('/welcome')
              }}
            >
              Sign out
            </Button>
          </div>
        </Card>
      </div>
      <p className="mt-6 text-caption text-muted">Tracsub 1.0 (demo)</p>

      <Dialog open={confirm === 'reset'} onClose={() => setConfirm(null)} title="Reset the demo?">
        <p className="m-0">This puts the sample data back and undoes every change you made.</p>
        <div className="flex flex-col gap-2">
          <Button
            block
            onClick={() => {
              resetDemo()
              setConfirm(null)
              toast({ text: 'Demo reset. Sample data is back.' })
              nav('/')
            }}
          >
            Reset demo
          </Button>
          <Button variant="secondary" block onClick={() => setConfirm(null)}>
            Keep my changes
          </Button>
        </div>
      </Dialog>

      <Dialog open={confirm === 'disconnect'} onClose={() => setConfirm(null)} title="Disconnect this account?">
        <p className="m-0">Tracsub stops reading new charges from it. Subscriptions already found stay on your list.</p>
        <div className="flex flex-col gap-2">
          <Button
            variant="danger"
            block
            onClick={() => {
              const acc = session.accounts.find((a) => a.id === disconnectId)
              if (acc) disconnectAccount(acc.id)
              setConfirm(null)
              toast({ text: `${acc?.name ?? 'Account'} disconnected` })
            }}
          >
            Disconnect
          </Button>
          <Button variant="secondary" block onClick={() => setConfirm(null)}>
            Keep connected
          </Button>
        </div>
      </Dialog>
    </>
  )

}
