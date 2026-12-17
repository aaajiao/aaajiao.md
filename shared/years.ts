/**
 * The year a work was finished. Works carry `"2024"` or `"2018-2021"`; the
 * archive is ordered and grouped by the end year, and `/api/works?year=`
 * filters by it, so a year's chapter on the site and its query return the
 * same works.
 */
export function endYear(year: string): number {
  return parseInt(year.split('-').pop()!) || 0
}
