import {
  exportAppearanceForCanvas,
  exportLabelStroke,
} from "@/lib/export/export-appearance"

export const CANVAS_BODY_LABEL_FONT =
  '600 12px "Space Grotesk Variable", ui-sans-serif, system-ui, sans-serif'

/** Larger canvas labels (e.g. `/distance` strip); `/size` keeps {@link CANVAS_BODY_LABEL_FONT}. */
export const CANVAS_BODY_LABEL_FONT_LARGE =
  '600 16px "Space Grotesk Variable", ui-sans-serif, system-ui, sans-serif'

/** Stroke width for label outline; paired with white fill for legibility. */
export const CANVAS_BODY_LABEL_STROKE_WIDTH = 3

export const CANVAS_BODY_LABEL_OUTSIDE_GAP_PX = 3

/** Pads label AABBs so stroke, outline bleed, and a minimum gap separate neighboring labels. */
export const CANVAS_BODY_LABEL_AVOIDANCE_PAD =
  CANVAS_BODY_LABEL_STROKE_WIDTH + 6

export type CanvasBodyLabelRect = {
  left: number
  top: number
  right: number
  bottom: number
}

function fallbackFontPx(font: string): number {
  const m = font.match(/(\d+(?:\.\d+)?)px/)
  return m ? parseFloat(m[1]) : 12
}

const labelMeasureCache = new Map<string, { w: number; h: number }>()
const labelSpriteCaches = new Set<CanvasLabelSpriteCache>()
const labelFontListeners = new Set<() => void>()
let fontHookInstalled = false

function labelMeasureKey(font: string, text: string): string {
  return `${font}\0${text}`
}

/** Drops cached text metrics and label bitmaps. */
export function clearCanvasLabelMeasureCache(): void {
  labelMeasureCache.clear()
  for (const cache of labelSpriteCaches) cache.clear()
}

function invalidateCanvasLabelCaches(): void {
  clearCanvasLabelMeasureCache()
  for (const listener of labelFontListeners) listener()
}

function installFontHook(): void {
  if (fontHookInstalled) return
  if (typeof document === "undefined" || !document.fonts) return
  fontHookInstalled = true
  document.fonts.addEventListener("loadingdone", invalidateCanvasLabelCaches)
  void document.fonts.ready.then(invalidateCanvasLabelCaches)
}

/**
 * Runs after a font load drops the measure cache, so layout can measure again.
 * Returns an unsubscribe function.
 */
export function subscribeCanvasLabelFonts(listener: () => void): () => void {
  labelFontListeners.add(listener)
  installFontHook()
  return () => {
    labelFontListeners.delete(listener)
  }
}

export function measureCanvasLabelBox(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string = CANVAS_BODY_LABEL_FONT
): { w: number; h: number } {
  installFontHook()
  const key = labelMeasureKey(font, text)
  const cached = labelMeasureCache.get(key)
  if (cached) return cached

  ctx.save()
  ctx.font = font
  const metrics = ctx.measureText(text)
  const px = fallbackFontPx(font)
  const ascent =
    metrics.actualBoundingBoxAscent > 0
      ? metrics.actualBoundingBoxAscent
      : px * 0.72
  const descent =
    metrics.actualBoundingBoxDescent > 0
      ? metrics.actualBoundingBoxDescent
      : px * 0.22
  ctx.restore()
  const box = { w: metrics.width, h: ascent + descent }
  labelMeasureCache.set(key, box)
  return box
}

export function canvasLabelFitsInsideDisk(
  w: number,
  h: number,
  r: number
): boolean {
  if (!(r > 0)) return false
  const hw = w / 2
  const hh = h / 2
  return hw * hw + hh * hh <= r * r * 0.96
}

/**
 * Whether `count` copies of a label of size `w`×`h`, laid side-by-side horizontally,
 * fit inscribed in a disk of radius `r` (same criterion as {@link canvasLabelFitsInsideDisk}).
 */
export function canvasLabelFitsInsideDiskHorizontalCount(
  w: number,
  h: number,
  r: number,
  count: number
): boolean {
  if (!(count > 0)) return false
  return canvasLabelFitsInsideDisk(w * count, h, r)
}

