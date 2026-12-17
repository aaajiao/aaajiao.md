import { useEffect, useRef, useState } from 'react'
import { SCROLL_OFFSET } from '../lib/layout'

/**
 * The year of the works at the top of the viewport in the `.md` view, or null
 * above the first work. Reads the year anchors `WorkLayered` puts in the
 * document, so it follows whatever chunks are rendered. `onScrolledTo` is
 * called when scrolling (not mounting) moves into another year.
 */
export function useCurrentYear(enabled: boolean, onScrolledTo: (year: number | null) => void): number | null {
  const [year, setYear] = useState<number | null>(null)
  const callbackRef = useRef(onScrolledTo)
  callbackRef.current = onScrolledTo

  useEffect(() => {
    if (!enabled) {
      setYear(null)
      return
    }
    let frame = 0
    let last: number | null = null
    const read = () => {
      let current: number | null = null
      for (const el of document.querySelectorAll<HTMLElement>('[data-year-anchor]')) {
        if (el.getBoundingClientRect().top > SCROLL_OFFSET + 2) break
        current = Number(el.dataset.yearAnchor)
      }
      return current
    }
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const current = read()
        if (current === last) return
        last = current
        setYear(current)
        callbackRef.current(current)
      })
    }
    last = read()
    setYear(last)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [enabled])

  return year
}
