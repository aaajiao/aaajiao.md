import { useRef, useEffect, useState, useCallback, useMemo } from 'react'
import { prepareWithSegments } from '@chenglou/pretext'
import type { FieldRegion } from '../lib/byteOffsetMap'
import { findRegion } from '../lib/byteOffsetMap'
import { useContainerWidth } from '../hooks/useContainerWidth'
import { PINNED_BAR_HEIGHT } from '../lib/layout'
import type { BreathingState } from '../hooks/useBreathingDecode'

interface BitGridProps {
  bytes: Uint8Array
  regions: FieldRegion[]
  theme: string
  breathingState: BreathingState | null
  onInteractionChange?: (active: boolean) => void
  onVisibleRangeChange?: (startByte: number, endByte: number) => void
}

function parseCssHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

interface InteractionState {
  region: FieldRegion
  byteIndex: number
}

interface OverlayCard {
  path: string
  left: number
  top: number
  opacity: number
  locked: boolean
  byteIndex: number
  region: FieldRegion
  displayValue: string
  below: boolean
}

// The card sits above its field. Within this many pixels of the top of the
// bitmap that would cover the site header and tab buttons, so it goes below.
const CARD_FLIP_BELOW = 190

// Further down the page the bar pinned to the top of the viewport would cover
// the card instead. A field needs this much room under the bar for the card
// to fit above it: the tallest card (about 200px on a phone) and its gap.
const CARD_ROOM_ABOVE = 220

// A tap is followed by emulated mouse events. React registers touch listeners
// as passive, so they can't be cancelled; the mouse handlers skip them instead.
const TOUCH_GHOST_MS = 700
const TOUCH_MOVE_TOLERANCE = 10

