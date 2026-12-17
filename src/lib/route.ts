export type TabId = '.md' | 'curl' | 'bin' | 'skill'

export const TABS: TabId[] = ['.md', 'curl', 'bin', 'skill']

/**
 * What the URL fragment names: a view, or a year or a work inside the `.md`
 * view. The site stays on one URL; `#curl`, `#bin`, `#skill`, `#2019` and
 * `#guard-i` only say which part of it to show. No fragment is the `.md` view
 * from the top.
 */
export interface Route {
  tab: TabId
  year: number | null
  /**
   * A work's slug, the same one `/api/works/guard-i` takes. A route to a work
   * may also carry its year; the fragment shows only the work.
   */
  work?: string | null
}

// Slugs are the last segment of a work's URL: letters, digits, `-`, `.`, `_`, `~`
const SLUG = /^[a-z0-9][a-z0-9._~-]*$/

export function parseHash(hash: string): Route {
  let value = hash.replace(/^#/, '')
  try {
    value = decodeURIComponent(value)
  } catch {
    // a malformed escape: fall through and treat it as no fragment
  }
  value = value.toLowerCase()
  if (value === 'curl' || value === 'bin' || value === 'skill') return { tab: value, year: null }
  if (/^\d{4}$/.test(value)) return { tab: '.md', year: Number(value) }
  if (SLUG.test(value)) return { tab: '.md', year: null, work: value }
  return { tab: '.md', year: null }
}

/** The fragment for a route, or an empty string for the `.md` view from the top. */
export function routeHash(route: Route): string {
  if (route.tab !== '.md') return `#${route.tab}`
  if (route.work) return `#${route.work}`
  return route.year === null ? '' : `#${route.year}`
}

/** A link target for a route; `/` rather than `#`, which would leave a stray `#` in the URL. */
export function routeHref(route: Route): string {
  return routeHash(route) || '/'
}

/**
 * Set the URL to a route without firing `popstate` or `hashchange`. `push`
 * adds a history entry, so Back returns to the previous view.
 */
export function writeRoute(route: Route, push: boolean): void {
  const url = window.location.pathname + window.location.search + routeHash(route)
  if (url === window.location.pathname + window.location.search + window.location.hash) return
  try {
    if (push) window.history.pushState(null, '', url)
    else window.history.replaceState(null, '', url)
  } catch {
    // Safari limits history calls to 100 per 30 seconds; the view still changes
  }
}
