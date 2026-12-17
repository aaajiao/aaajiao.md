import { createElement } from 'react'
import type { ComponentType } from 'react'
import { defaultComponents } from 'streamdown/core'
import type { Components } from 'streamdown/core'
import { ImageLink, LazyImage } from '../components/WorkImage'

/**
 * Shared Streamdown config. Streamdown's memo() comparator checks `linkSafety`
 * and `components` by reference, so these must stay stable module-level
 * objects rather than inline literals at each call site.
 */
export const LINK_SAFETY = { enabled: false } as const

/**
 * Our own image and image-link rendering in place of Streamdown's image
 * block. The default loads every image eagerly, and puts a <div> and a
 * hover-only download <button> inside the link around each image: invalid
 * markup, a button styled with theme tokens this site doesn't define, and a
 * click that both downloads the file and follows the link.
 *
 * A link whose only content is an image becomes an ImageLink; every other
 * link keeps Streamdown's default rendering.
 */
export const COMPONENTS: Components = {
  img: ({ src, alt }) => createElement(LazyImage, { src: typeof src === 'string' ? src : undefined, alt }),
  a: (props) => {
    const { node, href, children } = props
    const only = node?.children.length === 1 ? node.children[0] : undefined
    const wrapsImage = only?.type === 'element' && only.tagName === 'img'
    if (wrapsImage && typeof href === 'string') return createElement(ImageLink, { href, children })
    return createElement(defaultComponents.a as ComponentType<typeof props>, props)
  },
}
