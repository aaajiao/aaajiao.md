import type { Ref } from 'react'
import type { Route, TabId } from '../lib/route'
import { ThemeToggle } from './ThemeToggle'
import { ViewTabs, isPlainClick } from './ViewTabs'

interface PinnedBarProps {
  ref: Ref<HTMLDivElement>
  visible: boolean
  theme: string
  onToggleTheme: () => void
  activeTab: TabId
  onNavigate: (route: Route) => void
  years: number[]
  currentYear: number | null
  /** True while a jump's works are being rendered */
  jumping: boolean
}

/**
 * A slim copy of the header that stays at the top of the viewport once the
 * header itself has scrolled away: the views, the year being read (a select
 * that jumps to any other), back to top, and the theme. It is `inert` while
 * hidden, so it is neither focusable nor announced then.
 */
export function PinnedBar({
  ref,
  visible,
  theme,
  onToggleTheme,
  activeTab,
  onNavigate,
  years,
  currentYear,
  jumping,
}: PinnedBarProps) {
  const toTop = () => onNavigate({ tab: activeTab, year: null })

  return (
    <div
      ref={ref}
      inert={!visible}
      className={`fixed inset-x-0 top-0 z-[60] border-b border-border bg-surface transition-transform duration-200 motion-reduce:transition-none ${
        visible ? '' : '-translate-y-full'
      }`}
    >
      <div className="mx-auto flex h-12 max-w-4xl items-center gap-2 px-6">
        <a
          href="/"
          className="mr-2 hidden font-display text-[1rem] font-medium leading-none tracking-[-0.02em] text-foreground sm:block"
          onClick={(e) => {
            if (!isPlainClick(e)) return
            e.preventDefault()
            toTop()
          }}
        >
          aaajiao
        </a>
        <ViewTabs activeTab={activeTab} onNavigate={onNavigate} label="Views, pinned" compact />
        <span className="min-w-0 flex-1" />
        {activeTab === '.md' && years.length > 0 && (
          <label
            className={`relative flex shrink-0 items-center font-display text-[0.8rem] tracking-[0.02em] text-muted transition-[color,opacity] duration-200 hover:text-foreground ${
              jumping ? 'opacity-50' : ''
            }`}
          >
            <span className="sr-only">Jump to year</span>
            <select
              className="cursor-pointer appearance-none rounded-sm border border-transparent bg-transparent py-1 pr-[1.15rem] pl-[0.4rem]"
              value={currentYear ?? years[0]}
              onChange={(e) => onNavigate({ tab: '.md', year: Number(e.target.value) })}
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <svg
              className="pointer-events-none absolute right-[0.35rem]"
              width="8"
              height="8"
              viewBox="0 0 8 8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="1 2.5 4 5.5 7 2.5" />
            </svg>
          </label>
        )}
        <button
          type="button"
          onClick={toTop}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border bg-transparent text-muted transition-colors duration-200 hover:border-foreground hover:text-foreground"
          aria-label="Back to top"
          title="Back to top"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="12" y1="20" x2="12" y2="5" />
            <polyline points="6 11 12 5 18 11" />
          </svg>
        </button>
        {/* No room on a phone; the header at the top of the page has it */}
        <div className="hidden sm:block">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </div>
  )
}
