import { createElement, useState } from 'react'
import type { Components } from 'streamdown/core'

/**
 * Shared Streamdown config. Streamdown's memo() comparator checks `linkSafety`
 * and `components` by reference, so these must stay stable module-level
 * objects rather than inline literals at each call site.
 */
export const LINK_SAFETY = { enabled: false } as const

/**
 * A plain lazy-loaded image in place of Streamdown's image block. The default
 * loads every image eagerly, and puts a <div> and a hover-only download
 * <button> inside the link around each image: invalid markup, a button styled
 * with theme tokens this site doesn't define, and a click that both downloads
 * the file and follows the link. The wrapper keeps the default's spacing.
 *
 * Until an image has loaded it has no height of its own, so a work's whole
 * stack of images would sit within the browser's lazy-loading distance and
 * load at once. The placeholder height keeps the ones further down out of
 * range; it is dropped as soon as the real size is known.
 */
function LazyImage({ src, alt }: { src?: string; alt?: string }) {
  const [settled, setSettled] = useState(false)
  const settle = () => setSettled(true)
  return createElement(
    'span',
    { className: 'my-4 inline-block' },
    createElement('img', {
      src,
      alt: alt ?? '',
      loading: 'lazy',
      decoding: 'async',
      className: settled ? undefined : 'min-h-48',
      onLoad: settle,
      onError: settle,
      ref: (el: HTMLImageElement | null) => {
        if (el?.complete && el.naturalWidth > 0) settle()
      },
    }),
  )
}

export const COMPONENTS: Components = {
  img: ({ src, alt }) => createElement(LazyImage, { src: typeof src === 'string' ? src : undefined, alt }),
}
