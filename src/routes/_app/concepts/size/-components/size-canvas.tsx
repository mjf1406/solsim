import {
  memo,
  startTransition,
  useCallback,
  useLayoutEffect,
  useRef,
  type PointerEvent,
} from "react"

import {
  exportAppearanceForCanvas,
  exportAppearanceForNode,
  subscribeExportAppearance,
} from "@/lib/export/export-appearance"
import { useExportStageAppearance } from "@/hooks/use-export-stage-appearance"
import {
  canvasBackingDpr,
  getExportPixelRatio,
  subscribeExportPixelRatio,
} from "@/lib/export/export-dpr"
import {
  bodyCircleLabelRect,
  CanvasLabelSpriteCache,
  CANVAS_BODY_LABEL_OUTSIDE_GAP_PX,
  type CanvasBodyLabelRect,
  clampAllDiskDragsInViewport,
  clampDragOffsetForLeftAnchoredDisk,
  canvasCullDiameterPx,
  computeOversizedDiskSlice,
  computeVisibleDiskBlit,
  type DiskDragClampEntry,
  diskSlicePixelSize,
  DiskSpriteCache,
  drawBodyRingsBehind,
  drawBodyRingsInFront,
  drawCachedCanvasBodyLabel,
  inflateCanvasLabelRect,
  leftSliverAnchorCenter,
  MAX_DISK_SPRITE_PX,
  measureCanvasLabelBox,
  OVERSIZED_DISK_VISIBLE_ARC_PX,
  pickSpriteBucketSize,
  shouldAnchorDiskOnLeft,
  sliceBlitRect,
  subscribeCanvasLabelFonts,
} from "@/lib/canvas"
import {
  computeSizeLayout,
  type SizeLayoutMode,
} from "@/lib/solar-system/size/size-layout"
import { Button } from "@/components/ui/button"
import { usePinchZoom } from "@/hooks/use-pinch-zoom"
import { usePointerDragDelta } from "@/hooks/use-pointer-drag-delta"
import {
  getCanvasLocalCssPoint,
  screenDeltaToLayoutCss,
} from "@/lib/pointer/canvas-client-xy"
import { ringSrcsForGlobeSrc } from "@/lib/solar-system/gas-giant-rings"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import {
  defaultSizeBodyDisplayFilter,
  filterSizeCanvasBodiesForDisplay,
  SIZE_BODY_KIND_ORDER,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import { cn } from "@/lib/utils"

import {
  formatMeasureRatioForLabel,
  measureRatioLabelPosition,
  visibleDiskCentersAlongTargetDiameter,
} from "./measure/measure-body-math"
import type {
  BodyMeasureOverlay,
  MeasureTargetHitBody,
} from "./measure/measure-types"
import {
  collectSizeCanvasBodies,
  moonReferenceDiameterKm,
  type SizeCanvasBody,
  type SizeCanvasLabelMode,
  type SizePageModel,
} from "../-data"

/**
 * Scale: parent supplies `pxPerKm`. The default (when no prop is provided) keeps
 * the legacy "Moon = 1 CSS px" behavior using `moonReferenceDiameterKm(model)`.
 * Body centers come from the layout preset and stay put while the scale changes;
 * only the radius changes around that point. A new layout runs when the preset,
 * viewport, or visible set changes, and when layoutEpoch bumps (Reset).
 * The Sun is special-cased outside Stack: when its diameter exceeds a fraction
 * of the viewport it is anchored off the left edge so only a sliver remains
 * visible. Drag offsets are clamped so a disk cannot be lost off-screen.
 *
 * Disks and labels are baked into bitmaps. Pointer moves coalesce to one paint
 * per frame. The selection pulse blits that static frame and redraws only the ring.
 */

/** Matches page backdrop `#020617`; canvas clears each frame to this flat fill. */
const SPACE_FLAT_FILL = "#020617"

/** Caps backing-store pixels. Above this, disks are soft rather than 3x canvases. */
const MAX_CANVAS_DPR = 2

const imageCache = new Map<string, Promise<HTMLImageElement>>()

function loadImage(src: string): Promise<HTMLImageElement> {
  let pending = imageCache.get(src)
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => {
        imageCache.delete(src)
        reject(new Error(`Failed to load ${src}`))
      }
      img.decoding = "async"
      img.src = src
    })
    imageCache.set(src, pending)
  }
  return pending
}

function canvasDpr(): number {
  return canvasBackingDpr(MAX_CANVAS_DPR)
}

function diskMeetsViewport(
  cx: number,
  cy: number,
  diameterPx: number,
  viewportW: number,
  viewportH: number
): boolean {
  const radius = diameterPx / 2
  return (
    cx + radius > 0 &&
    cy + radius > 0 &&
    cx - radius < viewportW &&
    cy - radius < viewportH
  )
}

function drawBody(
  ctx: CanvasRenderingContext2D,
  sprites: DiskSpriteCache,
  image: HTMLImageElement | null | undefined,
  src: string,
  cx: number,
  cy: number,
  diameterPx: number,
  dpr: number,
  viewportW: number,
  viewportH: number,
  images: Map<string, HTMLImageElement | null>
): void {
  if (!(diameterPx >= 1)) return
  const cullDiameterPx = canvasCullDiameterPx(src, diameterPx)
  if (!diskMeetsViewport(cx, cy, cullDiameterPx, viewportW, viewportH)) return
  drawBodyRingsBehind(
    ctx,
    src,
    images,
    cx,
    cy,
    diameterPx,
    viewportW,
    viewportH
  )
  if (!image) {
    const radius = diameterPx / 2
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fillStyle = "rgba(128, 128, 128, 0.45)"
    ctx.fill()
    drawBodyRingsInFront(
      ctx,
      src,
      images,
      cx,
      cy,
      diameterPx,
      viewportW,
      viewportH
    )
    return
  }

  const physical = diameterPx * dpr
  const spriteCap =
    getExportPixelRatio() != null ? MAX_DISK_SPRITE_PX * 4 : MAX_DISK_SPRITE_PX
  if (physical > spriteCap) {
    drawOversizedBody(
      ctx,
      sprites,
      image,
      src,
      cx,
      cy,
      diameterPx,
      dpr,
      viewportW,
      viewportH
    )
    drawBodyRingsInFront(
      ctx,
      src,
      images,
      cx,
      cy,
      diameterPx,
      viewportW,
      viewportH
    )
    return
  }

  const bucket = pickSpriteBucketSize(physical)
  const sprite = sprites.get(src, bucket, image)
  const blit = computeVisibleDiskBlit(
    cx,
    cy,
    diameterPx,
    sprite.width,
    viewportW,
    viewportH
  )
  if (blit) {
    ctx.drawImage(
      sprite,
      blit.sx,
      blit.sy,
      blit.sw,
      blit.sh,
      blit.dx,
      blit.dy,
      blit.dw,
      blit.dh
    )
  }
  drawBodyRingsInFront(
    ctx,
    src,
    images,
    cx,
    cy,
    diameterPx,
    viewportW,
    viewportH
  )
}

function drawOversizedBody(
  ctx: CanvasRenderingContext2D,
  sprites: DiskSpriteCache,
  image: CanvasImageSource,
  src: string,
  cx: number,
  cy: number,
  diameterPx: number,
  dpr: number,
  viewportW: number,
  viewportH: number
): void {
  const slice = computeOversizedDiskSlice(
    cx,
    cy,
    diameterPx,
    viewportW,
    viewportH,
    dpr
  )
  if (!slice) return
  const pixels = diskSlicePixelSize(
    slice.bakeR - slice.bakeL,
    slice.bakeB - slice.bakeT,
    dpr
  )
  const sliceSprite = sprites.getOversizedSlice(
    src,
    image,
    diameterPx,
    slice.bakeL,
    slice.bakeT,
    slice.bakeR,
    slice.bakeB,
    pixels.width,
    pixels.height,
    pixels.pixelScale
  )
  const sliceBlit = sliceBlitRect(slice, pixels.pixelScale)
  ctx.drawImage(
    sliceSprite,
    sliceBlit.sx,
    sliceBlit.sy,
    sliceBlit.sw,
    sliceBlit.sh,
    sliceBlit.dx,
    sliceBlit.dy,
    sliceBlit.dw,
    sliceBlit.dh
  )
}

