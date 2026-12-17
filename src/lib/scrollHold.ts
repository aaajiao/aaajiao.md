/**
 * Scroll an element to the top of the page and keep it there while the page
 * settles. A jump into the middle of the archive lands among images that have
 * not loaded and text whose web font may still be on its way; each of those
 * can move the target after the scroll. The hold ends when the reader scrolls
 * or after `ms`. Returns a function that ends it early.
 */
export function scrollToAndHold(el: HTMLElement, ms = 2000): () => void {
  let top = 0
  const align = () => {
    el.scrollIntoView({ block: 'start', behavior: 'instant' })
    top = el.getBoundingClientRect().top
  }
  // The page moved without the layout changing: that was the reader.
  const onScroll = () => {
    if (Math.abs(el.getBoundingClientRect().top - top) > 4) stop()
  }
  const observer = new ResizeObserver(align)
  const timer = window.setTimeout(() => stop(), ms)
  function stop() {
    observer.disconnect()
    window.clearTimeout(timer)
    window.removeEventListener('scroll', onScroll)
  }
  align()
  observer.observe(document.body)
  window.addEventListener('scroll', onScroll, { passive: true })
  return stop
}
