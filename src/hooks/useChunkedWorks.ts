import { useState, useEffect, useRef, useCallback } from 'react'
import type { Work } from '../../shared/types'

const CHUNK_SIZE = 10

let persistedVisibleCount = CHUNK_SIZE

/**
 * Renders the works a chunk at a time as the reader scrolls. `revealIndex`
 * asks for more at once: every chunk up to the one holding `works[revealIndex]`
 * (a jump to a year).
 */
export function useChunkedWorks(works: Work[], revealIndex: number | null = null) {
  const [scrolledCount, setScrolledCount] = useState(() => Math.max(CHUNK_SIZE, persistedVisibleCount))
  // Only a chunk that scrolling brought in fades in. A jump shows its chunks
  // at once: the fade moves them 12px, and the jump would land that far off.
  const [animateLatest, setAnimateLatest] = useState(false)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  // Derived while rendering, not set from an effect, so the chunks of a jump
  // are part of the same render as the navigation that asked for them. That
  // render is a transition (see useRoute) and does not block the page.
  const revealCount =
    revealIndex === null ? 0 : Math.min(works.length, (Math.floor(revealIndex / CHUNK_SIZE) + 1) * CHUNK_SIZE)
  const revealing = revealCount > scrolledCount
  const visibleCount = Math.max(scrolledCount, revealCount)

  useEffect(() => {
    if (!revealing) return
    persistedVisibleCount = Math.max(persistedVisibleCount, revealCount)
    setAnimateLatest(false)
    setScrolledCount((prev) => Math.max(prev, revealCount))
  }, [revealing, revealCount])

  const hasMore = visibleCount < works.length

  const chunks: Work[][] = []
  for (let i = 0; i < visibleCount && i < works.length; i += CHUNK_SIZE) {
    chunks.push(works.slice(i, Math.min(i + CHUNK_SIZE, visibleCount, works.length)))
  }

  const latestChunkIndex = chunks.length - 1

  const handleIntersect = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      // The last entry is the current state; an earlier one in the same
      // batch can be stale after a jump.
      if (entries[entries.length - 1]?.isIntersecting) {
        setAnimateLatest(true)
        setScrolledCount((prev) => {
          const next = Math.min(prev + CHUNK_SIZE, works.length)
          persistedVisibleCount = Math.max(persistedVisibleCount, next)
          return next
        })
      }
    },
    [works.length]
  )

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasMore) return

    const observer = new IntersectionObserver(handleIntersect, {
      rootMargin: '200px',
    })
    observer.observe(sentinel)

    return () => observer.disconnect()
  }, [hasMore, handleIntersect])

  return { chunks, hasMore, sentinelRef, latestChunkIndex, animateLatest: animateLatest && !revealing }
}