/** Ring outside the body disk. Layered strokes stand in for a shadow blur. */
function drawSelectionIndicator(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bodyRadiusPx: number,
  reducedMotion: boolean
): void {
  const radius = bodyRadiusPx
  if (!(radius > 0)) return
  const t = reducedMotion ? 0 : performance.now() / 280
  const pulse = reducedMotion ? 0 : (Math.sin(t) + 1) / 2

  const basePad = Math.max(2.5, Math.min(10, radius * 0.14))
  const pad = basePad * (1 + 0.2 * pulse)
  const ringR = radius + pad
  const lineWInner =
    Math.max(1.5, Math.min(4, radius * 0.1 + 1)) * (0.88 + 0.42 * pulse)
  const outerR = ringR + (3 + 9 * pulse) * (0.5 + Math.min(radius * 0.02, 0.5))
  const haloR = outerR + 4 + 6 * pulse

  ctx.beginPath()
  ctx.arc(cx, cy, haloR, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.08 + 0.12 * pulse})`
  ctx.lineWidth = 6 + 4 * pulse
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.16 + 0.24 * pulse})`
  ctx.lineWidth = 2 + 3.5 * pulse
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.72 + 0.23 * pulse})`
  ctx.lineWidth = lineWInner
  ctx.stroke()
}

function shakeOffsetForReject(
  nowMs: number,
  shakeEndMs: number,
  seed: number
): { dx: number; dy: number } {
  if (nowMs >= shakeEndMs) return { dx: 0, dy: 0 }
  const duration = 520
  const t = Math.max(0, (shakeEndMs - nowMs) / duration)
  const amp = Math.max(2.5, 8 * Math.min(1, t * 1.4))
  const phase = nowMs * 0.022 + seed * 1.7
  return {
    dx: Math.sin(phase * 1.9) * amp,
    dy: Math.cos(phase * 1.4) * amp * 0.65,
  }
}

function drawRejectXMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bodyRadiusPx: number
): void {
  const radius = bodyRadiusPx
  if (!(radius > 0)) return
  const inset = radius * 0.38
  ctx.save()
  ctx.strokeStyle = "rgba(248, 113, 113, 0.92)"
  ctx.lineWidth = Math.max(2, Math.min(5, radius * 0.12))
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.moveTo(cx - radius + inset, cy - radius + inset)
  ctx.lineTo(cx + radius - inset, cy + radius - inset)
  ctx.moveTo(cx + radius - inset, cy - radius + inset)
  ctx.lineTo(cx - radius + inset, cy + radius - inset)
  ctx.stroke()
  ctx.restore()
}

/** Minimum gap from viewport edges for body disks; left/right add app sidebar overlap below. */
const SIZE_CANVAS_BASE_INSET_PX = 14

/** Padding from canvas edges (CSS px); left/right include offcanvas sidebar overlap with the fixed canvas. */
type CanvasViewportInset = {
  top: number
  right: number
  bottom: number
  left: number
}

function uniformCanvasInset(all: number): CanvasViewportInset {
  return { top: all, right: all, bottom: all, left: all }
}

const SIDEBAR_SLOT_SELECTOR =
  '[data-slot="sidebar-container"], [data-slot="sidebar"][data-mobile="true"]'

/** Horizontal overlap between `canvasRect` and sidebar panels (fixed full-view canvas vs offcanvas sidebars). */
function measureSidebarOverlapCssPx(canvasRect: DOMRect): {
  left: number
  right: number
} {
  let left = 0
  let right = 0
  if (canvasRect.width <= 0 || canvasRect.height <= 0) {
    return { left: 0, right: 0 }
  }

  const nodes = document.querySelectorAll<HTMLElement>(SIDEBAR_SLOT_SELECTOR)
  for (const el of nodes) {
    const panelRect = el.getBoundingClientRect()
    if (panelRect.width < 2 || panelRect.height < 2) continue

    const iy0 = Math.max(canvasRect.top, panelRect.top)
    const iy1 = Math.min(canvasRect.bottom, panelRect.bottom)
    if (iy1 - iy0 < 24) continue

    const ix0 = Math.max(canvasRect.left, panelRect.left)
    const ix1 = Math.min(canvasRect.right, panelRect.right)
    if (ix1 <= ix0) continue

    const sideAttr = el.getAttribute("data-side")
    if (sideAttr === "left") {
      left = Math.max(left, ix1 - canvasRect.left)
    } else if (sideAttr === "right") {
      right = Math.max(right, canvasRect.right - ix0)
    } else {
      const panelMid = (panelRect.left + panelRect.right) / 2
      const canvasMid = (canvasRect.left + canvasRect.right) / 2
      if (panelMid < canvasMid) {
        left = Math.max(left, ix1 - canvasRect.left)
      } else {
        right = Math.max(right, canvasRect.right - ix0)
      }
    }
  }

  return { left, right }
}

type LayoutEntry = SizeCanvasBody & {
  src: string
  diameterPx: number
  hostCanvasId: string | null
}

type HitLayoutSnapshot = {
  entries: Array<{ canvasId: string; diameterPx: number }>
  posById: Map<string, { cx: number; cy: number }>
  /** Label bounds in CSS px when drawn; inflated slightly for hit targets. */
  labelRectById: Map<string, CanvasBodyLabelRect>
}

function pointInLabelHitRect(
  x: number,
  y: number,
  rect: CanvasBodyLabelRect
): boolean {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
}

/** Topmost body id under CSS pixel (x,y), or null (same stacking as pointer down). */
function hitTestBodyIdAt(
  snap: HitLayoutSnapshot,
  x: number,
  y: number,
  labelMode: SizeCanvasLabelMode,
  selectedBodyId: string | null
): string | null {
  for (let i = snap.entries.length - 1; i >= 0; i--) {
    const entry = snap.entries[i]
    if (!entry || entry.diameterPx < 1) continue
    const pos = snap.posById.get(entry.canvasId)
    if (!pos) continue
    const id = entry.canvasId
    if (shouldDrawBodyLabel(labelMode, selectedBodyId, id)) {
      const labelRect = snap.labelRectById.get(id)
      if (labelRect && pointInLabelHitRect(x, y, labelRect)) return id
    }
    const radius = entry.diameterPx / 2
    const dx = x - pos.cx
    const dy = y - pos.cy
    if (dx * dx + dy * dy <= radius * radius) return id
  }
  return null
}

function shouldDrawBodyLabel(
  labelMode: SizeCanvasLabelMode,
  selectedBodyId: string | null,
  bodyId: string
): boolean {
  if (labelMode === "off") return false
  if (labelMode === "on") return true
  return selectedBodyId != null && bodyId === selectedBodyId
}

type LabelExtra = {
  labelDy: number
  forceLabelOutside: boolean
  /** Left edge of a stack-mode label column. Unset for other layouts. */
  labelX?: number
}

const MEASURE_RATIO_FONT = "600 14px ui-sans-serif, system-ui, sans-serif"

function measureBottomHudOverlapCssPx(canvasRect: DOMRect): number {
  const hud = document.querySelector('[data-slot="canvas-bottom-hud"]')
  if (!(hud instanceof HTMLElement)) return 0
  const hudRect = hud.getBoundingClientRect()
  if (hudRect.height < 2 || hudRect.width < 2) return 0
  const overlapTop = Math.max(canvasRect.top, hudRect.top)
  const overlapBottom = Math.min(canvasRect.bottom, hudRect.bottom)
  return Math.max(0, overlapBottom - overlapTop)
}

const NO_DRAG = { x: 0, y: 0 }

/**
 * Places every visible body from the frozen layout, then applies drag.
 * Oversized stars use the left sliver unless the layout mode says not to.
 * A moon follows its host's drag. The final center always intersects the viewport.
 * Reuses `posById` objects so a drag frame does not allocate a point per body.
 */
function resolveLayoutPositions(
  entries: LayoutEntry[],
  wCss: number,
  hCss: number,
  inset: CanvasViewportInset,
  dragOffsetById: Map<string, { x: number; y: number }>,
  frozenCenterById: Map<string, { cx: number; cy: number }>,
  anchorOversizedStars: boolean,
  posById: Map<string, { cx: number; cy: number }>,
  seen: Set<string>
): Map<string, { cx: number; cy: number }> {
  seen.clear()
  for (const entry of entries) {
    if (entry.diameterPx < 1) continue

    let baseCx = wCss / 2
    let baseCy = hCss / 2
    const frozen = frozenCenterById.get(entry.canvasId)
    if (frozen) {
      baseCx = frozen.cx
      baseCy = frozen.cy
    }

    if (
      anchorOversizedStars &&
      entry.kind === "star" &&
      shouldAnchorDiskOnLeft(entry.diameterPx, wCss, hCss)
    ) {
      const anchor = leftSliverAnchorCenter(
        entry.diameterPx,
        hCss,
        OVERSIZED_DISK_VISIBLE_ARC_PX,
        inset.left
      )
      baseCx = anchor.cx
      baseCy = anchor.cy
    }

    const own = dragOffsetById.get(entry.canvasId) ?? NO_DRAG
    let dx = own.x
    let dy = own.y
    if (entry.hostCanvasId) {
      const parentDrag = dragOffsetById.get(entry.hostCanvasId)
      if (parentDrag) {
        dx += parentDrag.x
        dy += parentDrag.y
      }
    }

    const clamped = clampDragOffsetForLeftAnchoredDisk(
      baseCx,
      baseCy,
      entry.diameterPx,
      dx,
      dy,
      wCss,
      hCss,
      inset
    )

    seen.add(entry.canvasId)
    let pos = posById.get(entry.canvasId)
    if (!pos) {
      pos = { cx: 0, cy: 0 }
      posById.set(entry.canvasId, pos)
    }
    pos.cx = baseCx + clamped.x
    pos.cy = baseCy + clamped.y
  }

  if (seen.size !== posById.size) {
    for (const id of posById.keys()) {
      if (!seen.has(id)) posById.delete(id)
    }
  }

  return posById
}

function labelOptionsForEntry(
  entry: LayoutEntry,
  cx: number,
  radius: number,
  insetLeft: number,
  anchorOversizedStars: boolean,
  wCss: number,
  hCss: number,
  extras: Map<string, LabelExtra>,
  draggedAway: boolean
): {
  cyOffset: number
  draw: {
    forceOutside?: boolean
    fixedLeftX?: number
    sliverClamp?: {
      visibleLeft: number
      visibleRight: number
      outsideGap: number
      pad: number
    }
  }
} {
  const extra = extras.get(entry.canvasId)
  const columnLabel =
    !draggedAway && extra?.labelX != null && Number.isFinite(extra.labelX)
  const anchored =
    !columnLabel &&
    anchorOversizedStars &&
    entry.kind === "star" &&
    shouldAnchorDiskOnLeft(entry.diameterPx, wCss, hCss)

  return {
    cyOffset: draggedAway ? 0 : (extra?.labelDy ?? 0),
    draw: {
      forceOutside: extra?.forceLabelOutside,
      fixedLeftX: columnLabel ? extra.labelX : undefined,
      sliverClamp: anchored
        ? {
            visibleLeft: insetLeft,
            visibleRight: cx + radius,
            outsideGap: CANVAS_BODY_LABEL_OUTSIDE_GAP_PX,
            pad: 8,
          }
        : undefined,
    },
  }
}

function diskWasDragged(
  dragOffsetById: Map<string, { x: number; y: number }>,
  canvasId: string
): boolean {
  const drag = dragOffsetById.get(canvasId)
  return drag != null && (drag.x !== 0 || drag.y !== 0)
}

function stackLineColor(
  ctx: CanvasRenderingContext2D,
  stage: HTMLCanvasElement | null
): string {
  const scoped =
    exportAppearanceForCanvas(stage) ??
    exportAppearanceForCanvas(
      ctx.canvas instanceof HTMLCanvasElement ? ctx.canvas : null
    )
  return scoped?.lineColor ?? "rgba(248, 250, 252, 0.35)"
}

function drawStackDiskRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  stage: HTMLCanvasElement | null = null
): void {
  if (!(radius > 0)) return
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.strokeStyle = stackLineColor(ctx, stage)
  ctx.lineWidth = 1.5
  ctx.stroke()
}

function drawStackLeader(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  labelX: number,
  labelY: number,
  stage: HTMLCanvasElement | null = null
): void {
  const endX = labelX - 4
  const startX = Math.min(fromX, endX - 8)
  if (!(endX > startX)) return
  ctx.beginPath()
  ctx.moveTo(startX, fromY)
  ctx.lineTo(endX, labelY)
  ctx.strokeStyle = stackLineColor(ctx, stage)
  ctx.lineWidth = 1
  ctx.stroke()
}

function drawMeasureRatioPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  labelWidth: number,
  labelHeight: number,
  stage: HTMLCanvasElement | null = null
): void {
  const padX = 8
  const padY = 4
  const left = x - labelWidth / 2 - padX
  const top = y - labelHeight - padY
  const width = labelWidth + padX * 2
  const height = labelHeight + padY * 2
  ctx.beginPath()
  ctx.roundRect(left, top, width, height, height / 2)
  const scoped =
    exportAppearanceForCanvas(stage) ??
    exportAppearanceForCanvas(
      ctx.canvas instanceof HTMLCanvasElement ? ctx.canvas : null
    )
  ctx.fillStyle = scoped ? scoped.chipFill : "rgba(2, 6, 23, 0.82)"
  ctx.fill()
  ctx.textAlign = "center"
  ctx.textBaseline = "bottom"
  ctx.fillStyle = scoped ? scoped.fontColor : "rgba(248, 250, 252, 0.96)"
  ctx.fillText(text, x, y)
}

function displayFilterKey(filter: SizeBodyDisplayFilter): string {
  let key = filter.moonParentPolicy === "planetsOnly" ? "p" : "a"
  for (const kind of SIZE_BODY_KIND_ORDER) {
    key += filter.kindVisibility[kind] === "visible" ? "1" : "0"
  }
  return key
}

function setCanvasCursor(canvas: HTMLCanvasElement, cursor: string): void {
  if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor
}

const DRAG_THRESHOLD_CSS_PX = 5
/** Slightly larger so touch drags start reliably after `touch-none` suppresses scroll. */
const DRAG_THRESHOLD_TOUCH_CSS_PX = 10

export const SizeComparisonCanvas = memo(function SizeComparisonCanvas({
  model,
  labelMode = "on",
  selectedBodyId = null,
  onBodySelect,
  bodyDisplayFilter = defaultSizeBodyDisplayFilter(),
  pxPerKm,
  listSelectionAttentionKey = 0,
  onListSelectionAttentionTarget,
  measureArmed = false,
  measureUnitCanvasId = null,
  bodyMeasureOverlay = null,
  onMeasurePick,
  onPinchZoomStart,
  onPinchZoomTo,
  onPinchZoomEnd,
  onWheelZoomStep,
  layoutMode = "orbit",
  layoutEpoch = 0,
  onResetAvailableChange,
  onContentBoxChange,
  measureBanner = null,
  embedded = false,
  transparentBackground = false,
}: {
  model: SizePageModel
  labelMode?: SizeCanvasLabelMode
  selectedBodyId?: string | null
  onBodySelect?: (bodyId: string | null) => void
  bodyDisplayFilter?: SizeBodyDisplayFilter
  /**
   * CSS pixels per kilometer. When omitted, falls back to the legacy
   * `1 / moonReferenceDiameterKm(model)` (Moon = 1 px). Changes to this prop are
   * applied without recomputing body centers (centers stay frozen).
   */
  pxPerKm?: number
  /** Incremented when the Body types list selects a body; used for one-shot edge beams. */
  listSelectionAttentionKey?: number
  onListSelectionAttentionTarget?: (p: {
    x: number
    y: number
    burstKey: number
  }) => void
  measureArmed?: boolean
  measureUnitCanvasId?: string | null
  bodyMeasureOverlay?: BodyMeasureOverlay | null
  onMeasurePick?: (hit: MeasureTargetHitBody | null) => void
  onPinchZoomStart?: () => void
  onPinchZoomTo?: (factor: number) => void
  onPinchZoomEnd?: () => void
  onWheelZoomStep?: (direction: 1 | -1) => void
  /** Orbit order, size order, or stacked disks. */
  layoutMode?: SizeLayoutMode
  /** Bump to clear drags and lay bodies out again. */
  layoutEpoch?: number
  /** True when a drag or a scale change since the last layout can be reset. */
  onResetAvailableChange?: (available: boolean) => void
  onContentBoxChange?: (box: { width: number; height: number }) => void
  measureBanner?: {
    text: string
    actionLabel: string
    onAction: () => void
    secondaryActionLabel?: string
    onSecondaryAction?: () => void
  } | null
  /** Fill the parent instead of the viewport. Used by the teacher export page. */
  embedded?: boolean
  /** Skip the space fill so PNG/WEBP exports can be transparent. */
  transparentBackground?: boolean
}) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useExportStageAppearance(wrapperRef)
  const transparentBackgroundRef = useRef(transparentBackground)
  transparentBackgroundRef.current = transparentBackground
  const layoutHitRef = useRef<HitLayoutSnapshot | null>(null)
  const redrawRef = useRef<(() => void) | null>(null)
  const paintPulseRef = useRef<(() => void) | null>(null)
  const fullPaintRef = useRef<(() => void) | null>(null)

  const bodyDragOffsetByIdRef = useRef<Map<string, { x: number; y: number }>>(
    new Map()
  )
  const labelExtraByIdRef = useRef<Map<string, LabelExtra>>(new Map())
  const layoutModeRef = useRef(layoutMode)
  const layoutEpochRef = useRef(layoutEpoch)
  const onResetAvailableChangeRef = useRef(onResetAvailableChange)
  const onContentBoxChangeRef = useRef(onContentBoxChange)
  const reducedMotionRef = useRef(false)
  const loadedImagesRef = useRef<Map<string, HTMLImageElement | null>>(
    new Map()
  )
  const loadingImagesRef = useRef(new Set<string>())
  const backingStoreRef = useRef({ w: 0, h: 0, dpr: 0 })
  const sidebarOverlapRef = useRef({ left: 0, right: 0 })
  const contentBoxRef = useRef({ width: 0, height: 0 })
  const viewportBoxRef = useRef({ w: 0, h: 0, left: 0, top: 0 })
  /** Cached pixel center per canvasId; populated on first layout, reused thereafter. */
  const frozenCenterByIdRef = useRef<Map<string, { cx: number; cy: number }>>(
    new Map()
  )
  const isDraggingRef = useRef(false)
  layoutModeRef.current = layoutMode
  layoutEpochRef.current = layoutEpoch
  onResetAvailableChangeRef.current = onResetAvailableChange
  onContentBoxChangeRef.current = onContentBoxChange

  const labelModeRef = useRef(labelMode)
  const selectedBodyIdRef = useRef(selectedBodyId)
  // Set during render. The attention redraw runs in an earlier layout effect
  // than the selection effect, and must aim at this commit's body.
  selectedBodyIdRef.current = selectedBodyId
  const bodyDisplayFilterRef = useRef(bodyDisplayFilter)
  const pxPerKmRef = useRef<number | undefined>(pxPerKm)
  const listSelectionAttentionKeyRef = useRef(listSelectionAttentionKey)
  const lastHandledListAttentionKeyRef = useRef(listSelectionAttentionKey)
  const onListSelectionAttentionTargetRef = useRef(
    onListSelectionAttentionTarget
  )

  const measureArmedRef = useRef(measureArmed)
  const measureUnitCanvasIdRef = useRef(measureUnitCanvasId)
  const bodyMeasureOverlayRef = useRef<BodyMeasureOverlay | null>(
    bodyMeasureOverlay ?? null
  )
  const onMeasurePickRef = useRef(onMeasurePick)
  const onPinchZoomStartRef = useRef(onPinchZoomStart)
  const onPinchZoomToRef = useRef(onPinchZoomTo)
  const onPinchZoomEndRef = useRef(onPinchZoomEnd)
  const onWheelZoomStepRef = useRef(onWheelZoomStep)

  const { startSession: startPointerDrag, endSession: endPointerDrag } =
    usePointerDragDelta()

  useLayoutEffect(() => {
    onPinchZoomStartRef.current = onPinchZoomStart
    onPinchZoomToRef.current = onPinchZoomTo
    onPinchZoomEndRef.current = onPinchZoomEnd
    onWheelZoomStepRef.current = onWheelZoomStep
  }, [onPinchZoomStart, onPinchZoomTo, onPinchZoomEnd, onWheelZoomStep])

  usePinchZoom(canvasRef, {
    enabled: Boolean(onPinchZoomTo),
    wheelZoomPlain: true,
    wheelZoomShiftKey: true,
    wheelZoomCtrlKey: true,
    onGestureStart: () => {
      endPointerDrag()
      isDraggingRef.current = false
      const canvas = canvasRef.current
      if (canvas) setCanvasCursor(canvas, "default")
      onPinchZoomStartRef.current?.()
    },
    onZoomTo: (factor) => {
      onPinchZoomToRef.current?.(factor)
    },
    onGestureEnd: () => {
      onPinchZoomEndRef.current?.()
    },
    onWheelZoomStep: (direction) => {
      onWheelZoomStepRef.current?.(direction)
    },
  })

  useLayoutEffect(() => {
    listSelectionAttentionKeyRef.current = listSelectionAttentionKey
  }, [listSelectionAttentionKey])

  /** Same body re-selected from the list only bumps `listSelectionAttentionKey`; redraw still needed for beams. */
  useLayoutEffect(() => {
    redrawRef.current?.()
  }, [listSelectionAttentionKey])

  useLayoutEffect(() => {
    onListSelectionAttentionTargetRef.current = onListSelectionAttentionTarget
  }, [onListSelectionAttentionTarget])

  useLayoutEffect(() => {
    measureArmedRef.current = measureArmed
    measureUnitCanvasIdRef.current = measureUnitCanvasId
    bodyMeasureOverlayRef.current = bodyMeasureOverlay ?? null
    onMeasurePickRef.current = onMeasurePick
    redrawRef.current?.()
  }, [measureArmed, measureUnitCanvasId, bodyMeasureOverlay, onMeasurePick])

  const localCssPoint = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (canvas) return getCanvasLocalCssPoint(canvas, clientX, clientY)
    const box = viewportBoxRef.current
    return { x: clientX - box.left, y: clientY - box.top }
  }, [])

  const onCanvasPointerDown = useCallback(
    (event: PointerEvent<HTMLCanvasElement>) => {
      if (!event.isPrimary) return
      const canvas = canvasRef.current
      const snap = layoutHitRef.current
      if (!canvas || !snap) return
      const { x, y } = localCssPoint(event.clientX, event.clientY)

      const pick = onMeasurePickRef.current
      if (pick && measureArmedRef.current && measureUnitCanvasIdRef.current) {
        const hitId = hitTestBodyIdAt(
          snap,
          x,
          y,
          labelModeRef.current,
          selectedBodyIdRef.current
        )
        pick(hitId ? { kind: "body", canvasId: hitId } : null)
        return
      }

      if (!onBodySelect) return
      const hit = hitTestBodyIdAt(
        snap,
        x,
        y,
        labelModeRef.current,
        selectedBodyIdRef.current
      )
      if (hit !== selectedBodyIdRef.current) {
        selectedBodyIdRef.current = hit
        redrawRef.current?.()
        startTransition(() => {
          onBodySelect(hit)
        })
      }
      if (!hit) return

      startPointerDrag({
        event: event.nativeEvent,
        captureTarget: canvas,
        dragThresholdPx:
          event.nativeEvent.pointerType === "touch"
            ? DRAG_THRESHOLD_TOUCH_CSS_PX
            : DRAG_THRESHOLD_CSS_PX,
        onMove: (dx, dy) => {
          const draggingCanvas = canvasRef.current
          const delta = draggingCanvas
            ? screenDeltaToLayoutCss(draggingCanvas, dx, dy)
            : { x: dx, y: dy }
          const prev = bodyDragOffsetByIdRef.current.get(hit) ?? {
            x: 0,
            y: 0,
          }
          bodyDragOffsetByIdRef.current.set(hit, {
            x: prev.x + delta.x,
            y: prev.y + delta.y,
          })
          isDraggingRef.current = true
          if (draggingCanvas) setCanvasCursor(draggingCanvas, "grabbing")
          redrawRef.current?.()
        },
        onEnd: () => {
          isDraggingRef.current = false
          const ended = canvasRef.current
          if (ended) setCanvasCursor(ended, "default")
          redrawRef.current?.()
        },
      })
    },
    [localCssPoint, onBodySelect, startPointerDrag]
  )

  const onCanvasPointerMove = useCallback(
    (event: PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      const snap = layoutHitRef.current
      if (!canvas || !snap) return
      if (
        onMeasurePickRef.current &&
        measureArmedRef.current &&
        measureUnitCanvasIdRef.current
      ) {
        setCanvasCursor(canvas, "crosshair")
        return
      }
      if (!onBodySelect) return
      if (isDraggingRef.current) {
        setCanvasCursor(canvas, "grabbing")
        return
      }
      const { x, y } = localCssPoint(event.clientX, event.clientY)
      const hit = hitTestBodyIdAt(
        snap,
        x,
        y,
        labelModeRef.current,
        selectedBodyIdRef.current
      )
      setCanvasCursor(canvas, hit ? "grab" : "default")
    },
    [localCssPoint, onBodySelect]
  )

  const onCanvasPointerLeave = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || isDraggingRef.current) return
    if (
      onMeasurePickRef.current &&
      measureArmedRef.current &&
      measureUnitCanvasIdRef.current
    ) {
      setCanvasCursor(canvas, "crosshair")
      return
    }
    setCanvasCursor(canvas, "default")
  }, [])

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const wrapper = wrapperRef.current
    if (!canvas || !wrapper) return

    const diskSprites = new DiskSpriteCache()
    const labelSprites = new CanvasLabelSpriteCache()
    const posById = new Map<string, { cx: number; cy: number }>()
    const seenIds = new Set<string>()
    const labelRectById = new Map<string, CanvasBodyLabelRect>()
    const clampEntries: DiskDragClampEntry[] = []
    const hitEntries: Array<{ canvasId: string; diameterPx: number }> = []
    const insetScratch: CanvasViewportInset = {
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    }
    let cachedEntries: LayoutEntry[] = []
    let entriesKey = ""
    let entriesReady = false
    let layoutKey = ""
    let layoutScale: number | null = null
    let resetAvailable = false
    let bottomHudOverlap = 0
    let watchedHud: Element | null = null
    let hudObserver: ResizeObserver | null = null
    let staticCanvas: HTMLCanvasElement | null = null
    let staticCtx: CanvasRenderingContext2D | null = null
    let staticValid = false
    let lastTransparentBackground = transparentBackgroundRef.current
    let mainCtx: CanvasRenderingContext2D | null = null
    let paintRaf = 0
    let cancelled = false
    const moonKm = moonReferenceDiameterKm(model)

    bodyDragOffsetByIdRef.current = new Map()
    frozenCenterByIdRef.current = new Map()
    labelExtraByIdRef.current = new Map()

    const resizeObserver = new ResizeObserver(() => {
      syncViewportBox()
      refreshOverlapIfChanged()
      refreshBottomHudIfChanged()
      watchBottomHud()
      schedulePaint()
    })
    resizeObserver.observe(wrapper)

    const onWinResize = () => {
      syncViewportBox()
      refreshOverlapIfChanged()
      refreshBottomHudIfChanged()
      watchBottomHud()
      schedulePaint()
    }
    window.addEventListener("resize", onWinResize)

    const onScroll = () => {
      syncViewportBox()
    }
    window.addEventListener("scroll", onScroll, true)
    const visualViewport = window.visualViewport
    visualViewport?.addEventListener("resize", onScroll)
    visualViewport?.addEventListener("scroll", onScroll)

    function syncViewportBox() {
      if (!wrapper || !canvas) return
      const width = wrapper.clientWidth
      const height = wrapper.clientHeight
      const rect = canvas.getBoundingClientRect()
      const box = viewportBoxRef.current
      box.w = width
      box.h = height
      box.left = rect.left
      box.top = rect.top
      if (
        contentBoxRef.current.width !== width ||
        contentBoxRef.current.height !== height
      ) {
        contentBoxRef.current = { width, height }
        onContentBoxChangeRef.current?.({ width, height })
      }
    }

    function refreshOverlapIfChanged(): boolean {
      if (!wrapper) return false
      const next = measureSidebarOverlapCssPx(wrapper.getBoundingClientRect())
      const prev = sidebarOverlapRef.current
      if (prev.left === next.left && prev.right === next.right) return false
      sidebarOverlapRef.current = next
      return true
    }

    function refreshBottomHudIfChanged(): boolean {
      if (!wrapper) return false
      const next = measureBottomHudOverlapCssPx(wrapper.getBoundingClientRect())
      if (next === bottomHudOverlap) return false
      bottomHudOverlap = next
      return true
    }

    function watchBottomHud() {
      const hud = document.querySelector('[data-slot="canvas-bottom-hud"]')
      if (!(hud instanceof HTMLElement) || hud === watchedHud) return
      hudObserver?.disconnect()
      watchedHud = hud
      hudObserver = new ResizeObserver(() => {
        if (refreshBottomHudIfChanged()) schedulePaint()
      })
      hudObserver.observe(hud)
    }

    function currentScale(): number {
      return pxPerKmRef.current ?? 1 / moonKm
    }

    function publishResetAvailable() {
      let dragged = false
      for (const offset of bodyDragOffsetByIdRef.current.values()) {
        if (offset.x !== 0 || offset.y !== 0) {
          dragged = true
          break
        }
      }
      const scaleNow = currentScale()
      const scaleChanged =
        layoutScale != null &&
        scaleNow > 0 &&
        layoutScale > 0 &&
        Math.abs(scaleNow - layoutScale) / Math.max(scaleNow, layoutScale) >
          1e-6
      const available = dragged || scaleChanged
      if (available === resetAvailable) return
      resetAvailable = available
      onResetAvailableChangeRef.current?.(available)
    }

    function schedulePaint() {
      if (paintRaf) return
      paintRaf = requestAnimationFrame(() => {
        paintRaf = 0
        paintFrame()
      })
    }

    function contextFor(): CanvasRenderingContext2D | null {
      if (!canvas) return null
      if (!mainCtx) {
        mainCtx = canvas.getContext("2d", {
          alpha: true,
        })
        if (mainCtx) mainCtx.imageSmoothingQuality = "high"
      }
      return mainCtx
    }

    function ensureStatic(wCss: number, hCss: number, dpr: number) {
      const backingW = Math.round(wCss * dpr)
      const backingH = Math.round(hCss * dpr)
      if (!staticCanvas) {
        staticCanvas = document.createElement("canvas")
        staticCtx = staticCanvas.getContext("2d", {
          alpha: true,
        })
        if (staticCtx) staticCtx.imageSmoothingQuality = "high"
      }
      if (staticCanvas.width !== backingW || staticCanvas.height !== backingH) {
        staticCanvas.width = backingW
        staticCanvas.height = backingH
        staticValid = false
      }
      return staticCtx
    }

    function blitStatic(ctx: CanvasRenderingContext2D) {
      if (!staticCanvas || !canvas) return
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(staticCanvas, 0, 0)
    }

    function rebuildEntries(scale: number): LayoutEntry[] {
      const key = `${scale}|${displayFilterKey(bodyDisplayFilterRef.current)}`
      if (entriesReady && key === entriesKey) return cachedEntries
      entriesKey = key
      entriesReady = true
      staticValid = false
      const bodies = filterSizeCanvasBodiesForDisplay(
        collectSizeCanvasBodies(model),
        bodyDisplayFilterRef.current,
        scale,
        1
      )
      const ordered = bodies
        .slice()
        .sort((a, b) => b.row.diameterKm - a.row.diameterKm)
      const hostByCatalog = new Map<string, string>()
      for (const body of ordered) {
        if (body.kind === "planet" || body.kind === "dwarf") {
          hostByCatalog.set(body.row.id, body.canvasId)
        }
      }
      cachedEntries = ordered.map((body) => ({
        ...body,
        src: bodyDiskSrc(body.row.name, body.kind),
        diameterPx: body.row.diameterKm * scale,
        hostCanvasId:
          body.kind === "moon" && body.parentPlanetId
            ? (hostByCatalog.get(body.parentPlanetId) ?? null)
            : null,
      }))
      clampEntries.length = cachedEntries.length
      hitEntries.length = cachedEntries.length
      for (let index = 0; index < cachedEntries.length; index++) {
        const entry = cachedEntries[index]!
        const clamp = clampEntries[index] ?? {
          kind: entry.kind,
          id: entry.canvasId,
          diameterPx: entry.diameterPx,
          anchorOversized: false,
        }
        clamp.kind = entry.kind
        clamp.id = entry.canvasId
        clamp.diameterPx = entry.diameterPx
        clampEntries[index] = clamp
        const hit = hitEntries[index] ?? {
          canvasId: entry.canvasId,
          diameterPx: entry.diameterPx,
        }
        hit.canvasId = entry.canvasId
        hit.diameterPx = entry.diameterPx
        hitEntries[index] = hit
      }

      const missing: string[] = []
      const seenSrc = new Set<string>()
      for (const entry of cachedEntries) {
        const srcs = [entry.src, ...ringSrcsForGlobeSrc(entry.src)]
        for (const src of srcs) {
          if (seenSrc.has(src)) continue
          seenSrc.add(src)
          if (
            !loadedImagesRef.current.has(src) &&
            !loadingImagesRef.current.has(src)
          ) {
            missing.push(src)
          }
        }
      }
      if (missing.length > 0) {
        for (const src of missing) loadingImagesRef.current.add(src)
        void Promise.allSettled(missing.map((src) => loadImage(src))).then(
          (results) => {
            for (let index = 0; index < results.length; index++) {
              const src = missing[index]
              if (!src) continue
              loadingImagesRef.current.delete(src)
              const result = results[index]
              loadedImagesRef.current.set(
                src,
                result?.status === "fulfilled" ? result.value : null
              )
            }
            if (!cancelled) {
              staticValid = false
              schedulePaint()
            }
          }
        )
      }
      return cachedEntries
    }

    function ensureLayout(
      ctx: CanvasRenderingContext2D,
      entries: LayoutEntry[],
      wCss: number,
      hCss: number,
      inset: CanvasViewportInset
    ) {
      let ids = ""
      for (let index = 0; index < entries.length; index++) {
        if (index > 0) ids += ","
        ids += entries[index]!.canvasId
      }
      const key = [
        layoutModeRef.current,
        Math.round(wCss),
        Math.round(hCss),
        Math.round(inset.left),
        Math.round(inset.right),
        Math.round(inset.bottom),
        ids,
        layoutEpochRef.current,
      ].join("|")
      if (key === layoutKey && frozenCenterByIdRef.current.size > 0) return

      layoutKey = key
      layoutScale = currentScale()
      bodyDragOffsetByIdRef.current = new Map()

      const placements = computeSizeLayout({
        bodies: entries.map((entry) => ({
          canvasId: entry.canvasId,
          kind: entry.kind,
          name: entry.row.name,
          diameterPx: entry.diameterPx,
          parentCanvasId: entry.hostCanvasId,
          orbitAu: entry.row.semiMajorAxisAu ?? null,
        })),
        width: wCss,
        height: hCss,
        inset,
        mode: layoutModeRef.current,
        measureLabel: (name) => measureCanvasLabelBox(ctx, name),
      })

      const centers = new Map<string, { cx: number; cy: number }>()
      const extras = new Map<string, LabelExtra>()
      for (const [id, point] of placements) {
        centers.set(id, { cx: point.cx, cy: point.cy })
        extras.set(id, {
          labelDy: point.labelDy,
          forceLabelOutside: point.forceLabelOutside,
          labelX: point.labelX,
        })
      }
      frozenCenterByIdRef.current = centers
      labelExtraByIdRef.current = extras
      staticValid = false
    }

    function placedPoint(
      entry: LayoutEntry,
      nowMs: number
    ): { cx: number; cy: number } | null {
      const pos = posById.get(entry.canvasId)
      if (!pos) return null
      const overlay = bodyMeasureOverlayRef.current
      if (
        overlay?.kind === "reject" &&
        overlay.targetCanvasId === entry.canvasId
      ) {
        const shake = shakeOffsetForReject(
          nowMs,
          overlay.shakeEndMs,
          entry.canvasId.length * 11
        )
        return { cx: pos.cx + shake.dx, cy: pos.cy + shake.dy }
      }
      return pos
    }

    function drawScene(
      ctx: CanvasRenderingContext2D,
      entries: LayoutEntry[],
      wCss: number,
      hCss: number,
      dpr: number,
      viewportInset: CanvasViewportInset,
      anchorOversizedStars: boolean,
      nowMs: number,
      rebuildLabels: boolean
    ) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const scoped = exportAppearanceForCanvas(canvas)
      if (transparentBackgroundRef.current || scoped?.transparent) {
        ctx.clearRect(0, 0, wCss, hCss)
      } else {
        ctx.fillStyle = scoped?.backgroundColor ?? SPACE_FLAT_FILL
        ctx.fillRect(0, 0, wCss, hCss)
      }
      labelSprites.setInk(
        scoped?.fontColor ?? "#ffffff",
        scoped?.labelStroke ?? "#000000"
      )

      if (rebuildLabels) labelRectById.clear()
      const overlay = bodyMeasureOverlayRef.current
      const labelModeNow = labelModeRef.current
      const selectedNow = selectedBodyIdRef.current

      for (const entry of entries) {
        const radius = entry.diameterPx / 2
        if (!(radius > 0) || entry.diameterPx < 1) continue
        const placed = placedPoint(entry, nowMs)
        if (!placed) continue

        drawBody(
          ctx,
          diskSprites,
          loadedImagesRef.current.get(entry.src),
          entry.src,
          placed.cx,
          placed.cy,
          entry.diameterPx,
          dpr,
          wCss,
          hCss,
          loadedImagesRef.current
        )

        const stackMode = layoutModeRef.current === "stack"
        if (stackMode)
          drawStackDiskRing(ctx, placed.cx, placed.cy, radius, canvas)

        if (!shouldDrawBodyLabel(labelModeNow, selectedNow, entry.canvasId)) {
          continue
        }
        const draggedAway = diskWasDragged(
          bodyDragOffsetByIdRef.current,
          entry.canvasId
        )
        const labelOpts = labelOptionsForEntry(
          entry,
          placed.cx,
          radius,
          viewportInset.left,
          anchorOversizedStars,
          wCss,
          hCss,
          labelExtraByIdRef.current,
          draggedAway
        )
        if (stackMode && labelOpts.draw.fixedLeftX != null) {
          drawStackLeader(
            ctx,
            placed.cx + radius,
            placed.cy,
            labelOpts.draw.fixedLeftX,
            placed.cy + labelOpts.cyOffset,
            canvas
          )
        }
        if (rebuildLabels) {
          const raw = bodyCircleLabelRect(
            ctx,
            entry.row.name,
            placed.cx,
            placed.cy + labelOpts.cyOffset,
            entry.diameterPx,
            labelOpts.draw
          )
          labelRectById.set(entry.canvasId, inflateCanvasLabelRect(raw, 6))
        }
        drawCachedCanvasBodyLabel(
          ctx,
          labelSprites,
          entry.row.name,
          placed.cx,
          placed.cy + labelOpts.cyOffset,
          radius,
          dpr,
          wCss,
          hCss,
          labelOpts.draw
        )
      }

      if (overlay?.kind === "success") {
        const target = entries.find(
          (entry) => entry.canvasId === overlay.targetCanvasId
        )
        const unit = entries.find(
          (entry) => entry.canvasId === overlay.unitCanvasId
        )
        if (target && unit && target.diameterPx >= 1 && unit.diameterPx >= 1) {
          const pos = posById.get(target.canvasId)
          if (pos) {
            const targetRadius = target.diameterPx / 2
            const centers = visibleDiskCentersAlongTargetDiameter(
              pos.cx,
              targetRadius,
              unit.diameterPx,
              overlay.ratio,
              viewportInset.left,
              wCss - viewportInset.right
            )
            const image = loadedImagesRef.current.get(unit.src)
            for (const centerX of centers) {
              drawBody(
                ctx,
                diskSprites,
                image,
                unit.src,
                centerX,
                pos.cy,
                unit.diameterPx,
                dpr,
                wCss,
                hCss,
                loadedImagesRef.current
              )
            }
            ctx.save()
            ctx.font = MEASURE_RATIO_FONT
            const label = formatMeasureRatioForLabel(overlay.ratio)
            const labelWidth = ctx.measureText(label).width
            const labelHeight = 14
            const labelPoint = measureRatioLabelPosition({
              cx: pos.cx,
              cy: pos.cy,
              targetRadiusPx: targetRadius,
              unitDiameterPx: unit.diameterPx,
              labelWidth,
              labelHeight,
              viewportLeft: viewportInset.left,
              viewportTop: viewportInset.top,
              viewportRight: wCss - viewportInset.right,
              viewportBottom: hCss - viewportInset.bottom,
            })
            drawMeasureRatioPill(
              ctx,
              label,
              labelPoint.x,
              labelPoint.y,
              labelWidth,
              labelHeight,
              canvas
            )
            ctx.restore()
          }
        }
      }

      if (overlay?.kind === "reject" && nowMs < overlay.xEndMs) {
        const entry = entries.find(
          (item) => item.canvasId === overlay.targetCanvasId
        )
        if (entry && entry.diameterPx >= 1) {
          const placed = placedPoint(entry, nowMs)
          if (placed)
            drawRejectXMark(ctx, placed.cx, placed.cy, entry.diameterPx / 2)
        }
      }
    }

    function drawSelectedRing(
      ctx: CanvasRenderingContext2D,
      dpr: number,
      nowMs: number
    ) {
      const selectedId = selectedBodyIdRef.current
      if (!selectedId) return
      let selected: LayoutEntry | undefined
      for (const entry of cachedEntries) {
        if (entry.canvasId === selectedId) {
          selected = entry
          break
        }
      }
      if (!selected || selected.diameterPx < 1) return
      const placed = placedPoint(selected, nowMs)
      if (!placed) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawSelectionIndicator(
        ctx,
        placed.cx,
        placed.cy,
        selected.diameterPx / 2,
        reducedMotionRef.current
      )
    }

    function publishAttention(selectedId: string | null) {
      const attentionKey = listSelectionAttentionKeyRef.current
      if (attentionKey <= lastHandledListAttentionKeyRef.current) return
      const callback = onListSelectionAttentionTargetRef.current
      if (callback && selectedId) {
        const pos = posById.get(selectedId)
        const selected = cachedEntries.find(
          (entry) => entry.canvasId === selectedId
        )
        if (pos && selected && selected.diameterPx >= 1) {
          const box = viewportBoxRef.current
          callback({
            x: box.left + pos.cx,
            y: box.top + pos.cy,
            burstKey: attentionKey,
          })
        }
      }
      lastHandledListAttentionKeyRef.current = attentionKey
    }

    function paintFrame() {
      if (!wrapper || !canvas || cancelled) return
      const wCss = viewportBoxRef.current.w
      const hCss = viewportBoxRef.current.h
      if (wCss < 16 || hCss < 16) return

      const dpr = canvasDpr()
      const scale = pxPerKmRef.current ?? 1 / moonKm
      const entries = rebuildEntries(scale)
      if (lastTransparentBackground !== transparentBackgroundRef.current) {
        lastTransparentBackground = transparentBackgroundRef.current
        staticValid = false
      }
      const backing = backingStoreRef.current
      if (backing.w !== wCss || backing.h !== hCss || backing.dpr !== dpr) {
        canvas.style.width = `${wCss}px`
        canvas.style.height = `${hCss}px`
        canvas.width = Math.round(wCss * dpr)
        canvas.height = Math.round(hCss * dpr)
        backingStoreRef.current = { w: wCss, h: hCss, dpr }
        staticValid = false
        labelSprites.clear()
      }

      const ctx = contextFor()
      if (!ctx) return

      const baseInset = uniformCanvasInset(SIZE_CANVAS_BASE_INSET_PX)
      const sidebarOverlap = sidebarOverlapRef.current
      insetScratch.top = baseInset.top
      insetScratch.bottom = baseInset.bottom + bottomHudOverlap
      insetScratch.left = baseInset.left + sidebarOverlap.left
      insetScratch.right = baseInset.right + sidebarOverlap.right

      const anchorOversizedStars = layoutModeRef.current !== "stack"
      ensureLayout(ctx, entries, wCss, hCss, insetScratch)
      for (const item of clampEntries) {
        item.anchorOversized = anchorOversizedStars && item.kind === "star"
      }
      clampAllDiskDragsInViewport(
        clampEntries,
        wCss,
        hCss,
        insetScratch,
        bodyDragOffsetByIdRef.current,
        frozenCenterByIdRef.current
      )
      resolveLayoutPositions(
        entries,
        wCss,
        hCss,
        insetScratch,
        bodyDragOffsetByIdRef.current,
        frozenCenterByIdRef.current,
        anchorOversizedStars,
        posById,
        seenIds
      )

      const dragging = isDraggingRef.current
      const nowMs = performance.now()
      const overlay = bodyMeasureOverlayRef.current
      const shakeActive =
        overlay?.kind === "reject" && nowMs < overlay.shakeEndMs
      layoutHitRef.current = {
        entries: hitEntries,
        posById,
        labelRectById,
      }

      if (!dragging && !shakeActive) {
        const sceneCtx = ensureStatic(wCss, hCss, dpr)
        if (sceneCtx) {
          drawScene(
            sceneCtx,
            entries,
            wCss,
            hCss,
            dpr,
            insetScratch,
            anchorOversizedStars,
            nowMs,
            true
          )
          staticValid = true
          blitStatic(ctx)
          drawSelectedRing(ctx, dpr, nowMs)
        }
      } else {
        staticValid = false
        drawScene(
          ctx,
          entries,
          wCss,
          hCss,
          dpr,
          insetScratch,
          anchorOversizedStars,
          nowMs,
          !dragging
        )
        drawSelectedRing(ctx, dpr, nowMs)
      }

      publishAttention(selectedBodyIdRef.current)
      publishResetAvailable()
    }

    function paintPulse() {
      if (!staticValid || !staticCanvas) {
        paintFrame()
        return
      }
      const ctx = contextFor()
      if (!ctx) return
      const nowMs = performance.now()
      blitStatic(ctx)
      drawSelectedRing(ctx, canvasDpr(), nowMs)
    }

    const unsubscribeFonts = subscribeCanvasLabelFonts(() => {
      layoutKey = ""
      staticValid = false
      labelSprites.clear()
      schedulePaint()
    })

    const scheduleLayoutRedraw = () => {
      watchBottomHud()
      const sideChanged = refreshOverlapIfChanged()
      const hudChanged = refreshBottomHudIfChanged()
      if (!sideChanged && !hudChanged) return
      schedulePaint()
    }

    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        const target = mutation.target
        if (!(target instanceof Element)) continue
        if (target.closest(SIDEBAR_SLOT_SELECTOR)) {
          scheduleLayoutRedraw()
          return
        }
      }
    })
    mutationObserver.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state"],
    })

    const onSidebarTransitionEnd = (event: Event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest(SIDEBAR_SLOT_SELECTOR)) scheduleLayoutRedraw()
    }
    document.addEventListener("transitionend", onSidebarTransitionEnd)

    const unsubscribeExport = subscribeExportPixelRatio(() => {
      staticValid = false
      labelSprites.clear()
      diskSprites.clear()
      schedulePaint()
    })
    const unsubscribeAppearance = subscribeExportAppearance(() => {
      staticValid = false
      labelSprites.clear()
      schedulePaint()
    })

    redrawRef.current = schedulePaint
    paintPulseRef.current = paintPulse
    fullPaintRef.current = paintFrame
    syncViewportBox()
    refreshOverlapIfChanged()
    watchBottomHud()
    refreshBottomHudIfChanged()
    paintFrame()

    return () => {
      cancelled = true
      redrawRef.current = null
      paintPulseRef.current = null
      fullPaintRef.current = null
      unsubscribeFonts()
      unsubscribeExport()
      unsubscribeAppearance()
      labelSprites.dispose()
      diskSprites.clear()
      hudObserver?.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener("resize", onWinResize)
      window.removeEventListener("scroll", onScroll, true)
      visualViewport?.removeEventListener("resize", onScroll)
      visualViewport?.removeEventListener("scroll", onScroll)
      document.removeEventListener("transitionend", onSidebarTransitionEnd)
      mutationObserver.disconnect()
      if (paintRaf) cancelAnimationFrame(paintRaf)
    }
  }, [model, transparentBackground])

  useLayoutEffect(() => {
    labelModeRef.current = labelMode
    selectedBodyIdRef.current = selectedBodyId
    redrawRef.current?.()
  }, [labelMode, selectedBodyId])

  useLayoutEffect(() => {
    redrawRef.current?.()
  }, [layoutMode, layoutEpoch])

  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => {
      reducedMotionRef.current = media.matches
      redrawRef.current?.()
    }
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  /**
   * Selection ring pulse and reject shake need periodic redraws.
   * Reduced motion draws one static ring and skips the loop.
   * While dragging, or while the tab is hidden, the loop does not paint.
   */
  useLayoutEffect(() => {
    if (reducedMotionRef.current) {
      redrawRef.current?.()
      return
    }
    let cancelled = false
    let rafId = 0
    let lastRedraw = 0
    const loop = (now: number) => {
      if (cancelled) return
      if (document.hidden) return
      const overlay = bodyMeasureOverlayRef.current
      const shakeNeeded = overlay?.kind === "reject" && now < overlay.shakeEndMs
      const xNeeded = overlay?.kind === "reject" && now < overlay.xEndMs
      const selectionPulse = Boolean(selectedBodyIdRef.current)
      const wantsFrames = selectionPulse || shakeNeeded || xNeeded
      if (!isDraggingRef.current && wantsFrames && now - lastRedraw >= 32) {
        lastRedraw = now
        if (shakeNeeded) fullPaintRef.current?.()
        else paintPulseRef.current?.()
      } else if (!wantsFrames && !isDraggingRef.current) {
        if (overlay?.kind === "reject") redrawRef.current?.()
        return
      }
      if (wantsFrames || isDraggingRef.current) {
        rafId = requestAnimationFrame(loop)
      }
    }
    const onVisibility = () => {
      if (cancelled || document.hidden) return
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(loop)
    }
    document.addEventListener("visibilitychange", onVisibility)
    rafId = requestAnimationFrame(loop)
    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [selectedBodyId, bodyMeasureOverlay])

  useLayoutEffect(() => {
    bodyDisplayFilterRef.current = bodyDisplayFilter
    redrawRef.current?.()
  }, [bodyDisplayFilter])

  useLayoutEffect(() => {
    pxPerKmRef.current = pxPerKm
    redrawRef.current?.()
  }, [pxPerKm])

  useLayoutEffect(() => {
    fullPaintRef.current?.()
  }, [transparentBackground])

  const canvasInteractive = Boolean(onBodySelect || onMeasurePick)

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "pointer-events-none overflow-hidden overflow-x-clip",
        embedded
          ? "relative h-full w-full"
          : "fixed inset-x-0 top-(--app-header-h) z-1 h-[calc(100svh-var(--app-header-h))]",
        transparentBackground ? "bg-transparent" : undefined
      )}
      style={
        transparentBackground
          ? undefined
          : {
              backgroundColor:
                exportAppearanceForNode(wrapperRef.current)?.backgroundColor ??
                "#020617",
            }
      }
    >
      <canvas
        ref={canvasRef}
        className={cn(
          "absolute inset-0 block size-full",
          canvasInteractive
            ? "pointer-events-auto touch-none select-none"
            : "pointer-events-none"
        )}
        aria-label="Scaled bodies: tap or click a disk or its name label to select. Drag with finger or pointer to reposition (move a few pixels first to start a drag). Pinch with two fingers, scroll the mouse wheel, or use trackpad pinch to zoom scale. Moons sit near their planet; Moon is one pixel; larger drawn behind. Measure mode (sidebar): crosshair, tap a target body."
        onPointerDown={canvasInteractive ? onCanvasPointerDown : undefined}
        onPointerMove={canvasInteractive ? onCanvasPointerMove : undefined}
        onPointerLeave={canvasInteractive ? onCanvasPointerLeave : undefined}
      />
      {measureBanner ? (
        <div className="pointer-events-auto absolute top-3 left-1/2 z-20 flex max-w-[min(36rem,calc(100%-1.5rem))] -translate-x-1/2 items-center gap-2 rounded-full border border-sky-400/40 bg-[#020617]/90 px-3 py-1.5 text-sm text-slate-100 shadow-lg">
          <p className="min-w-0 leading-snug">{measureBanner.text}</p>
          {measureBanner.secondaryActionLabel &&
          measureBanner.onSecondaryAction ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7 shrink-0"
              onClick={measureBanner.onSecondaryAction}
            >
              {measureBanner.secondaryActionLabel}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="h-7 shrink-0"
            onClick={measureBanner.onAction}
          >
            {measureBanner.actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  )
})
