import type { MouseEvent } from 'react'
import { TABS, routeHref } from '../lib/route'
import type { Route, TabId } from '../lib/route'

/** A click that should stay in this page; anything else (new tab, new window) is the browser's. */
export function isPlainClick(e: MouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
}

interface ViewTabsProps {
  activeTab: TabId
  onNavigate: (route: Route) => void
  label: string
  /** The pinned bar's one-line version: tighter on a phone, and it never wraps */
  compact?: boolean
}

/**
 * The `.md` / `curl` / `bin` / `skill` switcher. The tabs are links, so each
 * view has an address (`#curl`, `#bin`, `#skill`) that can be opened in a new
 * tab or copied; a plain click switches in place.
 */
export function ViewTabs({ activeTab, onNavigate, label, compact = false }: ViewTabsProps) {
  return (
    <nav
      className={
        compact
          ? // Narrower than about 350px the last tab scrolls instead of wrapping
            // out of the bar. The padding keeps focus rings inside the scroll box.
            '-m-1 flex min-w-0 gap-[0.15rem] overflow-x-auto p-1 [scrollbar-width:none]'
          : 'flex flex-wrap gap-[0.15rem]'
      }
      aria-label={label}
    >
      {TABS.map((tab) => (
        <a
          key={tab}
          href={routeHref({ tab, year: null })}
          className={`inline-block shrink-0 font-display text-[0.8rem] tracking-[0.02em] py-1 border rounded-sm cursor-pointer transition-colors duration-200 ${
            compact ? 'px-[0.4rem] sm:px-[0.65rem]' : 'px-[0.65rem]'
          } ${
            activeTab === tab
              ? 'text-foreground bg-code border-border'
              : 'text-subtle bg-transparent border-transparent hover:text-foreground'
          }`}
          aria-current={activeTab === tab ? 'page' : undefined}
          onClick={(e) => {
            if (!isPlainClick(e)) return
            e.preventDefault()
            onNavigate({ tab, year: null })
          }}
        >
          {tab}
        </a>
      ))}
    </nav>
  )
}
