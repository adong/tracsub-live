import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { FlowLayout, Logo } from '../components/Layout'
import { Button, ButtonLink, TextField } from '../components/ui'
import { useStore } from '../store'

export function DemoNote() {
  return (
    <p className="m-0 flex items-start gap-2 rounded-md bg-info-soft p-3 text-label text-ink">
      <Icon name="info" size={18} className="mt-px text-info" />
      <span>Portfolio demo. Any email and password work, and nothing you type leaves this browser.</span>
    </p>
  )
}

function DemoSkip() {
  const { continueAsDemo } = useStore()
  const nav = useNavigate()
  return (
    <Button
      variant="ghost"
      block
      onClick={() => {
        continueAsDemo()
        nav('/')
      }}
    >
      Continue as demo user
    </Button>
  )
}

export function Welcome() {
  const { session } = useStore()
  if (session.signedIn && session.onboarded) return <Navigate to="/" replace />
  return (
    <FlowLayout title="Welcome">
      <div className="flex flex-1 flex-col justify-center gap-8 py-6">
        <Logo size="lg" />
        <div>
          <h1 className="m-0 text-display font-black tracking-tight">Every subscription, one calm view</h1>
        </div>
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {[
            ['list', 'See everything you pay for in one place'],
            ['bell', 'Get a heads-up before trials and renewals charge'],
            ['tag', 'Cancel, switch or find a better deal in a few taps'],
          ].map(([icon, text]) => (
            <li key={text} className="flex items-center gap-3">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-sm bg-teal-soft text-on-teal-soft">
                <Icon name={icon as 'list'} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <ButtonLink to="/signup" block>
          Get started
        </ButtonLink>
        <ButtonLink to="/signin" variant="secondary" block>
          I already have an account
        </ButtonLink>
        <DemoSkip />
      </div>
    </FlowLayout>
  )
}

export function SignIn() {
  const { signIn } = useStore()
  const nav = useNavigate()
  const [email, setEmail] = useState('david@example.com')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!email.includes('@')) return setError('Enter your email, like david@example.com.')
    signIn('David R.', email)
    nav('/')
  }
  return (
    <FlowLayout title="Sign in" back="/welcome">
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-5">
        <h1 className="m-0 text-title font-bold">Sign in to Tracsub</h1>
        <DemoNote />
        <TextField label="Email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <TextField label="Password" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} hint="Any password works in the demo." />
        <div className="mt-auto flex flex-col gap-2">
          <Button type="submit" block>
            Sign in
          </Button>
          <DemoSkip />
          <p className="m-0 text-center text-label text-muted">
            New to Tracsub?{' '}
            <Link to="/signup" className="font-bold text-primary-text">
              Create an account
            </Link>
          </p>
        </div>
      </form>
    </FlowLayout>
  )
}

export function SignUp() {
  const { startOnboarding } = useStore()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  function submit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!name.trim()) errs.name = 'Enter your first name.'
    if (!email.includes('@')) errs.email = 'Enter your email, like maya@example.com.'
    if (password.length < 8) errs.password = 'Use at least 8 characters.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    startOnboarding(name.trim(), email.trim())
    nav('/onboarding/reminders')
  }
  return (
    <FlowLayout title="Create your account" back="/welcome" step="Step 1 of 3">
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-5">
        <h1 className="m-0 text-title font-bold">Create your account</h1>
        <DemoNote />
        <TextField label="First name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <TextField label="Email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <TextField label="Password" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 8 characters." />
        <div className="mt-auto flex flex-col gap-2">
          <Button type="submit" block>
            Create account
          </Button>
          <DemoSkip />
        </div>
      </form>
    </FlowLayout>
  )
}
