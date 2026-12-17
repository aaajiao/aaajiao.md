import { useEffect, useRef, useState } from 'react'
import type { Route, TabId } from '../lib/route'
import { PinnedBar } from './PinnedBar'
import { ThemeToggle } from './ThemeToggle'
import { ViewTabs } from './ViewTabs'

interface SiteHeaderProps {
  theme: string
  onToggleTheme: () => void
  activeTab: TabId
  onNavigate: (route: Route) => void
  years: number[]
  currentYear: number | null
  jumping: boolean
}

export function SiteHeader({ theme, onToggleTheme, activeTab, onNavigate, years, currentYear, jumping }: SiteHeaderProps) {
  const headerRef = useRef<HTMLElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  // The pinned bar takes over when no part of the header is on screen.
  const [pinned, setPinned] = useState(false)
  const refocusRef = useRef(false)

  useEffect(() => {
    const header = headerRef.current
    if (!header) return
    const observer = new IntersectionObserver((entries) => {
      // A jump right after loading can queue two entries before this runs.
      // The last one is the current state.
      const next = !entries[entries.length - 1].isIntersecting
      // Going back to the top from the bar hides the bar under the focus.
      if (!next && barRef.current?.contains(document.activeElement)) refocusRef.current = true
      setPinned(next)
    })
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (pinned || !refocusRef.current) return
    refocusRef.current = false
    headerRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true })
  }, [pinned])

  return (
    <>
      <header ref={headerRef} className="flex items-end justify-between gap-3 pb-8 mb-8 border-b border-border">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-[1.2rem] gap-y-2">
            <h1 className="font-display text-[2rem] sm:text-[2.5rem] font-medium tracking-[-0.02em] leading-none text-foreground">aaajiao</h1>
            <ViewTabs activeTab={activeTab} onNavigate={onNavigate} label="Views" />
          </div>
          <p className="font-display text-[0.8rem] text-subtle mt-[0.4rem] tracking-[0.04em]">作品档案 / Works Archive</p>
        </div>
        <div className="flex items-center shrink-0">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>
      <PinnedBar
        ref={barRef}
        visible={pinned}
        theme={theme}
        onToggleTheme={onToggleTheme}
        activeTab={activeTab}
        onNavigate={onNavigate}
        years={years}
        currentYear={currentYear}
        jumping={jumping}
      />
    </>
  )
}
