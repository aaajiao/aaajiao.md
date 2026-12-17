import { yearAnchorId } from '../lib/years'

interface YearHeadingProps {
  year: number
  count: number
  /** The newest year, right under the year chart, needs less room above it */
  first: boolean
}

/**
 * Where a year starts in the archive: the year, a rule, and how many works it
 * has, linked to the same year in the API. It is the `#2019` jump target, and
 * what `useCurrentYear` reads.
 */
export function YearHeading({ year, count, first }: YearHeadingProps) {
  return (
    <div
      id={yearAnchorId(year)}
      data-year-anchor={year}
      className={`year-heading flex items-baseline gap-4 font-display ${first ? 'mt-10' : 'mt-20'}`}
    >
      <h2>{year}</h2>
      <span className="h-px flex-1 -translate-y-[0.45rem] bg-border" aria-hidden="true" />
      {/* The same year as a query: /api/works?year= returns exactly these works */}
      <a
        href={`/api/works?year=${year}`}
        target="_blank"
        rel="noopener noreferrer"
        title={`/api/works?year=${year}`}
        className="text-[0.75rem] tracking-[0.02em]"
      >
        {count} {count === 1 ? 'work' : 'works'}
      </a>
    </div>
  )
}
