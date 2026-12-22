/**
 * The year a work was finished. Works carry `"2024"` or `"2018-2021"`; the
 * archive is ordered and grouped by the end year, and `/api/works?year=`
 * filters by it, so a year's chapter on the site and its query return the
 * same works.
 */
export function endYear(year: string): number {
  return parseInt(year.split('-').pop()!) || 0
}

/** The order of the archive: by the year a work was finished, newest first. */
export function newestFirst<T extends { year: string }>(works: T[]): T[] {
  return [...works].sort((a, b) => endYear(b.year) - endYear(a.year))
}
