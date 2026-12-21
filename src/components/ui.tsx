import { forwardRef, useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { Icon, type IconName } from './Icon'

/* ---------- Button ---------- */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
const variantClass: Record<Variant, string> = {
  primary: 'border-transparent bg-primary text-on-primary hover:brightness-95',
  secondary: 'border-line-strong bg-surface text-ink hover:bg-hover',
  ghost: 'border-transparent bg-transparent text-primary-text hover:bg-hover-teal hover:text-on-teal-soft',
  danger: 'border-transparent bg-critical-soft text-critical hover:brightness-95',
}

function buttonClass(variant: Variant, size: 'md' | 'sm', block?: boolean) {
  return [
    'inline-flex items-center justify-center gap-2 rounded-md border text-center font-bold transition-[background-color,border-color,filter] duration-150 ease-out disabled:opacity-40 no-underline',
    size === 'md' ? 'h-11 px-6 text-body' : 'h-9 px-4 text-label',
    block ? 'w-full' : '',
    variantClass[variant],
  ].join(' ')
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'md' | 'sm'
  block?: boolean
  icon?: IconName
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', block, icon, className = '', children, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={`${buttonClass(variant, size, block)} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
})

export function ButtonLink({ variant = 'primary', size = 'md', block, icon, className = '', children, ...rest }: LinkProps & { variant?: Variant; size?: 'md' | 'sm'; block?: boolean; icon?: IconName }) {
  return (
    <Link className={`${buttonClass(variant, size, block)} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </Link>
  )
}

/* ---------- Badge ---------- */

export type Tone = 'neutral' | 'mint' | 'info' | 'warning' | 'critical'
const toneClass: Record<Tone, string> = {
  neutral: 'bg-sunken text-muted',
  mint: 'bg-teal-soft text-on-teal-soft',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  critical: 'bg-critical-soft text-critical',
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-caption font-bold ${toneClass[tone]}`}>{children}</span>
}

/* ---------- Card ---------- */

export function Card({ children, className = '', as: As = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' } & Record<string, unknown>) {
  return (
    <As
      className={`card rounded-lg shadow-card ${/(^|\s)bg-/.test(className) ? '' : 'bg-surface'} ${/(^|\s)p-\d/.test(className) ? '' : 'p-4 lg:p-6'} ${className}`}
      {...rest}
    >
      {children}
    </As>
  )
}

export function CardHeader({ title, action, id }: { title: string; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-4">
      <h2 id={id} className="text-heading font-bold">
        {title}
      </h2>
      {action}
    </div>
  )
}

/* ---------- TextField ---------- */

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
  prefix?: string
}

export const TextField = forwardRef<HTMLInputElement, FieldProps>(function TextField({ label, hint, error, prefix, className = '', id, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  const describedBy = error ? `${fid}-error` : hint ? `${fid}-hint` : undefined
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={fid} className="text-label font-bold">
        {label}
      </label>
      <div
        className={`flex h-11 items-center gap-2 rounded-md border bg-surface px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus ${error ? 'border-critical' : 'border-line-strong'}`}
      >
        {prefix && <span className="font-bold text-muted">{prefix}</span>}
        <input
          ref={ref}
          id={fid}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="num min-w-0 flex-1 border-0 bg-transparent text-body text-ink outline-none placeholder:text-muted"
          {...rest}
        />
      </div>
      {error ? (
        <p id={`${fid}-error`} className="m-0 text-caption font-bold text-critical">
          {error}
        </p>
      ) : hint ? (
        <p id={`${fid}-hint`} className="m-0 text-caption text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
})

/* ---------- Switch ---------- */

export function Switch({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex flex-col gap-0.5">
        <span id={`${id}-l`} className="font-bold">
          {label}
        </span>
        {description && (
          <span id={`${id}-d`} className="text-caption text-muted">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description ? `${id}-d` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 flex-none rounded-full border p-0 transition-colors duration-150 disabled:opacity-40 ${checked ? 'border-primary bg-primary' : 'border-line-strong bg-sunken'}`}
      >
        <span className={`absolute top-[3px] left-[3px] h-5 w-5 rounded-full transition-transform duration-150 ${checked ? 'translate-x-5 bg-on-primary' : 'bg-line-strong'}`} />
      </button>
    </div>
  )
}

/* ---------- StatCard ---------- */

export function StatCard({ label, value, hint, emphasis, large, to }: { label: string; value: string; hint?: ReactNode; emphasis?: boolean; large?: boolean; to?: string }) {
  const body = (
    <>
      <span className={`text-label font-bold ${emphasis ? 'text-on-mint' : 'text-muted'}`}>{label}</span>
      <span className={`num font-bold ${large ? 'text-[32px] leading-10 tracking-tight xl:text-display' : 'text-title'} ${emphasis ? 'text-on-mint' : 'text-ink'}`}>{value}</span>
      {hint && <span className={`text-caption ${emphasis ? 'text-on-mint' : 'text-muted'}`}>{hint}</span>}
    </>
  )
  const cls = `flex min-w-0 flex-col gap-1 rounded-lg px-6 py-4 shadow-card ${emphasis ? 'bg-mint' : 'bg-surface'}`
  return to ? (
    <Link to={to} className={`${cls} card-link no-underline`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/* ---------- Monogram ---------- */

export function Mono({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className="inline-flex flex-none items-center justify-center rounded-sm bg-teal-soft font-bold text-on-teal-soft"
    >
      {name[0]}
    </span>
  )
}

/* ---------- Rows ---------- */

export function RowLink({ to, children, label }: { to: string; children: ReactNode; label?: string }) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link to={to} aria-label={label} className="row-bleed flex items-center gap-3 py-3 text-ink no-underline hover:bg-hover">
        {children}
      </Link>
    </li>
  )
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-3 last:border-b-0">
      <dt className="text-muted">{label}</dt>
      <dd className="num m-0 text-right font-bold">{children}</dd>
    </div>
  )
}

/* ---------- Dialog ---------- */

/** A modal built on <dialog>: focus moves in, Esc closes, focus returns on close. */
export function Dialog({ open, onClose, title, children, labelledBy }: { open: boolean; onClose: () => void; title: string; children: ReactNode; labelledBy?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy ?? id}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className="animate-sheet m-0 mt-auto w-full max-w-none rounded-t-lg border-0 bg-surface p-0 text-ink shadow-overlay sm:m-auto sm:max-w-md sm:rounded-lg"
    >
      {open && (
        <div className="flex flex-col gap-4 p-6">
          <h2 id={labelledBy ?? id} className="m-0 text-title font-bold">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  )
}

/* ---------- States ---------- */

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
          <div className="animate-skeleton h-10 w-10 rounded-sm bg-sunken" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="animate-skeleton h-3.5 w-1/3 rounded bg-sunken" />
            <div className="animate-skeleton h-3 w-1/2 rounded bg-sunken" />
          </div>
          <div className="animate-skeleton h-3.5 w-14 rounded bg-sunken" />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ icon = 'list', title, body, action, headingLevel = 2 }: { icon?: IconName; title: string; body: string; action?: ReactNode; headingLevel?: 1 | 2 }) {
  const H = headingLevel === 1 ? 'h1' : 'h2'
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-soft text-on-teal-soft">
        <Icon name={icon} size={26} />
      </span>
      <H className="m-0 text-heading font-bold">{title}</H>
      <p className="m-0 max-w-sm text-muted">{body}</p>
      {action}
    </div>
  )
}

export function ErrorState({ title = "We couldn't load your subscriptions", body = 'Check your connection, then try again. Your data is safe.', onRetry }: { title?: string; body?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-critical-soft text-critical">
        <Icon name="alert" size={26} />
      </span>
      <h2 className="m-0 text-heading font-bold">{title}</h2>
      <p className="m-0 max-w-sm text-muted">{body}</p>
      <Button variant="secondary" icon="refresh" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

/* ---------- Segmented toggle ---------- */

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md bg-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
            const i = options.findIndex((x) => x.value === value)
            const n = options[(i + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length]
            onChange(n.value)
            ;(e.currentTarget.parentElement?.querySelector(`[data-v="${n.value}"]`) as HTMLElement | null)?.focus()
          }}
          tabIndex={value === o.value ? 0 : -1}
          data-v={o.value}
          className={`h-9 rounded-md px-4 text-label font-bold ${value === o.value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------- Chip (filter) ---------- */

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex h-9 flex-none items-center gap-1.5 rounded-full border px-4 text-label font-bold ${selected ? 'border-transparent bg-teal-soft text-on-teal-soft' : 'border-line bg-surface text-ink hover:bg-hover'}`}
    >
      {children}
    </button>
  )
}
