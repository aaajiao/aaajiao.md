import { useState } from 'react'
import { Portfolio } from './Portfolio'
import { YearContents } from './YearContents'
import type { Route } from '../lib/route'
import type { YearIndex } from '../lib/years'
import type { Work } from '../../shared/types'

interface MdTabProps {
  works: Work[]
  yearIndex: YearIndex
  /** The year or the work the URL asks for, and a counter that goes up each time it is asked */
  jumpYear: number | null
  jumpWork: string | null
  jumpSeq: number
  /** True while a jump's works are being rendered */
  jumping: boolean
  onNavigate: (route: Route) => void
  onDownload: () => void
}

// survives tab-switch unmount/remount, same pattern as useChunkedWorks
let persistedShowJson = false

export function MdTab({ works, yearIndex, jumpYear, jumpWork, jumpSeq, jumping, onNavigate, onDownload }: MdTabProps) {
  const [showJson, setShowJson] = useState(persistedShowJson)

  const { years } = yearIndex

  return (
    <div>
      <div className="mb-6">
        {/* What the archive holds on the left, the tools on the right, and
            the years below them across the full width. */}
        <div className="mb-5 flex items-center justify-between gap-4">
          <p className="font-display text-[0.75rem] tracking-[0.02em] text-subtle">
            {works.length} works
            {years.length > 0 && <> · {years[years.length - 1]}–{years[0]}</>}
          </p>
          <div className="flex shrink-0 items-center gap-2">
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
        <YearContents yearIndex={yearIndex} jumping={jumping} onNavigate={onNavigate} />
      </div>
      <Portfolio works={works} showJson={showJson} yearIndex={yearIndex} jumpYear={jumpYear} jumpWork={jumpWork} jumpSeq={jumpSeq} />
    </div>
  )
}