export function inflateCanvasLabelRect(
  r: CanvasBodyLabelRect,
  pad: number
): CanvasBodyLabelRect {
  return {
    left: r.left - pad,
    top: r.top - pad,
    right: r.right + pad,
    bottom: r.bottom + pad,
  }
}

export function canvasLabelRectsOverlap(
  a: CanvasBodyLabelRect,
  b: CanvasBodyLabelRect
): boolean {
  return !(
    a.right <= b.left ||
    b.right <= a.left ||
    a.bottom <= b.top ||
    b.bottom <= a.top
  )
}

export type BodyCircleLabelRectOptions = {
  /** When true, always place the label to the right of the disk (never centered inside). */
  forceOutside?: boolean
  /** Canvas font string; default {@link CANVAS_BODY_LABEL_FONT}. */
  font?: string
  /**
   * Keep the label inside a left-edge sliver when the disk center is off-screen.
   * If the text is wider than the sliver, it sits just to the right of the sliver.
   */
  sliverClamp?: SliverLabelClamp
  /** Left edge of the label, ignoring disk-relative placement. Used by stack columns. */
  fixedLeftX?: number
}

/** Visible sliver the oversized-star label must stay inside. */
export type SliverLabelClamp = {
  visibleLeft: number
  visibleRight: number
  outsideGap: number
  pad?: number
}

/**
 * Left edge of a left-aligned label that stays in the visible sliver.
 * When the text is wider than the sliver, the label starts just past `visibleRight`.
 */
export function sliverLabelLeft(
  textWidth: number,
  clamp: SliverLabelClamp
): number {
  const pad = clamp.pad ?? 8
  const innerLeft = clamp.visibleLeft + pad
  const innerRight = clamp.visibleRight - pad
  if (textWidth <= innerRight - innerLeft) return innerLeft
  return clamp.visibleRight + clamp.outsideGap
}

/**
 * Axis-aligned bounds for a body label drawn like {@link drawCanvasBodyLabel}:
 * centered in the disk when the text fits, otherwise to the right of the circle.
 */
export function bodyCircleLabelRect(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  bodyDiameterPx: number,
  opts?: BodyCircleLabelRectOptions
): CanvasBodyLabelRect {
  const r = bodyDiameterPx / 2
  const font = opts?.font ?? CANVAS_BODY_LABEL_FONT
  const { w, h } = measureCanvasLabelBox(ctx, text, font)
  if (opts?.fixedLeftX != null) {
    const left = opts.fixedLeftX
    return {
      left,
      top: cy - h / 2,
      right: left + w,
      bottom: cy + h / 2,
    }
  }
  if (opts?.sliverClamp) {
    const left = sliverLabelLeft(w, opts.sliverClamp)
    return {
      left,
      top: cy - h / 2,
      right: left + w,
      bottom: cy + h / 2,
    }
  }
  const inside =
    opts?.forceOutside !== true && canvasLabelFitsInsideDisk(w, h, r)
  if (inside) {
    return {
      left: cx - w / 2,
      top: cy - h / 2,
      right: cx + w / 2,
      bottom: cy + h / 2,
    }
  }
  const left = cx + r + CANVAS_BODY_LABEL_OUTSIDE_GAP_PX
  return {
    left,
    top: cy - h / 2,
    right: left + w,
    bottom: cy + h / 2,
  }
}

export type DrawCanvasBodyLabelOptions = {
  font?: string
  /** When true, always place the label to the right of the disk. */
  forceOutside?: boolean
  /** Same sliver rule as {@link bodyCircleLabelRect}. */
  sliverClamp?: SliverLabelClamp
  /** Left edge of the label, ignoring disk-relative placement. Used by stack columns. */
  fixedLeftX?: number
  /** Canvas that owns the label. Export theme applies only on an export stage. */
  stage?: HTMLCanvasElement | null
}

function labelPaintForCanvas(
  canvas: HTMLCanvasElement | OffscreenCanvas | null | undefined
): { fill: string; stroke: string } {
  const scoped = exportAppearanceForCanvas(
    canvas instanceof HTMLCanvasElement ? canvas : null
  )
  if (!scoped) return { fill: "#ffffff", stroke: "#000000" }
  return { fill: scoped.fontColor, stroke: scoped.labelStroke }
}

