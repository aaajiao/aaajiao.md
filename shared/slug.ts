/**
 * A work's slug: the last segment of its eventstructure.com URL, lowercased
 * (`https://eventstructure.com/Guard-I` → `guard-i`). `/api/works/guard-i`
 * and the site's `#guard-i` fragment both name the work by it.
 */
export function slugFromUrl(url: string): string {
  const parts = url.replace(/\/$/, '').split('/')
  return parts[parts.length - 1].toLowerCase()
}
