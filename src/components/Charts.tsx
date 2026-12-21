import type { Category } from '../data/types'
import { categoryColor, categoryLabel } from '../lib/derive'
import { usd } from '../lib/format'

/** Monthly spend bars. The current month is teal; earlier months are mint. Values also in a hidden table. */
export function SpendBars({ data, caption }: { data: { label: string; value: number }[]; caption: string }) {
  const dense = data.length > 8
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <figure className="m-0">
      <div aria-hidden className="flex h-40 items-end gap-2 sm:gap-3">
        {data.map((d, i) => {
          const current = i === data.length - 1
          return (
            <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className={`num text-caption ${current ? 'font-bold text-ink' : 'text-muted'} ${dense && !current ? 'invisible' : ''}`}>{usd(d.value).replace(/\.\d\d$/, '')}</span>
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  className="w-full max-w-12 rounded-t-sm"
                  style={{ height: `${Math.max(6, (d.value / max) * 100)}%`, background: current ? 'var(--teal)' : 'var(--mint)', opacity: current ? 1 : 0.7 }}
                />
              </div>
              <span className={`text-caption ${current ? 'font-bold text-ink' : 'text-muted'}`}>{d.label}</span>
            </div>
          )
        })}
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{usd(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

/** Spend by category: one stacked bar plus a labelled list (color is never the only cue). */
export function CategoryBreakdown({ data }: { data: { category: Category; amount: number }[] }) {
  const total = data.reduce((s, d) => s + d.amount, 0) || 1
  return (
    <div className="flex flex-col gap-4">
      <div aria-hidden className="flex h-3 overflow-hidden rounded-full bg-sunken">
        {data.map((d) => (
          <div key={d.category} style={{ width: `${(d.amount / total) * 100}%`, background: categoryColor[d.category] }} />
        ))}
      </div>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {data.map((d) => (
          <li key={d.category} className="flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: categoryColor[d.category] }} />
            <span className="min-w-0 flex-1 truncate">{categoryLabel[d.category]}</span>
            <span className="num text-caption text-muted">{Math.round((d.amount / total) * 100)}%</span>
            <span className="num text-right font-bold">{usd(d.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
