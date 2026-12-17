import { useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { isPlainClick } from './ViewTabs'
import { routeHref } from '../lib/route'
import type { Route } from '../lib/route'
import type { YearIndex } from '../lib/years'
import { slugFromUrl } from '../../shared/slug'
import type { Work } from '../../shared/types'

interface YearChartProps {
  yearIndex: YearIndex
  /** True while a jump's works are being rendered */
  jumping: boolean
  onNavigate: (route: Route) => void
}

interface Hovered {
  slug: string
  label: string
  year: number
  /** Centre and top of the square, in pixels from the chart's top left */
  x: number
  y: number
}

/** The title as the archive heads the work: English, then Chinese when it differs */
function workLabel(work: Work): string {
  const cn = work.title_cn?.trim()
  return cn && cn !== work.title.trim() ? `${work.title} / ${cn}` : work.title
}

/**
 * The year index, drawn from the data: above each year one square per work,
 * the way the bin view draws one pixel per bit. A year is a link to its
 * heading (`#2019`); with a mouse, each square is a link to its work
 * (`#guard-i`) and names it on hover, as bin decodes a field. On a phone the
 * squares are too small to tap one by one, so a tap anywhere in a column
 * takes the year, and the year labels stand upright so all twenty fit.
 *
 * The squares are left out of the keyboard order and the accessibility tree:
 * twenty year links are enough to tab through, and from a year's heading the
 * works are a heading each.
 */
export function YearChart({ yearIndex, jumping, onNavigate }: YearChartProps) {
  const navRef = useRef<HTMLElement>(null)
  const labelRef = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<Hovered | null>(null)

  // Keep the label inside the chart: centred over its square where there is
  // room, against the nearer edge where there is not.
  useLayoutEffect(() => {
    const label = labelRef.current
    const nav = navRef.current
    if (!hovered || !label || !nav) return
    const max = Math.max(0, nav.clientWidth - label.offsetWidth)
    label.style.left = `${Math.min(max, Math.max(0, hovered.x - label.offsetWidth / 2))}px`
  }, [hovered])

  const hover = (e: MouseEvent<HTMLElement>, work: Work, year: number) => {
    const nav = navRef.current
    if (!nav) return
    const box = e.currentTarget.getBoundingClientRect()
    const origin = nav.getBoundingClientRect()
    setHovered({
      slug: slugFromUrl(work.url),
      label: workLabel(work),
      year,
      x: box.left + box.width / 2 - origin.left,
      y: box.top - origin.top,
    })
  }

  return (
    <nav
      ref={navRef}
      className={`relative flex w-full items-stretch transition-opacity duration-200 ${jumping ? 'opacity-50' : ''}`}
      aria-label="Years"
      aria-busy={jumping}
      onMouseLeave={() => setHovered(null)}
    >
      {yearIndex.years.map((year) => {
        const works = yearIndex.worksByYear.get(year) ?? []
        return (
          <div key={year} className="group relative flex min-w-0 flex-1 flex-col items-center justify-end gap-2 pt-1 pb-[0.2rem]">
            {/* The year link covers the whole column; the squares sit above it */}
            <a
              href={routeHref({ tab: '.md', year })}
              aria-label={`${year}, ${works.length} ${works.length === 1 ? 'work' : 'works'}`}
              className="absolute inset-0 rounded-sm"
              onClick={(e) => {
                if (!isPlainClick(e)) return
                e.preventDefault()
                onNavigate({ tab: '.md', year })
              }}
            />
            <span className="pointer-coarse:pointer-events-none relative flex w-full flex-col" aria-hidden="true">
              {works.map((work) => {
                const slug = slugFromUrl(work.url)
                const active = hovered?.slug === slug
                return (
                  <a
                    key={work.url}
                    href={routeHref({ tab: '.md', year, work: slug })}
                    tabIndex={-1}
                    className="flex h-[7px] w-full justify-center"
                    onMouseEnter={(e) => hover(e, work, year)}
                    onClick={(e) => {
                      if (!isPlainClick(e)) return
                      e.preventDefault()
                      setHovered(null)
                      onNavigate({ tab: '.md', year, work: slug })
                    }}
                  >
                    {/* 3:1 against the page in both themes, also at rest */}
                    <span
                      className={`block size-[5px] transition-[background-color,opacity] duration-200 ${
                        active
                          ? 'bg-accent opacity-100'
                          : 'bg-subtle opacity-75 group-hover:bg-foreground group-hover:opacity-100 group-has-[a:focus-visible]:bg-foreground group-has-[a:focus-visible]:opacity-100'
                      }`}
                    />
                  </a>
                )
              })}
            </span>
            <span
              className="pointer-events-none relative font-display text-[0.7rem] leading-none text-muted transition-colors duration-200 group-hover:text-foreground group-has-[a:focus-visible]:text-foreground max-sm:rotate-180 max-sm:[writing-mode:vertical-rl]"
              aria-hidden="true"
            >
              {year}
            </span>
          </div>
        )
      })}
      {hovered && (
        <div
          ref={labelRef}
          className="pointer-events-none absolute z-10 max-w-[22rem] rounded-sm border border-border bg-surface-elevated px-2 py-1 font-display text-[0.7rem] leading-[1.4] text-foreground shadow-sm"
          style={{ top: hovered.y - 6, transform: 'translateY(-100%)' }}
          aria-hidden="true"
        >
          {hovered.label}
          <span className="ml-2 text-subtle">{hovered.year}</span>
        </div>
      )}
    </nav>
  )
}
