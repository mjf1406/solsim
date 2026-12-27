import { getExportPixelRatio } from "@/lib/export/export-dpr"
import { diskSrcKeepsRoundClip } from "@/lib/solar-system/placeholders"

/** Largest full-disk bitmap. Bigger disks use a screen-resolution visible slice. */
export const MAX_DISK_SPRITE_PX = 1024

/** During export, allow sharper full-disk sprites for high output resolutions. */
export function maxDiskSpritePx(): number {
  return getExportPixelRatio() != null
    ? MAX_DISK_SPRITE_PX * 4
    : MAX_DISK_SPRITE_PX
}

/**
 * Longest edge of a visible-slice bitmap, in device pixels.
 * 4096 covers a Chromebook viewport at 1:1, including a 2x display.
 */
export const MAX_DISK_SLICE_PX = 4096

/**
 * Drag distance that reuses one slice bitmap.
 * The slice is padded to this grid so a small move does not redraw the SVG.
 */
export const DISK_SLICE_GRID_PX = 128

/** About 48 MB of RGBA pixels, enough for one sharp sun slice plus small disks. */
const MAX_SPRITE_BYTES = 48 * 1024 * 1024

const DISK_SPRITE_BUCKETS = [32, 64, 128, 256, 512, 1024, 2048, 4096] as const

export type SpriteCanvas = HTMLCanvasElement | OffscreenCanvas

export type DiskBlitRect = {
  sx: number
  sy: number
  sw: number
  sh: number
  dx: number
  dy: number
  dw: number
  dh: number
}

/** Visible window of a disk that is larger than the full-sprite buckets. */
export type DiskSliceWindow = {
  /** Disk-local CSS rect that is baked, including grid padding. */
  bakeL: number
  bakeT: number
  bakeR: number
  bakeB: number
  /** Disk-local CSS rect that intersects the viewport. */
  visL: number
  visT: number
  visR: number
  visB: number
  /** Viewport destination of the visible rect, in CSS pixels. */
  dx: number
  dy: number
  dw: number
  dh: number
}

/**
 * Smallest power-of-two sprite that covers `physicalDiameterPx` device pixels.
 * Diameters above {@link MAX_DISK_SPRITE_PX} still use that max bucket.
 */
export function pickSpriteBucketSize(physicalDiameterPx: number): number {
  const need = Number.isFinite(physicalDiameterPx)
    ? Math.ceil(physicalDiameterPx)
    : 1
  const cap = maxDiskSpritePx()
  for (const bucket of DISK_SPRITE_BUCKETS) {
    if (bucket > cap) break
    if (need <= bucket) return bucket
  }
  return cap
}

/**
 * Maps the part of a square disk sprite that intersects the viewport to a
 * 9-argument `drawImage` call. Returns null when the disk is fully off-screen.
 * `spriteSize` is the bitmap's width and height in pixels. `diameterPx`,
 * `cx`, `cy`, and the viewport are CSS pixels.
 */
