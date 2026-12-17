import { Fragment, useEffect, useLayoutEffect, useRef } from 'react'
import { useChunkedWorks } from '../hooks/useChunkedWorks'
import { scrollToAndHold } from '../lib/scrollHold'
import { resolveYear, yearAnchorId } from '../lib/years'
import type { YearIndex } from '../lib/years'
import { WorkLayered } from './WorkLayered'
import { YearHeading } from './YearHeading'
import type { Work } from '../../shared/types'

interface PortfolioProps {
  works: Work[]
  showJson: boolean
  yearIndex: YearIndex
  jumpYear: number | null
  jumpSeq: number
}

// A jump is made once. Coming back to this tab remounts the component with
// the same request, which must not scroll the page again.
let handledJumpSeq = -1

export function Portfolio({ works, showJson, yearIndex, jumpYear, jumpSeq }: PortfolioProps) {
  // The year the URL asks for, as the year that has works and its first work
  const targetYear = jumpYear === null ? null : resolveYear(yearIndex, jumpYear)
  const targetIndex = targetYear === null ? null : (yearIndex.firstIndex.get(targetYear) ?? null)
  const { chunks, hasMore, sentinelRef, latestChunkIndex, animateLatest } = useChunkedWorks(works, targetIndex)
  const releaseRef = useRef<(() => void) | null>(null)

  // The chunks down to the target were rendered with this commit; scroll to
  // it before the browser paints, so the page never shows the old position.
  useLayoutEffect(() => {
    if (targetYear === null || jumpSeq === handledJumpSeq) return
    const el = document.getElementById(yearAnchorId(targetYear))
    if (!el) return
    handledJumpSeq = jumpSeq
    releaseRef.current?.()
    releaseRef.current = scrollToAndHold(el)
  }, [targetYear, jumpSeq])

  useEffect(() => () => releaseRef.current?.(), [])

  return (
    <div>
      <div className="prose max-w-none">
        {chunks.map((chunk, i) => (
          <div
            key={i}
            className={animateLatest && i === latestChunkIndex && i > 0 ? 'animate-fade-in' : ''}
          >
            {chunk.map((work) => {
              const year = yearIndex.anchorByUrl.get(work.url)
              return (
                <Fragment key={work.url}>
                  {year !== undefined && (
                    <YearHeading year={year} count={yearIndex.counts.get(year) ?? 0} first={year === yearIndex.years[0]} />
                  )}
                  <WorkLayered work={work} showJson={showJson} />
                </Fragment>
              )
            })}
          </div>
        ))}
      </div>
      {hasMore && (
        <div ref={sentinelRef} className="py-8 text-center font-display text-[0.75rem] tracking-[0.06em] text-subtle animate-pulse-soft">
          loading&hellip;
        </div>
      )}
    </div>
  )
}