export function drawCanvasBodyLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  bodyRadiusPx: number,
  opts?: DrawCanvasBodyLabelOptions
): void {
  const font = opts?.font ?? CANVAS_BODY_LABEL_FONT
  ctx.save()
  ctx.font = font
  const { w, h } = measureCanvasLabelBox(ctx, text, font)
  const fixedLeftX = opts?.fixedLeftX
  const sliverClamp = fixedLeftX == null ? opts?.sliverClamp : undefined
  const inside =
    fixedLeftX == null &&
    !sliverClamp &&
    opts?.forceOutside !== true &&
    canvasLabelFitsInsideDisk(w, h, bodyRadiusPx)

  ctx.lineJoin = "round"
  ctx.lineCap = "round"
  ctx.miterLimit = 2
  ctx.lineWidth = CANVAS_BODY_LABEL_STROKE_WIDTH
  const paint = labelPaintForCanvas(opts?.stage ?? ctx.canvas)
  const fill = paint.fill
  ctx.strokeStyle = paint.stroke || exportLabelStroke(fill)
  ctx.fillStyle = fill
  ctx.textBaseline = "middle"

  if (fixedLeftX != null) {
    ctx.textAlign = "left"
    ctx.strokeText(text, fixedLeftX, cy)
    ctx.fillText(text, fixedLeftX, cy)
  } else if (sliverClamp) {
    ctx.textAlign = "left"
    const x = sliverLabelLeft(w, sliverClamp)
    ctx.strokeText(text, x, cy)
    ctx.fillText(text, x, cy)
  } else if (inside) {
    ctx.textAlign = "center"
    ctx.strokeText(text, cx, cy)
    ctx.fillText(text, cx, cy)
  } else {
    ctx.textAlign = "left"
    const x = cx + bodyRadiusPx + CANVAS_BODY_LABEL_OUTSIDE_GAP_PX
    ctx.strokeText(text, x, cy)
    ctx.fillText(text, x, cy)
  }
  ctx.restore()
}

const MAX_LABEL_SPRITE_BYTES = 8 * 1024 * 1024
const LABEL_SPRITE_PAD = CANVAS_BODY_LABEL_STROKE_WIDTH + 1

type LabelBitmap = HTMLCanvasElement | OffscreenCanvas

export type CanvasLabelSprite = {
  canvas: LabelBitmap
  cssWidth: number
  cssHeight: number
  textWidth: number
  textHeight: number
  pad: number
}

function createLabelBitmap(width: number, height: number): LabelBitmap {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height)
  }
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}

let sharedMeasureBitmap: LabelBitmap | null = null

function sharedMeasureContext(): CanvasRenderingContext2D | null {
  if (!sharedMeasureBitmap) sharedMeasureBitmap = createLabelBitmap(1, 1)
  return sharedMeasureBitmap.getContext("2d") as CanvasRenderingContext2D | null
}

/**
 * Black-stroked white label bitmaps, one per font, device pixel ratio, and
 * string. Later frames blit the bitmap instead of stroking text again.
 */
export class CanvasLabelSpriteCache {
  private readonly sprites = new Map<string, CanvasLabelSprite>()
  private readonly order: string[] = []
  private bytes = 0
  private inkFill = "#ffffff"
  private inkStroke = "#000000"

  constructor() {
    labelSpriteCaches.add(this)
  }

  setInk(fill: string, stroke: string): void {
    if (this.inkFill === fill && this.inkStroke === stroke) return
    this.inkFill = fill
    this.inkStroke = stroke
    this.clear()
  }

  clear(): void {
    this.sprites.clear()
    this.order.length = 0
    this.bytes = 0
  }

  dispose(): void {
    this.clear()
    labelSpriteCaches.delete(this)
  }

