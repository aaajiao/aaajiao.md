import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { downloadImage } from '../lib/downloadImage'
import { PINNED_BAR_HEIGHT } from '../lib/layout'

// True inside ImageLink, which supplies the image's wrapper itself.
const InImageLink = createContext(false)

// After a jump to a year, the images above the viewport load as the reader
// scrolls back up, and each one grows from its placeholder to its real
// height. Browsers with scroll anchoring keep the page still through that.
// Safari before 27 has none and the text would jump down by every image, so
// there the page is scrolled by the same amount, in the frame the image grows.
const heights = new WeakMap<Element, number>()
const growthObserver =
  typeof ResizeObserver !== 'undefined' && typeof CSS !== 'undefined' && !CSS.supports('overflow-anchor', 'auto')
    ? new ResizeObserver((entries) => {
        let shift = 0
        for (const entry of entries) {
          const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height
          const before = heights.get(entry.target)
          heights.set(entry.target, height)
          if (before === undefined || before === height) continue
          // Only an image that ended above what the reader can see
          if (entry.target.getBoundingClientRect().top + before <= PINNED_BAR_HEIGHT) shift += height - before
        }
        if (shift !== 0) window.scrollBy(0, shift)
      })
    : null

/**
 * A plain lazy-loaded image. Until it has loaded it has no height of its own,
 * so a work's whole stack of images would sit within the browser's
 * lazy-loading distance and load at once. The placeholder height keeps the
 * ones further down out of range; it is dropped as soon as the real size is
 * known.
 */
export function LazyImage({ src, alt }: { src?: string; alt?: string }) {
  const inImageLink = useContext(InImageLink)
  const [settled, setSettled] = useState(false)
  const settle = () => setSettled(true)
  const img = (
    <img
      src={src}
      alt={alt ?? ''}
      loading="lazy"
      decoding="async"
      className={settled ? undefined : 'min-h-48'}
      onLoad={settle}
      onError={settle}
      ref={(el) => {
        if (!el) return
        if (el.complete && el.naturalWidth > 0) settle()
        growthObserver?.observe(el)
        return () => growthObserver?.unobserve(el)
      }}
    />
  )
  return inImageLink ? img : <span className="my-4 inline-block">{img}</span>
}

/**
 * An image that links to its full-size file, with a download button beside
 * the link rather than inside it: a button nested in a link is invalid markup
 * and its click would also follow the link. The button shows on hover and on
 * keyboard focus. Devices without hover don't get it; a button that is only
 * visible on hover would be an invisible tap target there, and they have
 * their own long-press save.
 */
export function ImageLink({ href, children }: { href: string; children: ReactNode }) {
  const [busy, setBusy] = useState(false)
  const download = async () => {
    setBusy(true)
    await downloadImage(href)
    setBusy(false)
  }
  return (
    <span className="group relative my-4 inline-block">
      <a className="block" href={href} target="_blank" rel="noopener noreferrer">
        <InImageLink value={true}>{children}</InImageLink>
      </a>
      <button
        type="button"
        className={`absolute right-2 bottom-4 hidden [@media(hover:hover)]:flex items-center justify-center w-8 h-8 border border-border rounded-sm bg-surface-elevated text-muted cursor-pointer transition-[opacity,color,border-color] duration-200 hover:text-foreground hover:border-foreground focus-visible:opacity-100 ${
          busy ? 'opacity-100 animate-pulse-soft' : 'opacity-0 group-hover:opacity-100'
        }`}
        onClick={download}
        disabled={busy}
        aria-label="Download image"
        title="Download image"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      </button>
    </span>
  )
}
