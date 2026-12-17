import { isPlainClick } from './ViewTabs'
import { routeHref } from '../lib/route'
import type { Route } from '../lib/route'
import type { YearIndex } from '../lib/years'

interface YearChartProps {
  yearIndex: YearIndex
  /** True while a jump's works are being rendered */
  jumping: boolean
  onNavigate: (route: Route) => void
}

/**
 * The year index, drawn from the data: above each year one square per work,
 * the way the bin view draws one pixel per bit. Each year is a link to its
 * heading in the archive (`#2019`). On a phone the twenty years only fit
 * side by side with their labels turned upright.
 */
export function YearChart({ yearIndex, jumping, onNavigate }: YearChartProps) {
  return (
    <nav
      className={`flex w-full items-stretch transition-opacity duration-200 ${jumping ? 'opacity-50' : ''}`}
      aria-label="Years"
      aria-busy={jumping}
    >
      {yearIndex.years.map((year) => {
        const count = yearIndex.counts.get(year) ?? 0
        return (
          <a
            key={year}
            href={routeHref({ tab: '.md', year })}
            aria-label={`${year}, ${count} ${count === 1 ? 'work' : 'works'}`}
            className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2 rounded-sm pt-1 pb-[0.2rem]"
            onClick={(e) => {
              if (!isPlainClick(e)) return
              e.preventDefault()
              onNavigate({ tab: '.md', year })
            }}
          >
            {/* The squares are drawn at 3:1 against the page in both themes */}
            <span className="flex flex-col-reverse gap-[2px]" aria-hidden="true">
              {Array.from({ length: count }, (_, i) => (
                <span
                  key={i}
                  className="block size-[5px] bg-subtle opacity-75 transition-[background-color,opacity] duration-200 group-hover:bg-foreground group-hover:opacity-100 group-focus-visible:bg-foreground group-focus-visible:opacity-100"
                />
              ))}
            </span>
            <span className="font-display text-[0.7rem] leading-none text-muted transition-colors duration-200 group-hover:text-foreground group-focus-visible:text-foreground max-sm:rotate-180 max-sm:[writing-mode:vertical-rl]">
              {year}
            </span>
          </a>
        )
      })}
    </nav>
  )
}