export function BitGrid({ bytes, regions, theme, breathingState, onInteractionChange, onVisibleRangeChange }: BitGridProps) {
  const [containerRef, containerWidth] = useContainerWidth()
  const baseCanvasRef = useRef<HTMLCanvasElement>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null)
  const flowCanvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)
  const flowCacheRef = useRef<{
    region: FieldRegion
    bytes: Uint8Array
    prepared: ReturnType<typeof prepareWithSegments>
    segBytes: Uint8Array[]
  } | null>(null)

  const [hoverState, setHoverState] = useState<InteractionState | null>(null)
  const [lockState, setLockState] = useState<InteractionState | null>(null)
  // Where the breathing flow canvas sits, so its card can be placed below it
  const [flowRect, setFlowRect] = useState<{ top: number; height: number } | null>(null)
  const touchRef = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const lastTouchRef = useRef(0)
  // Where the bitmap's top edge sits in the viewport, kept current on scroll
  const viewportTopRef = useRef(0)

  const targetPixelSize = containerWidth >= 640 ? 3 : 2
  const columnsPerRow =
    containerWidth > 0 ? Math.max(8, (Math.floor(containerWidth / targetPixelSize) >> 3) << 3) : 0
  const totalBits = bytes.length * 8
  const numRows = columnsPerRow > 0 ? Math.ceil(totalBits / columnsPerRow) : 0
  const displayHeight = columnsPerRow > 0 ? numRows * (containerWidth / columnsPerRow) : 0
  const pixelSize = columnsPerRow > 0 ? containerWidth / columnsPerRow : 0

  // Draw base bitmap
  useEffect(() => {
    const canvas = baseCanvasRef.current
    if (!canvas || columnsPerRow === 0 || bytes.length === 0) return

    const ctx = canvas.getContext('2d')!
    canvas.width = columnsPerRow
    canvas.height = numRows

    const style = getComputedStyle(document.documentElement)
    const fg = parseCssHex(style.getPropertyValue('--text-primary').trim())
    const bg = parseCssHex(style.getPropertyValue('--bg').trim())

    const imgData = ctx.createImageData(columnsPerRow, numRows)
    const d = imgData.data
    for (let bi = 0; bi < totalBits; bi++) {
      const byte = bytes[bi >> 3]
      const bit = (byte >> (7 - (bi & 7))) & 1
      const idx = bi * 4
      const c = bit ? fg : bg
      d[idx] = c[0]; d[idx + 1] = c[1]; d[idx + 2] = c[2]; d[idx + 3] = 255
    }
    const total = columnsPerRow * numRows
    for (let bi = totalBits; bi < total; bi++) {
      const idx = bi * 4
      d[idx] = bg[0]; d[idx + 1] = bg[1]; d[idx + 2] = bg[2]; d[idx + 3] = 255
    }
    ctx.putImageData(imgData, 0, 0)

    const overlay = overlayCanvasRef.current
    if (overlay) { overlay.width = columnsPerRow; overlay.height = numRows }
  }, [bytes, theme, columnsPerRow, numRows, totalBits])

  // Report visible byte range on scroll/resize
  useEffect(() => {
    if (!onVisibleRangeChange || columnsPerRow === 0 || !containerRef.current) return
    const update = () => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      viewportTopRef.current = rect.top
      const ps = rect.width / columnsPerRow
      // Rows under the pinned bar are not visible. The bar shows exactly
      // when the bitmap's top edge is above its lower edge.
      const viewTop = Math.max(0, PINNED_BAR_HEIGHT - rect.top)
      const viewBottom = Math.min(rect.height, window.innerHeight - rect.top)
      if (viewBottom <= viewTop) return
      const startByte = Math.floor((Math.floor(viewTop / ps) * columnsPerRow) / 8)
      const endByte = Math.min(bytes.length, Math.ceil((Math.ceil(viewBottom / ps) * columnsPerRow) / 8))
      onVisibleRangeChange(startByte, endByte)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [onVisibleRangeChange, columnsPerRow, bytes.length, containerRef])

  // Draw overlay: hover/click highlight only
  useEffect(() => {
    const canvas = overlayCanvasRef.current
    if (!canvas || columnsPerRow === 0) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const active = lockState ?? hoverState
    if (!active) return

    const style = getComputedStyle(document.documentElement)
    const accent = style.getPropertyValue('--accent').trim()
    const [ar, ag, ab] = parseCssHex(accent)
    const alpha = lockState ? 0.35 : 0.2
    ctx.fillStyle = `rgba(${ar},${ag},${ab},${alpha})`

    const startBit = active.region.start * 8
    const endBit = active.region.end * 8
    const startRow = Math.floor(startBit / columnsPerRow)
    const endRow = Math.floor(Math.max(0, endBit - 1) / columnsPerRow)

    for (let row = startRow; row <= endRow; row++) {
      const rowStart = row * columnsPerRow
      const rowEnd = rowStart + columnsPerRow
      const hlStart = Math.max(startBit, rowStart) - rowStart
      const hlEnd = Math.min(endBit, rowEnd) - rowStart
      ctx.fillRect(hlStart, row, hlEnd - hlStart, 1)
    }
  }, [hoverState, lockState, columnsPerRow])

  // Breathing: mixed-content flow canvas (bits + Pretext text)
  useEffect(() => {
    const canvas = flowCanvasRef.current
    if (!canvas || containerWidth <= 0 || columnsPerRow === 0) return

    const active = lockState ?? hoverState
    if (active || !breathingState || breathingState.progress <= 0) {
      canvas.style.opacity = '0'
      return
    }

    const { region, progress } = breathingState
    const FLOW_LINE_HEIGHT = 18
    const FLOW_FONT = '13px "IBM Plex Sans", sans-serif'
    const bitCellWidth = pixelSize

    // Small window around the breathing region (context for visual transition)
    const contextBytes = 60
    const windowStart = Math.max(0, region.start - contextBytes)
    const windowEnd = Math.min(bytes.length, region.end + contextBytes)

    // Decode region text + prepare with Pretext — cached per region so only
    // the progress-dependent drawing runs each animation frame
    let cache = flowCacheRef.current
    if (!cache || cache.region !== region || cache.bytes !== bytes) {
      const regionBytes = bytes.slice(region.start, region.end)
      const regionText = new TextDecoder('utf-8', { fatal: false }).decode(regionBytes)
      const prepared = prepareWithSegments(regionText, FLOW_FONT)
      const segBytes = prepared.segments.map((s) => new TextEncoder().encode(s))
      cache = { region, bytes, prepared, segBytes }
      flowCacheRef.current = cache
    }
    const { prepared, segBytes } = cache

    // How many segments are decoded based on progress
    const totalSegs = prepared.segments.length
    const decodedSegs = Math.round(progress * totalSegs)

    // Build a byte→segment mapping so we know which bytes each segment covers
    // Segments map sequentially to the region's UTF-8 bytes
    // For undecoded segments, we render their bytes as bits instead

    // Position the flow canvas
    const windowStartBit = windowStart * 8
    const windowStartRow = Math.floor(windowStartBit / columnsPerRow)
    const canvasTopCss = windowStartRow * pixelSize

    const style = getComputedStyle(document.documentElement)
    const fg = parseCssHex(style.getPropertyValue('--text-primary').trim())
    const bg = parseCssHex(style.getPropertyValue('--bg').trim())
    const accent = style.getPropertyValue('--accent').trim()

    // Flow render: uniform FLOW_LINE_HEIGHT for all content.
    // Bits = vertical strips (bitCellWidth × FLOW_LINE_HEIGHT).
    // Decoded text = Pretext segments at readable size.
    // Everything flows inline, same line height.
    const flowPass = (draw: boolean, ctx?: CanvasRenderingContext2D) => {
      let cx = (windowStartBit % columnsPerRow) * bitCellWidth
      let cy = 0
      let regionDone = false

      const wrapBit = () => {
        if (cx + bitCellWidth > containerWidth + 0.5) { cx = 0; cy += FLOW_LINE_HEIGHT }
      }

      for (let byteIdx = windowStart; byteIdx < windowEnd; byteIdx++) {
        if (byteIdx >= region.start && byteIdx < region.end) {
          if (!regionDone) {
            for (let s = 0; s < totalSegs; s++) {
              if (s < decodedSegs) {
                const seg = prepared.segments[s]
                const segWidth = prepared.widths[s]
                if (cx + segWidth > containerWidth) { cx = 0; cy += FLOW_LINE_HEIGHT }
                if (draw && ctx) {
                  ctx.fillStyle = accent
                  ctx.font = FLOW_FONT
                  ctx.textBaseline = 'middle'
                  ctx.fillText(seg, cx, cy + FLOW_LINE_HEIGHT / 2)
                }
                cx += segWidth
              } else {
                const segEncoded = segBytes[s]
                for (let bi = 0; bi < segEncoded.length; bi++) {
                  const b = segEncoded[bi]
                  for (let bit = 7; bit >= 0; bit--) {
                    wrapBit()
                    if (draw && ctx) {
                      const val = (b >> bit) & 1
                      const c = val ? fg : bg
                      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`
                      ctx.fillRect(cx, cy, Math.ceil(bitCellWidth), FLOW_LINE_HEIGHT)
                    }
                    cx += bitCellWidth
                  }
                }
              }
            }
            regionDone = true
          }
          continue
        }

        const b = bytes[byteIdx]
        for (let bit = 7; bit >= 0; bit--) {
          wrapBit()
          if (draw && ctx) {
            const val = (b >> bit) & 1
            const c = val ? fg : bg
            ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`
            ctx.fillRect(cx, cy, Math.ceil(bitCellWidth), FLOW_LINE_HEIGHT)
          }
          cx += bitCellWidth
        }
      }
      return cy + FLOW_LINE_HEIGHT
    }

    // Pass 1: measure
    const contentHeight = flowPass(false)

    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.ceil(containerWidth * dpr)
    canvas.height = Math.ceil(contentHeight * dpr)
    canvas.style.top = `${canvasTopCss}px`
    canvas.style.width = `${containerWidth}px`
    canvas.style.height = `${contentHeight}px`
    canvas.style.opacity = '1'
    setFlowRect((prev) =>
      prev && prev.top === canvasTopCss && prev.height === contentHeight
        ? prev
        : { top: canvasTopCss, height: contentHeight },
    )

    const ctx = canvas.getContext('2d')!
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.scale(dpr, dpr)

    ctx.fillStyle = `rgb(${bg[0]},${bg[1]},${bg[2]})`
    ctx.fillRect(0, 0, containerWidth, contentHeight)

    // Pass 2: draw
    flowPass(true, ctx)
  }, [breathingState, hoverState, lockState, bytes, containerWidth, columnsPerRow, pixelSize])

  // Overlay card (tooltip) for hover/click/breathing
  const overlayCard = useMemo((): OverlayCard | null => {
    if (containerWidth <= 0 || columnsPerRow === 0) return null
    const active = lockState ?? hoverState
    const breathing = !active ? breathingState : null
    const region = active?.region ?? breathing?.region
    if (!region) return null
    if (breathing && breathing.progress <= 0) return null

    const byteIndex = active?.byteIndex ?? region.start
    const displayValue = region.value.length > 80 ? region.value.slice(0, 77) + '...' : region.value

    let posX: number, posY: number, belowY: number
    if (active) {
      // Derive from the byte offset + CURRENT layout so the tooltip tracks the
      // highlight rectangle when the container resizes (both recompute together).
      const bit = active.byteIndex * 8
      const col = bit % columnsPerRow
      const row = Math.floor(bit / columnsPerRow)
      posX = col * pixelSize + pixelSize / 2
      posY = row * pixelSize
      belowY = posY + pixelSize + 6
    } else {
      const startBit = region.start * 8
      const startRow = Math.floor(startBit / columnsPerRow)
      posX = containerWidth / 2
      posY = startRow * pixelSize
      belowY = flowRect ? flowRect.top + flowRect.height : posY + pixelSize
    }

    const below =
      posY < CARD_FLIP_BELOW || viewportTopRef.current + posY < PINNED_BAR_HEIGHT + CARD_ROOM_ABOVE
    const margin = 140
    return {
      path: `works${region.path}`,
      left: Math.max(margin, Math.min(posX, containerWidth - margin)),
      top: below ? belowY + 8 : posY - 8,
      opacity: active ? 1 : breathing?.progress ?? 0,
      locked: !!lockState, byteIndex, region, displayValue, below,
    }
  }, [hoverState, lockState, breathingState, flowRect, containerWidth, columnsPerRow, pixelSize])

  // Decode rows for card
  const decodeRows = useMemo(() => {
    if (!overlayCard) return null
    const { byteIndex, region } = overlayCard
    // Snap the window to UTF-8 character boundaries so the decoded preview never
    // slices a multi-byte character into replacement garbage (data is mostly CJK).
    let start = Math.max(region.start, byteIndex - 1)
    while (start > region.start && (bytes[start] & 0xc0) === 0x80) start--
    let end = Math.min(region.end, start + 4)
    while (end < region.end && (bytes[end] & 0xc0) === 0x80) end++
    const binaryParts: { text: string; active: boolean }[] = []
    const hexParts: { text: string; active: boolean }[] = []
    for (let i = start; i < end; i++) {
      const b = bytes[i]; const active = i === byteIndex
      binaryParts.push({ text: b.toString(2).padStart(8, '0'), active })
      hexParts.push({ text: b.toString(16).padStart(2, '0').toUpperCase(), active })
    }
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(start, end))
    return { binaryParts, hexParts, decoded }
  }, [overlayCard, bytes])

  // Hit test
  const hitTest = useCallback(
    (clientX: number, clientY: number, rect: DOMRect): InteractionState | null => {
      const x = clientX - rect.left; const y = clientY - rect.top
      const ps = rect.width / columnsPerRow
      const col = Math.floor(x / ps); const row = Math.floor(y / ps)
      const bitIndex = row * columnsPerRow + col
      const byteIndex = bitIndex >> 3
      if (byteIndex < 0 || byteIndex >= bytes.length) return null
      const region = findRegion(regions, byteIndex)
      if (!region) return null
      return { region, byteIndex }
    },
    [bytes, regions, columnsPerRow],
  )

  useEffect(() => {
    onInteractionChange?.(hoverState !== null || lockState !== null)
  }, [hoverState, lockState, onInteractionChange])

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (lockState) return
    if (Date.now() - lastTouchRef.current < TOUCH_GHOST_MS) return
    cancelAnimationFrame(rafRef.current)
    const rect = e.currentTarget.getBoundingClientRect()
    const { clientX, clientY } = e
    rafRef.current = requestAnimationFrame(() => { setHoverState(hitTest(clientX, clientY, rect)) })
  }, [hitTest, lockState])

  const handleMouseLeave = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    if (!lockState) setHoverState(null)
  }, [lockState])

  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (Date.now() - lastTouchRef.current < TOUCH_GHOST_MS) return
    if (lockState) { setLockState(null); setHoverState(null); return }
    const rect = e.currentTarget.getBoundingClientRect()
    const hit = hitTest(e.clientX, e.clientY, rect)
    if (hit) setLockState(hit)
  }, [hitTest, lockState])

  // Touch: a tap locks or unlocks a field, a swipe scrolls the page and
  // leaves the lock alone. The decision waits for touchend so the two can be
  // told apart.
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches.length === 1 ? e.touches[0] : null
    touchRef.current = touch ? { x: touch.clientX, y: touch.clientY, moved: false } : null
  }, [])

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchRef.current; const touch = e.touches[0]
    if (!start || !touch) return
    if (
      Math.abs(touch.clientX - start.x) > TOUCH_MOVE_TOLERANCE ||
      Math.abs(touch.clientY - start.y) > TOUCH_MOVE_TOLERANCE
    ) start.moved = true
  }, [])

  const handleTouchEnd = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchRef.current
    touchRef.current = null
    lastTouchRef.current = Date.now()
    if (!start || start.moved) return
    if (lockState) { setLockState(null); setHoverState(null); return }
    const hit = hitTest(start.x, start.y, e.currentTarget.getBoundingClientRect())
    if (hit) setLockState(hit)
  }, [hitTest, lockState])

  const handleTouchCancel = useCallback(() => {
    touchRef.current = null
    lastTouchRef.current = Date.now()
  }, [])

  useEffect(() => {
    if (!lockState) return
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setLockState(null); setHoverState(null) } }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [lockState])

  const canvasStyle: React.CSSProperties = {
    width: '100%',
    height: displayHeight,
    imageRendering: 'pixelated',
  }

  return (
    <div ref={containerRef} className="relative mt-4 select-none">
      <canvas
        ref={baseCanvasRef}
        className="block"
        style={canvasStyle}
        role="img"
        aria-label="The works archive as a bitmap: every bit of its JSON is one pixel. Hover or tap a field to decode it."
      />
      <canvas
        ref={overlayCanvasRef}
        className="absolute top-0 left-0"
        style={{ ...canvasStyle, pointerEvents: 'none' }}
        aria-hidden="true"
      />
      <canvas
        ref={flowCanvasRef}
        className="absolute left-0 pointer-events-none"
        style={{ opacity: 0 }}
        aria-hidden="true"
      />
      <div
        className="absolute top-0 left-0 w-full cursor-crosshair"
        style={{ height: displayHeight }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      />
      {overlayCard && decodeRows && (
        <div
          className="absolute z-50 pointer-events-none"
          style={{
            left: overlayCard.left, top: overlayCard.top,
            opacity: overlayCard.opacity,
            transform: overlayCard.below ? 'translate(-50%, 0)' : 'translate(-50%, -100%)', maxWidth: 340,
          }}
        >
          <div
            className={`bg-surface-elevated border rounded-sm px-3 py-2 shadow-sm ${
              overlayCard.locked ? 'border-accent/60' : 'border-border'
            }`}
            style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }}
          >
            <div className="font-display text-[0.7rem] leading-[1.7]">
              <div className="flex gap-[0.6ch] whitespace-nowrap">
                {decodeRows.binaryParts.map((p, i) => (
                  <span key={i} className={p.active ? 'text-accent font-medium' : 'text-subtle'}>{p.text}</span>
                ))}
              </div>
              <div className="flex gap-[0.6ch] whitespace-nowrap">
                {decodeRows.hexParts.map((p, i) => (
                  <span key={i} className={p.active ? 'text-accent' : 'text-subtle'}>{p.text}</span>
                ))}
              </div>
              <div className="text-foreground whitespace-nowrap">{decodeRows.decoded}</div>
            </div>
            <div className="border-t border-border my-2" />
            <div className="font-display text-[0.65rem] text-subtle tracking-[0.02em]">{overlayCard.path}</div>
            <div
              className="font-display text-[0.72rem] mt-1 break-all leading-[1.5]"
              dangerouslySetInnerHTML={{
                __html: `<span class="json-key">"${escapeHtml(overlayCard.region.key)}"</span>: <span class="text-muted">${escapeHtml(overlayCard.displayValue)}</span>`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
