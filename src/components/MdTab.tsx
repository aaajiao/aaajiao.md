import { useState } from 'react'
import { Portfolio } from './Portfolio'
import { isPlainClick } from './ViewTabs'
import { routeHref } from '../lib/route'
import type { Route } from '../lib/route'
import type { YearIndex } from '../lib/years'
import type { Work } from '../../shared/types'

interface MdTabProps {
  works: Work[]
  yearIndex: YearIndex
  /** The year the URL asks for, and a counter that goes up each time it is asked */
  jumpYear: number | null
  jumpSeq: number
  /** True while a jump's works are being rendered */
  jumping: boolean
  onNavigate: (route: Route) => void
  onDownload: () => void
}

// survives tab-switch unmount/remount, same pattern as useChunkedWorks
let persistedShowJson = false

export function MdTab({ works, yearIndex, jumpYear, jumpSeq, jumping, onNavigate, onDownload }: MdTabProps) {
  const [showJson, setShowJson] = useState(persistedShowJson)

  return (
    <div>
      {/* Year index on the left, tools on the right. On a phone the tools keep
          their row and the years take the full width below it. */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 mb-4">
        <nav
          className={`order-2 grid w-full grid-cols-[repeat(auto-fill,minmax(2.1rem,1fr))] font-display text-[0.75rem] text-muted transition-opacity duration-200 sm:order-1 sm:w-auto sm:flex-1 ${
            jumping ? 'opacity-50' : ''
          }`}
          aria-label="Years"
          aria-busy={jumping}
        >
          {yearIndex.years.map((year) => (
            <a
              key={year}
              href={routeHref({ tab: '.md', year })}
              className="py-[0.4rem] leading-[1.5] transition-colors duration-200 hover:text-foreground"
              onClick={(e) => {
                if (!isPlainClick(e)) return
                e.preventDefault()
                onNavigate({ tab: '.md', year })
              }}
            >
              {year}
            </a>
          ))}
        </nav>
        <div className="order-1 ml-auto flex shrink-0 items-center gap-2 sm:order-2">
        <button
          className={`font-display text-[0.75rem] tracking-[0.04em] px-[0.7rem] py-[0.4rem] border rounded-sm bg-transparent cursor-pointer transition-colors duration-200 ${
            showJson
              ? 'text-foreground bg-code border-border dark:text-[#F0EDE8] dark:bg-[#1E1E1E] dark:border-[#4A4A4A]'
              : 'text-muted border-border hover:text-foreground hover:border-foreground'
          }`}
          onClick={() => {
            persistedShowJson = !showJson
            setShowJson(persistedShowJson)
          }}
          aria-label={showJson ? 'Hide JSON background' : 'Show JSON background'}
          title={showJson ? 'Hide JSON background' : 'Show JSON background'}
        >
          {'{ }'}
        </button>
        <button
          className="p-[0.4rem] border border-border rounded-sm bg-transparent text-muted cursor-pointer transition-colors duration-200 hover:text-foreground hover:border-foreground"
          onClick={onDownload}
          aria-label="Download Markdown"
          title="Download Markdown"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </button>
        </div>
      </div>
      <Portfolio works={works} showJson={showJson} yearIndex={yearIndex} jumpYear={jumpYear} jumpSeq={jumpSeq} />
    </div>
  )
}
