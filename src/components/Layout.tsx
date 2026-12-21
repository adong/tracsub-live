import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useRouteFocus, useTitle } from '../lib/a11y'
import { attentionCount } from '../lib/derive'
import { useStore } from '../store'
import { Icon, type IconName } from './Icon'

/** The Timeline T: a T whose bar is a timeline, with a mint dot for the next payment. */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" className="flex-none">
      <rect width="32" height="32" rx="8" fill="var(--teal)" />
      <path d="M7 11.5h18M16 11.5v13" stroke="var(--logo-ink)" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24.5" cy="11.5" r="3.6" fill="var(--mint)" stroke="var(--teal)" strokeWidth="1.6" />
    </svg>
  )
}

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size === 'lg' ? 36 : 28} />
      <span className={`font-black tracking-tight text-ink ${size === 'lg' ? 'text-display' : 'text-title'}`}>Tracsub</span>
    </span>
  )
}

const side: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Dashboard', icon: 'home', end: true },
  { to: '/subscriptions', label: 'Subscriptions', icon: 'list' },
  { to: '/reminders', label: 'Reminders', icon: 'bell' },
  { to: '/activity', label: 'Activity', icon: 'activity' },
  { to: '/deals', label: 'Deals and offers', icon: 'tag' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

const tabs: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/subscriptions', label: 'Subscriptions', icon: 'list' },
  { to: '/activity', label: 'Activity', icon: 'activity' },
  { to: '/deals', label: 'Deals', icon: 'tag' },
]

/** The signed-in shell: left sidebar and top bar on desktop, bottom tab bar on phones. */
export function AppLayout() {
  const { subs, settings } = useStore()
  const count = attentionCount(subs, settings.remindDaysBefore)
  useRouteFocus()

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="sr-only-focusable fixed top-2 left-2 z-50 rounded-md bg-surface px-4 py-2 font-bold shadow-overlay">
        Skip to content
      </a>

      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:flex-none lg:flex-col lg:gap-6 lg:border-r lg:border-line lg:bg-surface lg:px-4 lg:py-6">
        <Link to="/" className="px-2 no-underline" aria-label="Tracsub home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {side.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 rounded-md px-3 font-bold no-underline ${isActive ? 'bg-teal-soft text-on-teal-soft' : 'text-ink hover:bg-hover'}`
              }
            >
              <Icon name={n.icon} />
              <span className="flex-1">{n.label}</span>
              {n.to === '/reminders' && count > 0 && (
                <>
                  <span aria-hidden className="num flex h-5 min-w-5 items-center justify-center rounded-full bg-critical px-1.5 text-caption font-bold text-surface">
                    {count}
                  </span>
                  <span className="sr-only">, {count} need attention</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <Link to="/subscriptions/add" className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary font-bold text-on-primary no-underline hover:brightness-95">
          <Icon name="plus" /> Add subscriptions
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-4 pb-28 outline-none lg:px-8 lg:pt-6 lg:pb-12">
          <Outlet />
        </main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-caption font-bold no-underline ${isActive ? 'text-primary-text' : 'text-muted'}`
            }
          >
            <Icon name={t.icon} />
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

/** Desktop top bar from the web mockups: search, bell and profile. */
function TopBar() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  return (
    <header className="mx-auto hidden w-full max-w-[1120px] items-center gap-4 px-8 pt-6 lg:flex">
      <form
        role="search"
        className="flex-1"
        onSubmit={(e) => {
          e.preventDefault()
          nav(`/subscriptions${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
          setQ('')
        }}
      >
        <label className="flex h-11 max-w-lg items-center gap-2 rounded-md border border-line-strong bg-surface px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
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
      </form>
      <Bell />
      <Avatar />
    </header>
  )
}

export function Avatar() {
  const { session } = useStore()
  const initials = session.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <Link
      to="/settings"
      aria-label={`Settings, signed in as ${session.name}`}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-label font-bold text-bg no-underline"
    >
      <span aria-hidden>{initials || 'ME'}</span>
    </Link>
  )
}

/** The bell with a count; links to Reminders. */
export function Bell() {
  const { subs, settings } = useStore()
  const count = attentionCount(subs, settings.remindDaysBefore)
  return (
    <Link
      to="/reminders"
      aria-label={count ? `Reminders, ${count} need attention` : 'Reminders'}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-hover"
    >
      <Icon name="bell" size={22} />
      {count > 0 && (
        <span aria-hidden className="num absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-critical px-1 text-caption font-bold text-surface">
          {count}
        </span>
      )}
    </Link>
  )
}

/** Screen title with an optional back link and actions. Also names the browser tab. */
export function PageHeader({ title, subtitle, back, actions, tabTitle }: { title: string; subtitle?: ReactNode; back?: string | true; actions?: ReactNode; tabTitle?: string }) {
  const nav = useNavigate()
  useTitle(tabTitle ?? title)
  return (
    <header className="mb-6 flex flex-col gap-2">
      {back && (
        <button
          type="button"
          onClick={() => (back === true ? nav(-1) : nav(back))}
          className="-ml-2 inline-flex h-11 w-fit items-center gap-1 rounded-md px-2 font-bold text-primary-text hover:bg-hover-teal"
        >
          <Icon name="back" /> Back
        </button>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0 text-title font-bold">{title}</h1>
          {subtitle && <p className="m-0 text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}

/** Full-screen centered layout for onboarding and flows outside the app shell. */
export function FlowLayout({ children, step, back, title, card }: { children: ReactNode; step?: string; back?: string | true; title: string; card?: boolean }) {
  const nav = useNavigate()
  useTitle(title)
  useRouteFocus()
  return (
    <div className={`flex min-h-dvh flex-col bg-bg ${card ? 'items-center justify-center px-4 py-6 sm:py-10' : ''}`}>
      <div
        className={
          card
            ? 'card flex w-full max-w-md flex-col rounded-lg bg-surface p-5 shadow-card sm:p-8'
            : 'mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-4 sm:py-10'
        }
      >
        <header className={`flex items-center justify-between ${card ? (back || step ? 'mb-4 h-11' : 'sr-only') : 'mb-4 h-11'}`}>
          {back ? (
            <button
              type="button"
              onClick={() => (back === true ? nav(-1) : nav(back))}
              className="-ml-2 inline-flex h-11 items-center gap-1 rounded-md px-2 font-bold text-primary-text hover:bg-hover-teal"
            >
              <Icon name="back" /> Back
            </button>
          ) : (
            <span />
          )}
          {step && <span className="text-label font-bold text-muted">{step}</span>}
        </header>
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
      </div>
    </div>
  )
}
