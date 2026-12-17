import { slugFromUrl } from '../../shared/slug'
import type { Work } from '../../shared/types'

/** Works carry `"2024"` or `"2018-2021"`; the archive is ordered by the end year. */
export function endYear(year: string): number {
  return parseInt(year.split('-').pop()!) || 0
}

export interface YearIndex {
  /** End years that have works, in the order the works are listed */
  years: number[]
  /** Position in `works` of the first work of each year */
  firstIndex: Map<number, number>
  /** The first work of each year, by its `url`, for marking the jump targets */
  anchorByUrl: Map<string, number>
  /** Each year's works, in the order they are listed */
  worksByYear: Map<number, Work[]>
  /** Position in `works` of each work, by its slug (`#guard-i`) */
  bySlug: Map<string, number>
}

/** `works` must already be sorted newest first. */
export function buildYearIndex(works: Work[]): YearIndex {
  const years: number[] = []
  const firstIndex = new Map<number, number>()
  const anchorByUrl = new Map<string, number>()
  const worksByYear = new Map<number, Work[]>()
  const bySlug = new Map<string, number>()
  works.forEach((work, i) => {
    const slug = slugFromUrl(work.url)
    if (!bySlug.has(slug)) bySlug.set(slug, i)
    const year = endYear(work.year)
    if (year === 0) return
    const ofYear = worksByYear.get(year)
    if (ofYear) {
      ofYear.push(work)
      return
    }
    worksByYear.set(year, [work])
    years.push(year)
    firstIndex.set(year, i)
    anchorByUrl.set(work.url, year)
  })
  return { years, firstIndex, anchorByUrl, worksByYear, bySlug }
}

/**
 * The year a `#2019` link lands on: that year if it has works, otherwise the
 * nearest earlier year that does, otherwise the oldest one.
 */
export function resolveYear(index: YearIndex, year: number): number | null {
  if (index.years.length === 0) return null
  return index.years.find((y) => y <= year) ?? index.years[index.years.length - 1]
}

/** DOM id of the first work of a year. It equals the fragment, so `#2019` is a real anchor. */
export function yearAnchorId(year: number): string {
  return String(year)
}
