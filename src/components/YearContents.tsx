import { isPlainClick } from './ViewTabs'
import { routeHref } from '../lib/route'
import type { Route } from '../lib/route'
import type { YearIndex } from '../lib/years'

interface YearContentsProps {
  yearIndex: YearIndex
  /** True while a jump's works are being rendered */
  jumping: boolean
  onNavigate: (route: Route) => void
}

/**
 * The year index, set as a table of contents: every year that has works, in
 * rows of ten (five on a phone), each with its number of works raised beside
 * it like a footnote mark. A year is a link to its heading (`#2019`).
 */
export function YearContents({ yearIndex, jumping, onNavigate }: YearContentsProps) {
  return (
    <nav
      className={`grid grid-cols-5 gap-x-2 gap-y-1 transition-opacity duration-200 sm:grid-cols-10 sm:gap-x-4 ${jumping ? 'opacity-50' : ''}`}
      aria-label="Years"
      aria-busy={jumping}
    >
      {yearIndex.years.map((year) => {
        const count = yearIndex.worksByYear.get(year)?.length ?? 0
        return (
          <a
            key={year}
            href={routeHref({ tab: '.md', year })}
            aria-label={`${year}, ${count} ${count === 1 ? 'work' : 'works'}`}
            className="group justify-self-start whitespace-nowrap rounded-sm py-1 font-display text-[0.8rem] leading-none tracking-[0.02em] text-muted no-underline transition-colors duration-200 hover:text-foreground"
            onClick={(e) => {
              if (!isPlainClick(e)) return
              e.preventDefault()
              onNavigate({ tab: '.md', year })
            }}
          >
            <span className="underline decoration-transparent underline-offset-[0.3em] transition-[text-decoration-color] duration-200 group-hover:decoration-current">
              {year}
            </span>
            <sup className="ml-[0.2em] text-[0.6rem] text-subtle">{count}</sup>
          </a>
        )
      })}
    </nav>
  )
}
