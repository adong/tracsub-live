import { useCallback, useEffect, useState } from 'react'
import { useStore } from '../store'

let warmed = false

/**
 * Stands in for a network load so every screen has real loading and error states.
 * The first screen after opening the demo shows a short skeleton; Settings can
 * turn on "Simulate a load error" to show the error state.
 */
export function useLoad() {
  const { settings } = useStore()
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(warmed && !settings.simulateError ? 'ready' : 'loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (phase !== 'loading') return
    const t = setTimeout(() => {
      warmed = true
      setPhase(settings.simulateError && attempt === 0 ? 'error' : 'ready')
    }, 450)
    return () => clearTimeout(t)
  }, [phase, attempt, settings.simulateError])

  const retry = useCallback(() => {
    setAttempt((a) => a + 1)
    setPhase('loading')
  }, [])

  return { phase, retry }
}
