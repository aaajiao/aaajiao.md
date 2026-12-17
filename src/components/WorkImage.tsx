import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { downloadImage } from '../lib/downloadImage'

// True inside ImageLink, which supplies the image's wrapper itself.
const InImageLink = createContext(false)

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
        if (el?.complete && el.naturalWidth > 0) settle()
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
