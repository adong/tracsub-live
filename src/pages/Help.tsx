import { useParams } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { PageHeader } from '../components/Layout'
import { Card, CardHeader } from '../components/ui'
import { shortDate, usd } from '../lib/format'
import { useSub } from '../store'
import NotFound from './NotFound'

export default function Help() {
  const { id } = useParams()
  const sub = useSub(id)
  if (!sub) return <NotFound what="subscription" />
  const company = sub.isTracsub ? 'Tracsub' : sub.name
  const h = sub.helpLinks
  const ways: { icon: IconName; label: string; value: string; note?: string; href: string }[] = [
    { icon: 'globe', label: 'Help center', value: h.helpCenter, href: `https://${h.helpCenter}` },
    { icon: 'chat', label: 'Billing chat', value: h.chat, href: `https://${h.helpCenter}#chat` },
    { icon: 'phone', label: 'Call', value: h.phone, note: h.hours, href: `tel:${h.phone.replace(/-/g, '')}` },
    { icon: 'mail', label: 'Email billing', value: h.email, href: `mailto:${h.email}` },
  ]
  const faqs = [
    sub.isTrial
      ? { q: 'Will I be charged when my trial ends?', a: `Yes. On ${shortDate(sub.trialEndDate!)} your card is charged ${usd(sub.price)} unless you cancel before then.` }
      : { q: 'When is my next charge?', a: sub.nextPaymentDate ? `${shortDate(sub.nextPaymentDate)}, for ${usd(sub.price)}.` : 'There are no more charges on this plan.' },
    { q: 'How do I get a refund?', a: `${company} decides refunds. Start a billing chat and have the charge date and amount ready. Tracsub shows both in Payment history.` },
    { q: 'How do I change my payment card?', a: `Change it in your ${company} account settings. Tracsub only shows the last 4 digits and can't change your card.` },
  ]
  return (
    <>
      <PageHeader title={`Help with ${company}`} back subtitle={`${company} handles its own billing and refunds. Here's how to reach them.`} />
      <div className="grid max-w-3xl gap-4">
        <Card>
          <ul className="m-0 list-none p-0">
            {ways.map((w) => (
              <li key={w.label} className="border-b border-line last:border-b-0">
                <a href={w.href} target={w.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="row-bleed flex items-center gap-3 py-3 text-ink no-underline hover:bg-hover">
                  <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-teal-soft text-on-teal-soft">
                    <Icon name={w.icon} />
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold">{w.label}</span>
                    <span className="block text-caption text-muted">
                      {w.value}
                      {w.note ? ` · ${w.note}` : ''}
                    </span>
                  </span>
                  <Icon name={w.href.startsWith('http') ? 'external' : 'chevron'} className="text-muted" />
                  {w.href.startsWith('http') && <span className="sr-only">(opens in a new tab)</span>}
                </a>
              </li>
            ))}
          </ul>
        </Card>
        <Card aria-labelledby="faq-h">
          <CardHeader id="faq-h" title="Common billing questions" />
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-line py-3 last:border-b-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md font-bold">
                {f.q}
                <Icon name="chevron" className="text-muted transition-transform group-open:rotate-90" />
              </summary>
              <p className="mt-2 mb-0 text-muted">{f.a}</p>
            </details>
          ))}
        </Card>
        <p className="m-0 text-caption text-muted">Contact details come from {company}. Tracsub can't see or change your {company} account.</p>
      </div>
    </>
  )
}
