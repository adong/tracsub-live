import { spendTrendShape } from '../data/sample'
import { today } from './format'

/** Monthly spend for the last `months` months, ending with this month. Earlier months are shaped from today's total. */
export function monthTrend(current: number, months = 6) {
  const t = today()
  const out: { label: string; value: number }[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(t.getFullYear(), t.getMonth() - i, 1)
    const label = d.toLocaleDateString('en-US', { month: 'short' })
    const value = i === 0 ? current : current * spendTrendShape[spendTrendShape.length - i]
    out.push({ label, value: Math.round(value * 100) / 100 })
  }
  return out
}

export const sixMonthTrend = (current: number) => monthTrend(current, 6)
