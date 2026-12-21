import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

let loaded = false

/** Name each screen in the browser tab (WCAG 2.4.2): "Streamly · Tracsub". */
export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Tracsub` : 'Tracsub'
  }, [title])
}

/**
 * After moving to a new screen, scroll to the top and put keyboard focus on the
 * screen's heading, so screen reader users hear where they are (WCAG 2.4.3).
 * Skipped on first load, where the browser already starts at the top.
 */
export function useRouteFocus() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (!loaded) {
      loaded = true
      return
    }
    window.scrollTo(0, 0)
    let tries = 0
    const focus = () => {
      const h = document.querySelector<HTMLElement>('#main h1')
      if (h) {
        if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1')
        h.style.outline = 'none'
        h.focus({ preventScroll: true })
      } else if (tries++ < 10) setTimeout(focus, 50)
    }
    requestAnimationFrame(focus)
  }, [pathname])
}
