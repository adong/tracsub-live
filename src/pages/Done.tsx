import { useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { ButtonLink, Card, DetailRow, Mono } from '../components/ui'
import { cycleShort, cycleWord, shortDate, usd } from '../lib/format'
import { useStore, useSub } from '../store'
import { useTitle } from '../lib/a11y'
import NotFound from './NotFound'

/** Success state after a change. Stands in for the verification email. */
export default function Done() {
  const { id, action } = useParams()
  const sub = useSub(id)
  const { session, undoCancel } = useStore()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  useTitle(action === 'cancel' ? 'Cancelled' : 'Plan changed')

  if (!sub) return <NotFound what="subscription" />

  const cancel = action === 'cancel'
  const title = cancel ? (sub.isTrial ? 'Trial cancelled' : sub.isTracsub ? 'Plus cancelled' : `${sub.name} cancelled`) : 'Plan changed'
  const when = sub.trialEndDate ?? sub.nextPaymentDate

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-mint text-on-mint">
          <Icon name="check" size={32} />
        </span>
        <h1 ref={heading} tabIndex={-1} className="m-0 text-title font-bold outline-none">
          {title}
        </h1>
        <p className="m-0 text-muted">
          {cancel
            ? `You won't be charged${sub.isTrial ? '' : ' again'}. Confirmation sent to ${session.email || 'your email'}.`
            : `You'll pay ${usd(sub.price)} a ${cycleWord[sub.billingCycle]} from ${when ? shortDate(when) : 'your next payment'}. Confirmation sent to ${session.email || 'your email'}.`}
        </p>
      </div>

      <Card>
        <div className="mb-2 flex items-center gap-3">
          <Mono name={sub.name} />
          <div>
            <p className="m-0 font-bold">{sub.name}</p>
            <p className="m-0 text-caption text-muted">
              {sub.plan} plan · {sub.kind}
            </p>
          </div>
        </div>
        <dl className="m-0">
          <DetailRow label="Price">{`${usd(sub.price)} ${cycleShort[sub.billingCycle]}`}</DetailRow>
          {cancel ? (
            <>
              <DetailRow label="Access until">{sub.expirationDate ? shortDate(sub.expirationDate) : 'Today'}</DetailRow>
              <DetailRow label="Next payment">None</DetailRow>
              <DetailRow label="Autopay">Off</DetailRow>
            </>
          ) : (
            <DetailRow label="Starts">{when ? shortDate(when) : 'Next payment'}</DetailRow>
          )}
        </dl>
      </Card>

      <div className="flex flex-col gap-2">
        <ButtonLink to="/subscriptions" block>
          Back to subscriptions
        </ButtonLink>
        <ButtonLink to={`/subscriptions/${sub.id}`} variant="secondary" block>
          See {sub.name}
        </ButtonLink>
        {cancel && sub.status === 'cancelled' && (
          <button type="button" onClick={() => undoCancel(sub.id)} className="h-11 rounded-md font-bold text-primary-text hover:bg-hover-teal">
            Changed your mind? Undo
          </button>
        )}
      </div>
    </div>
  )
}
