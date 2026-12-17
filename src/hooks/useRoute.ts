import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { parseHash, writeRoute } from '../lib/route'
import type { Route } from '../lib/route'

interface RouteState {
  route: Route
  /** Goes up on every navigation, so going to the same year twice still jumps */
  seq: number
}

/**
 * The current view, kept in the URL fragment. Switching tabs adds a history
 * entry; moving between years replaces the current one, so Back leaves the
 * `.md` view in one step however many years were visited.
 */
export function useRoute() {
  const [state, setState] = useState<RouteState>(() => ({
    route: parseHash(window.location.hash),
    seq: 0,
  }))
  const routeRef = useRef(state.route)
  const hashRef = useRef(window.location.hash)
  // A jump to an early year renders well over a hundred works. As a
  // transition that render yields to the browser, and `pending` is true
  // until it is on screen.
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    // Every route change sets the scroll position itself (top, or a year).
    // The browser's own restoring runs against the previous view's height.
    try {
      window.history.scrollRestoration = 'manual'
    } catch {
      // not supported: nothing to turn off
    }
    // Back, Forward, or a fragment typed into the address bar. Both events
    // fire for most of these; the hash check lets the second one through as a no-op.
    const sync = () => {
      if (window.location.hash === hashRef.current) return
      hashRef.current = window.location.hash
      const route = parseHash(window.location.hash)
      routeRef.current = route
      setState((s) => ({ route, seq: s.seq + 1 }))
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  const navigate = useCallback((route: Route) => {
    const sameTab = route.tab === routeRef.current.tab
    writeRoute(route, !sameTab)
    hashRef.current = window.location.hash
    routeRef.current = route
    const update = () => setState((s) => ({ route, seq: s.seq + 1 }))
    // Only jumps within the view: a tab switch should show its loading state at once.
    if (sameTab && (route.year !== null || route.work)) startTransition(update)
    else update()
  }, [])

  /**
   * Record the year being read in the URL without navigating anywhere. After
   * a jump to a work its fragment stays until the reader leaves its year. A
   * work's route that came from the URL has no year yet: the first year
   * reported after its jump is the work's own.
   */
  const noteYear = useCallback((year: number | null) => {
    const current = routeRef.current
    if (current.tab !== '.md') return
    if (current.work) {
      if (current.year === null) {
        routeRef.current = { ...current, year }
        return
      }
      if (current.year === year) return
    }
    routeRef.current = { tab: '.md', year }
    writeRoute(routeRef.current, false)
    hashRef.current = window.location.hash
  }, [])

  return { route: state.route, seq: state.seq, pending, navigate, noteYear }
}