  get(font: string, dpr: number, text: string): CanvasLabelSprite {
    const fill = this.inkFill
    const stroke = this.inkStroke
    const key = `${font}\0${dpr}\0${fill}\0${stroke}\0${text}`
    const existing = this.sprites.get(key)
    if (existing) {
      this.touch(key)
      return existing
    }

    const measureCtx = sharedMeasureContext()
    if (!measureCtx) {
      throw new Error("2D canvas is unavailable")
    }
    const { w, h } = measureCanvasLabelBox(measureCtx, text, font)
    const pad = LABEL_SPRITE_PAD
    const cssWidth = Math.max(1, Math.ceil(w + pad * 2))
    const cssHeight = Math.max(1, Math.ceil(h + pad * 2))
    const dprSafe = dpr > 0 && Number.isFinite(dpr) ? dpr : 1
    const bitmap = createLabelBitmap(
      Math.max(1, Math.round(cssWidth * dprSafe)),
      Math.max(1, Math.round(cssHeight * dprSafe))
    )
    const ctx = bitmap.getContext("2d")
    if (ctx) {
      ctx.setTransform(dprSafe, 0, 0, dprSafe, 0, 0)
      ctx.font = font
      ctx.lineJoin = "round"
      ctx.lineCap = "round"
      ctx.miterLimit = 2
      ctx.lineWidth = CANVAS_BODY_LABEL_STROKE_WIDTH
      ctx.strokeStyle = stroke
      ctx.fillStyle = fill
      ctx.textBaseline = "middle"
      ctx.textAlign = "left"
      const y = cssHeight / 2
      ctx.strokeText(text, pad, y)
      ctx.fillText(text, pad, y)
    }

    const sprite: CanvasLabelSprite = {
      canvas: bitmap,
      cssWidth,
      cssHeight,
      textWidth: w,
      textHeight: h,
      pad,
    }
    this.sprites.set(key, sprite)
    this.order.push(key)
    this.bytes += bitmap.width * bitmap.height * 4
    this.evictOverflow()
    return sprite
  }

  private touch(key: string): void {
    const index = this.order.indexOf(key)
    if (index < 0 || index === this.order.length - 1) return
    this.order.splice(index, 1)
    this.order.push(key)
  }

  private evictOverflow(): void {
    while (this.order.length > 1 && this.bytes > MAX_LABEL_SPRITE_BYTES) {
      const oldest = this.order.shift()
      if (!oldest) break
      const sprite = this.sprites.get(oldest)
      this.sprites.delete(oldest)
      if (sprite) {
        this.bytes -= sprite.canvas.width * sprite.canvas.height * 4
      }
    }
  }
}

/**
 * Draws a cached label in the same place as {@link drawCanvasBodyLabel}.
 * Skips the blit when the label sits fully outside the viewport.
 */
export function drawCachedCanvasBodyLabel(
  ctx: CanvasRenderingContext2D,
  cache: CanvasLabelSpriteCache,
  text: string,
  cx: number,
  cy: number,
  bodyRadiusPx: number,
  dpr: number,
  viewportW: number,
  viewportH: number,
  opts?: DrawCanvasBodyLabelOptions
): void {
  const font = opts?.font ?? CANVAS_BODY_LABEL_FONT
  const sprite = cache.get(font, dpr, text)
  const fixedLeftX = opts?.fixedLeftX
  const sliverClamp = fixedLeftX == null ? opts?.sliverClamp : undefined
  const inside =
    fixedLeftX == null &&
    !sliverClamp &&
    opts?.forceOutside !== true &&
    canvasLabelFitsInsideDisk(sprite.textWidth, sprite.textHeight, bodyRadiusPx)

  let textX: number
  if (fixedLeftX != null) {
    textX = fixedLeftX
  } else if (sliverClamp) {
    textX = sliverLabelLeft(sprite.textWidth, sliverClamp)
  } else if (inside) {
    textX = cx - sprite.textWidth / 2
  } else {
    textX = cx + bodyRadiusPx + CANVAS_BODY_LABEL_OUTSIDE_GAP_PX
  }

  const dx = textX - sprite.pad
  const dy = cy - sprite.cssHeight / 2
  if (
    dx + sprite.cssWidth <= 0 ||
    dy + sprite.cssHeight <= 0 ||
    dx >= viewportW ||
    dy >= viewportH
  ) {
    return
  }
  ctx.drawImage(sprite.canvas, dx, dy, sprite.cssWidth, sprite.cssHeight)
}