export function computeVisibleDiskBlit(
  cx: number,
  cy: number,
  diameterPx: number,
  spriteSize: number,
  viewportW: number,
  viewportH: number
): DiskBlitRect | null {
  if (
    !(diameterPx > 0) ||
    !(spriteSize > 0) ||
    !(viewportW > 0) ||
    !(viewportH > 0)
  ) {
    return null
  }

  const left = cx - diameterPx / 2
  const top = cy - diameterPx / 2
  const right = left + diameterPx
  const bottom = top + diameterPx
  const visLeft = Math.max(left, 0)
  const visTop = Math.max(top, 0)
  const visRight = Math.min(right, viewportW)
  const visBottom = Math.min(bottom, viewportH)
  if (visRight <= visLeft || visBottom <= visTop) return null

  const scale = spriteSize / diameterPx
  return {
    sx: (visLeft - left) * scale,
    sy: (visTop - top) * scale,
    sw: (visRight - visLeft) * scale,
    sh: (visBottom - visTop) * scale,
    dx: visLeft,
    dy: visTop,
    dw: visRight - visLeft,
    dh: visBottom - visTop,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function snapEdge(value: number, grid: number, mode: "down" | "up"): number {
  if (!(grid > 0)) return value
  const steps = value / grid
  const snapped = mode === "down" ? Math.floor(steps) : Math.ceil(steps)
  return snapped * grid
}

/**
 * Screen-resolution window for a disk that is too big for a full sprite.
 * The baked rect is padded to a grid so a short drag reuses the bitmap.
 * Padding is dropped when it would force the slice below 1 device pixel
 * per CSS pixel. Returns null when the disk misses the viewport.
 */
export function computeOversizedDiskSlice(
  cx: number,
  cy: number,
  diameterPx: number,
  viewportW: number,
  viewportH: number,
  dpr: number,
  gridPx: number = DISK_SLICE_GRID_PX,
  maxSlicePx: number = MAX_DISK_SLICE_PX
): DiskSliceWindow | null {
  if (!(diameterPx > 0) || !(viewportW > 0) || !(viewportH > 0)) return null
  const safeDpr = dpr > 0 && Number.isFinite(dpr) ? dpr : 1
  const diskL = cx - diameterPx / 2
  const diskT = cy - diameterPx / 2
  const visLeft = Math.max(diskL, 0)
  const visTop = Math.max(diskT, 0)
  const visRight = Math.min(diskL + diameterPx, viewportW)
  const visBottom = Math.min(diskT + diameterPx, viewportH)
  if (visRight <= visLeft || visBottom <= visTop) return null

  const visL = visLeft - diskL
  const visT = visTop - diskT
  const visR = visRight - diskL
  const visB = visBottom - diskT
  const maxCss = maxSlicePx / safeDpr
  const padX = Math.min(gridPx, Math.max(0, maxCss - (visR - visL)) / 2)
  const padY = Math.min(gridPx, Math.max(0, maxCss - (visB - visT)) / 2)

  let bakeL = clamp(snapEdge(visL - padX, gridPx, "down"), 0, diameterPx)
  let bakeT = clamp(snapEdge(visT - padY, gridPx, "down"), 0, diameterPx)
  let bakeR = clamp(snapEdge(visR + padX, gridPx, "up"), 0, diameterPx)
  let bakeB = clamp(snapEdge(visB + padY, gridPx, "up"), 0, diameterPx)
  const snappedCovers =
    bakeL <= visL && bakeT <= visT && bakeR >= visR && bakeB >= visB
  const snappedFits = bakeR - bakeL <= maxCss && bakeB - bakeT <= maxCss
  if (!snappedCovers || !snappedFits) {
    bakeL = visL
    bakeT = visT
    bakeR = visR
    bakeB = visB
  }
  if (bakeR <= bakeL || bakeB <= bakeT) return null

  return {
    bakeL,
    bakeT,
    bakeR,
    bakeB,
    visL,
    visT,
    visR,
    visB,
    dx: visLeft,
    dy: visTop,
    dw: visRight - visLeft,
    dh: visBottom - visTop,
  }
}

/** Device-pixel size of a slice. Stays at `dpr` until the slice hits the cap. */
export function diskSlicePixelSize(
  bakeW: number,
  bakeH: number,
  dpr: number,
  maxSlicePx: number = MAX_DISK_SLICE_PX
): { width: number; height: number; pixelScale: number } {
  const safeDpr = dpr > 0 && Number.isFinite(dpr) ? dpr : 1
  if (!(bakeW > 0) || !(bakeH > 0) || !(maxSlicePx > 0)) {
    return { width: 1, height: 1, pixelScale: safeDpr }
  }
  const fit = Math.min(
    1,
    maxSlicePx / (bakeW * safeDpr),
    maxSlicePx / (bakeH * safeDpr)
  )
  const pixelScale = safeDpr * fit
  return {
    width: Math.max(1, Math.round(bakeW * pixelScale)),
    height: Math.max(1, Math.round(bakeH * pixelScale)),
    pixelScale,
  }
}

/** 9-argument drawImage rect for the visible part of a baked slice. */
export function sliceBlitRect(
  window: DiskSliceWindow,
  pixelScale: number
): DiskBlitRect {
  return {
    sx: (window.visL - window.bakeL) * pixelScale,
    sy: (window.visT - window.bakeT) * pixelScale,
    sw: (window.visR - window.visL) * pixelScale,
    sh: (window.visB - window.visT) * pixelScale,
    dx: window.dx,
    dy: window.dy,
    dw: window.dw,
    dh: window.dh,
  }
}

/** Centered square crop of a disk bitmap. */
export type DiskSourceCrop = {
  sx: number
  sy: number
  sSize: number
}

/**
 * Centered square of a source bitmap.
 * A 300×150 image, the SVG default size, maps to the middle 150×150 square
 * so a letterboxed disk is not stretched into an oval.
 */
export function centeredSquareSourceCrop(
  width: number,
  height: number
): DiskSourceCrop | null {
  if (!(width > 0) || !(height > 0)) return null
  const sSize = Math.min(width, height)
  return {
    sx: (width - sSize) / 2,
    sy: (height - sSize) / 2,
    sSize,
  }
}

function diskSourceSize(
  image: CanvasImageSource
): { width: number; height: number } | null {
  if (
    typeof HTMLImageElement !== "undefined" &&
    image instanceof HTMLImageElement
  ) {
    const width = image.naturalWidth || image.width
    const height = image.naturalHeight || image.height
    if (width > 0 && height > 0) return { width, height }
    return null
  }
  if (
    "width" in image &&
    "height" in image &&
    typeof image.width === "number" &&
    typeof image.height === "number" &&
    image.width > 0 &&
    image.height > 0
  ) {
    return { width: image.width, height: image.height }
  }
  return null
}

function diskSourceCrop(image: CanvasImageSource): DiskSourceCrop | null {
  const size = diskSourceSize(image)
  if (!size) return null
  return centeredSquareSourceCrop(size.width, size.height)
}

function createSpriteCanvas(width: number, height: number): SpriteCanvas {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height)
  }
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}

