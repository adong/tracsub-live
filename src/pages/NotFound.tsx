import { ButtonLink, Card, EmptyState } from '../components/ui'
import { useTitle } from '../lib/a11y'

export default function NotFound({ what = 'page' }: { what?: string }) {
  useTitle('Not found')
  return (
    <Card className="mt-6">
      <EmptyState
        icon="search"
        title={`We can't find that ${what}`}
        headingLevel={1}
        body={what === 'subscription' ? 'It may have been removed from Tracsub.' : 'The link may be old or mistyped.'}
        action={<ButtonLink to={what === 'subscription' ? '/subscriptions' : '/'}>{what === 'subscription' ? 'Back to subscriptions' : 'Go to dashboard'}</ButtonLink>}
      />
    </Card>
  )
}