function spriteCanvasContext(
  canvas: SpriteCanvas
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null {
  return canvas.getContext("2d")
}

/** Opaque pixel bounds of a rasterized disk. */
export type DiskPaintBounds = {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

/**
 * Source rect of the painted disk inside a raster.
 * Letterboxed or stretched disks use the opaque bounds so a later square
 * blit restores a circle. A disk that already fills a square canvas keeps
 * the full bitmap.
 */
export function diskPaintSourceRect(
  canvasW: number,
  canvasH: number,
  bounds: DiskPaintBounds | null
): { sx: number; sy: number; sw: number; sh: number } | null {
  if (!(canvasW > 0) || !(canvasH > 0)) return null
  if (bounds) {
    const sw = bounds.maxX - bounds.minX + 1
    const sh = bounds.maxY - bounds.minY + 1
    if (sw > 0 && sh > 0) {
      const aspect = sw / sh
      const squarePaint = Math.abs(aspect - 1) <= 0.05
      const fillsCanvas = sw >= canvasW * 0.9 && sh >= canvasH * 0.9
      if (squarePaint && !fillsCanvas) {
        return { sx: bounds.minX, sy: bounds.minY, sw, sh }
      }
      const tallOval = aspect < 0.95
      const insetX = bounds.minX > 1 && bounds.maxX < canvasW - 2
      if (canvasW === canvasH && tallOval && insetX) {
        return { sx: bounds.minX, sy: bounds.minY, sw, sh }
      }
    }
  }
  const crop = centeredSquareSourceCrop(canvasW, canvasH)
  if (!crop) return null
  return { sx: crop.sx, sy: crop.sy, sw: crop.sSize, sh: crop.sSize }
}

function diskPaintBounds(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  width: number,
  height: number
): DiskPaintBounds | null {
  let data: ImageData
  try {
    data = ctx.getImageData(0, 0, width, height)
  } catch {
    return null
  }
  const pixels = data.data
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] > 16) {
        if (x < minX) minX = x
        if (y < minY) minY = y
        if (x > maxX) maxX = x
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  return { minX, minY, maxX, maxY }
}

function squareFromPaintedDisk(
  raster: SpriteCanvas,
  rasterCtx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
): SpriteCanvas | null {
  const rect = diskPaintSourceRect(
    raster.width,
    raster.height,
    diskPaintBounds(rasterCtx, raster.width, raster.height)
  )
  if (!rect) return null
  const side = Math.max(rect.sw, rect.sh)
  if (
    rect.sx === 0 &&
    rect.sy === 0 &&
    rect.sw === raster.width &&
    rect.sh === raster.height &&
    raster.width === raster.height
  ) {
    return raster
  }
  const square = createSpriteCanvas(side, side)
  const squareCtx = spriteCanvasContext(square)
  if (!squareCtx) return null
  squareCtx.drawImage(
    raster,
    rect.sx,
    rect.sy,
    rect.sw,
    rect.sh,
    0,
    0,
    side,
    side
  )
  return square
}

/**
 * Rasterizes a disk source onto a square bitmap.
 * The SVG is painted at its intrinsic size with no destination scaling, then
 * the painted disk is cropped or unsquashed into a square. Sprite baking
 * draws from that bitmap instead of the live SVG.
 */
export function rasterizeDiskSource(
  image: CanvasImageSource
): SpriteCanvas | null {
  const size = diskSourceSize(image)
  if (!size) return null

  const raster = createSpriteCanvas(size.width, size.height)
  const rasterCtx = spriteCanvasContext(raster)
  if (!rasterCtx) return null
  rasterCtx.drawImage(image, 0, 0)
  return squareFromPaintedDisk(raster, rasterCtx)
}

/**
 * Draws a square disk bitmap into a square dest.
 * Falls back to cropping the live source when rasterizing is unavailable.
 */
function drawDiskSource(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  image: CanvasImageSource,
  dx: number,
  dy: number,
  dSize: number
): void {
  const size = diskSourceSize(image)
  if (size && size.width === size.height) {
    ctx.drawImage(image, dx, dy, dSize, dSize)
    return
  }
  const crop = diskSourceCrop(image)
  if (crop) {
    ctx.drawImage(
      image,
      crop.sx,
      crop.sy,
      crop.sSize,
      crop.sSize,
      dx,
      dy,
      dSize,
      dSize
    )
    return
  }
  ctx.drawImage(image, dx, dy, dSize, dSize)
}

/**
 * One circular bitmap per image URL and bucket size. Drawing the bitmap
 * skips clipping and re-rasterizing the source SVG on later frames.
 */
export class DiskSpriteCache {
  private readonly sprites = new Map<string, SpriteCanvas>()
  private readonly sources = new Map<string, SpriteCanvas>()
  private readonly order: string[] = []
  private bytes = 0

  get(src: string, bucketSize: number, image: CanvasImageSource): SpriteCanvas {
    const key = `${bucketSize}\0${src}`
    const existing = this.sprites.get(key)
    if (existing) {
      this.touch(key)
      return existing
    }

    const canvas = createSpriteCanvas(bucketSize, bucketSize)
    const ctx = canvas.getContext("2d")
    if (ctx) {
      if (diskSrcKeepsRoundClip(src)) {
        ctx.beginPath()
        ctx.arc(bucketSize / 2, bucketSize / 2, bucketSize / 2, 0, Math.PI * 2)
        ctx.clip()
      }
      drawDiskSource(ctx, this.squareSource(src, image), 0, 0, bucketSize)
    }

    this.sprites.set(key, canvas)
    this.order.push(key)
    this.bytes += bucketSize * bucketSize * 4
    this.evictOverflow()
    return canvas
  }

  /**
   * Rasterizes the visible part of an oversized disk at screen resolution.
   * The full SVG is drawn once per slice key, then later frames blit it.
   */
  getOversizedSlice(
    src: string,
    image: CanvasImageSource,
    diameterPx: number,
    bakeL: number,
    bakeT: number,
    bakeR: number,
    bakeB: number,
    pixelWidth: number,
    pixelHeight: number,
    pixelScale: number
  ): SpriteCanvas {
    const key = [
      "slice",
      src,
      Math.round(diameterPx),
      Math.round(bakeL),
      Math.round(bakeT),
      Math.round(bakeR),
      Math.round(bakeB),
      pixelWidth,
      pixelHeight,
    ].join("\0")
    const existing = this.sprites.get(key)
    if (existing) {
      this.touch(key)
      return existing
    }

    const canvas = createSpriteCanvas(pixelWidth, pixelHeight)
    const ctx = canvas.getContext("2d")
    const bakeW = bakeR - bakeL
    const bakeH = bakeB - bakeT
    if (ctx && bakeW > 0 && bakeH > 0 && diameterPx > 0 && pixelScale > 0) {
      const centerX = (diameterPx / 2 - bakeL) * pixelScale
      const centerY = (diameterPx / 2 - bakeT) * pixelScale
      const radius = (diameterPx / 2) * pixelScale
      if (diskSrcKeepsRoundClip(src)) {
        ctx.beginPath()
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
        ctx.clip()
      }
      drawDiskSource(
        ctx,
        this.squareSource(src, image),
        -bakeL * pixelScale,
        -bakeT * pixelScale,
        diameterPx * pixelScale
      )
    }

    this.sprites.set(key, canvas)
    this.order.push(key)
    this.bytes += pixelWidth * pixelHeight * 4
    this.evictOverflow()
    return canvas
  }

  clear(): void {
    this.sprites.clear()
    this.sources.clear()
    this.order.length = 0
    this.bytes = 0
  }

  private squareSource(
    src: string,
    image: CanvasImageSource
  ): CanvasImageSource {
    const cached = this.sources.get(src)
    if (cached) return cached
    const square = rasterizeDiskSource(image)
    if (!square) return image
    this.sources.set(src, square)
    this.bytes += square.width * square.height * 4
    return square
  }

  private touch(key: string): void {
    const index = this.order.indexOf(key)
    if (index < 0 || index === this.order.length - 1) return
    this.order.splice(index, 1)
    this.order.push(key)
  }

  private evictOverflow(): void {
    while (this.order.length > 1 && this.bytes > MAX_SPRITE_BYTES) {
      const oldest = this.order.shift()
      if (!oldest) break
      const sprite = this.sprites.get(oldest)
      this.sprites.delete(oldest)
      if (sprite) this.bytes -= sprite.width * sprite.height * 4
    }
  }
}
