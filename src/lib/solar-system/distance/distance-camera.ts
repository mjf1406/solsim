/** Extra pixels outside the viewport that still get laid out (labels, disks). */
export const DISTANCE_VIEW_CULL_MARGIN_PX = 240

export type DistanceCameraBehavior = "smooth" | "instant"

/** Ask the distance map to move. `token` must change for each request. */
export type DistanceCameraCommand = DistanceCameraRequest & { token: number }

export type DistanceCameraRequest =
  | {
      behavior: DistanceCameraBehavior
      type: "center"
      km: number
      /**
       * Body the camera is stopping short of.
       * Zoom keeps the same nose gap while travel stays paused on this id.
       */
      approachStopId?: string
    }
  | {
      behavior: DistanceCameraBehavior
      type: "home"
      /** Re-apply home once when the distance scale updates (fit buttons). */
      followScale?: boolean
    }

/**
 * Screen x of a world distance (km from the Sun).
 * `gutterCenterX` is the viewport x at the middle of the space between sidebars.
 */
export function worldKmToScreenX(
  km: number,
  cameraCenterKm: number,
  gutterCenterX: number,
  pxPerKmDistance: number
): number {
  if (!(pxPerKmDistance > 0) || !Number.isFinite(pxPerKmDistance)) {
    return gutterCenterX
  }
  return gutterCenterX + (km - cameraCenterKm) * pxPerKmDistance
}

/** World km under a viewport x. */
export function screenXToWorldKm(
  screenX: number,
  cameraCenterKm: number,
  gutterCenterX: number,
  pxPerKmDistance: number
): number {
  if (!(pxPerKmDistance > 0) || !Number.isFinite(pxPerKmDistance)) {
    return cameraCenterKm
  }
  return cameraCenterKm + (screenX - gutterCenterX) / pxPerKmDistance
}

/**
 * Camera km that places the Sun (`km = 0`) at `insetPadPx` inside the left edge
 * of the gutter. Returns 0 when the gutter is too narrow for that pad.
 */
export function initialCameraCenterKm(
  gutterWidthPx: number,
  insetPadPx: number,
  pxPerKmDistance: number
): number {
  if (!(pxPerKmDistance > 0) || !(gutterWidthPx > 0)) return 0
  const raw = (gutterWidthPx / 2 - insetPadPx) / pxPerKmDistance
  if (!Number.isFinite(raw)) return 0
  return Math.max(0, raw)
}

/**
 * Lowest camera km that still keeps the Sun from sliding right of the left pad.
 * Same value as {@link initialCameraCenterKm}.
 */
export function minCameraCenterKm(
  gutterWidthPx: number,
  insetPadPx: number,
  pxPerKmDistance: number
): number {
  return initialCameraCenterKm(gutterWidthPx, insetPadPx, pxPerKmDistance)
}

export function clampCameraCenterKm(
  cameraCenterKm: number,
  gutterWidthPx: number,
  insetPadPx: number,
  pxPerKmDistance: number
): number {
  const min = minCameraCenterKm(gutterWidthPx, insetPadPx, pxPerKmDistance)
  if (!Number.isFinite(cameraCenterKm)) return min
  return Math.max(min, cameraCenterKm)
}

/**
 * Keep `anchorKm` under `anchorScreenX` after `pxPerKmDistance` changes.
 * Returns the camera km that preserves that screen point.
 */
export function anchorCameraAfterZoom(opts: {
  anchorKm: number
  anchorScreenX: number
  gutterCenterX: number
  pxPerKmDistance: number
}): number {
  const { anchorKm, anchorScreenX, gutterCenterX, pxPerKmDistance } = opts
  if (!(pxPerKmDistance > 0) || !Number.isFinite(anchorKm)) return anchorKm
  return anchorKm - (anchorScreenX - gutterCenterX) / pxPerKmDistance
}

/**
 * Drag the map by `deltaScreenPx` (positive = finger moved right = look toward the Sun).
 */
export function panCameraByScreenPx(
  cameraCenterKm: number,
  deltaScreenPx: number,
  pxPerKmDistance: number
): number {
  if (!(pxPerKmDistance > 0) || !Number.isFinite(deltaScreenPx)) {
    return cameraCenterKm
  }
  return cameraCenterKm - deltaScreenPx / pxPerKmDistance
}

export function isScreenIntervalVisible(
  screenX: number,
  halfExtentPx: number,
  viewportW: number,
  marginPx: number = DISTANCE_VIEW_CULL_MARGIN_PX
): boolean {
  if (!Number.isFinite(screenX) || !Number.isFinite(halfExtentPx)) return false
  const left = screenX - Math.max(0, halfExtentPx)
  const right = screenX + Math.max(0, halfExtentPx)
  return right >= -marginPx && left <= viewportW + marginPx
}

const REGION_LABEL_EDGE_GAP_PX = 4
const MIN_REGION_SPAN_PX = 6
const MAX_VISIBLE_REGION_LABELS = 32

/**
 * Screen-x centers of region name labels that fall in the viewport.
 * Steps by `labelIntervalPx` from the region's inner edge, but only visits
 * indexes inside the visible slice (safe at high zoom).
 */
export function visibleRegionLabelCenters(opts: {
  innerKm: number
  outerKm: number
  labelIntervalPx: number
  labelWidthPx: number
  cameraCenterKm: number
  gutterCenterX: number
  pxPerKmDistance: number
  viewportW: number
  marginPx?: number
  edgeGapPx?: number
}): number[] {
  const {
    innerKm,
    outerKm,
    labelIntervalPx,
    labelWidthPx,
    cameraCenterKm,
    gutterCenterX,
    pxPerKmDistance,
    viewportW,
  } = opts
  const margin = opts.marginPx ?? 0
  const gap = opts.edgeGapPx ?? REGION_LABEL_EDGE_GAP_PX
  if (!(pxPerKmDistance > 0) || !(labelIntervalPx > 0)) return []
  if (!Number.isFinite(innerKm) || !Number.isFinite(outerKm)) return []

  const xInner = worldKmToScreenX(
    innerKm,
    cameraCenterKm,
    gutterCenterX,
    pxPerKmDistance
  )
  const xOuter = worldKmToScreenX(
    outerKm,
    cameraCenterKm,
    gutterCenterX,
    pxPerKmDistance
  )
  if (!(xOuter > xInner)) return []

  const lw = Math.max(0, labelWidthPx)
  const minCenter = xInner + gap + lw / 2
  const maxCenter = xOuter - gap - lw / 2
  if (maxCenter < minCenter) return []

  const visMin = Math.max(minCenter, -margin)
  const visMax = Math.min(maxCenter, viewportW + margin)
  if (visMax < visMin) return []

  const origin = xInner + labelIntervalPx / 2
  let n0 = Math.ceil((visMin - origin) / labelIntervalPx - 1e-6)
  let n1 = Math.floor((visMax - origin) / labelIntervalPx + 1e-6)
  if (n1 < n0) return []
  if (n1 - n0 + 1 > MAX_VISIBLE_REGION_LABELS) {
    const mid = Math.round((n0 + n1) / 2)
    n0 = mid - Math.floor(MAX_VISIBLE_REGION_LABELS / 2)
    n1 = n0 + MAX_VISIBLE_REGION_LABELS - 1
  }

  const centers: number[] = []
  for (let n = n0; n <= n1; n++) {
    const cx = origin + n * labelIntervalPx
    if (cx < minCenter - 0.5 || cx > maxCenter + 0.5) continue
    const left = cx - lw / 2
    const right = cx + lw / 2
    if (left < xInner + gap - 0.5 || right > xOuter - gap + 0.5) continue
    centers.push(cx)
  }
  return centers
}

export type VisibleRegionLayout = {
  /** Clamped line start (viewport, with margin). */
  lineX1: number
  lineX2: number
  segments: Array<{ x1: number; x2: number }>
  labelCenters: number[]
  /** True inner edge, when it sits inside the padded viewport. */
  innerTickX: number | null
  outerTickX: number | null
}

/**
 * Visible slice of a distance region: line segments with gaps for labels,
 * and ticks only when the real inner/outer edge is on screen.
 */
export function layoutVisibleDistanceRegion(opts: {
  innerKm: number
  outerKm: number
  labelIntervalPx: number
  labelWidthPx: number
  cameraCenterKm: number
  gutterCenterX: number
  pxPerKmDistance: number
  viewportW: number
  marginPx?: number
}): VisibleRegionLayout | null {
  const margin = opts.marginPx ?? 0
  const gap = REGION_LABEL_EDGE_GAP_PX
  if (!(opts.pxPerKmDistance > 0)) return null

  const xInner = worldKmToScreenX(
    opts.innerKm,
    opts.cameraCenterKm,
    opts.gutterCenterX,
    opts.pxPerKmDistance
  )
  const xOuter = worldKmToScreenX(
    opts.outerKm,
    opts.cameraCenterKm,
    opts.gutterCenterX,
    opts.pxPerKmDistance
  )
  if (!Number.isFinite(xInner) || !Number.isFinite(xOuter)) return null
  if (xOuter - xInner < MIN_REGION_SPAN_PX) return null

  const lineX1 = Math.max(xInner, -margin)
  const lineX2 = Math.min(xOuter, opts.viewportW + margin)
  if (lineX2 - lineX1 < 0.5) return null

  const labelCenters = visibleRegionLabelCenters({ ...opts, marginPx: margin })
  const lw = Math.max(0, opts.labelWidthPx)
  const segments: Array<{ x1: number; x2: number }> = []
  let cursor = lineX1
  for (const cx of labelCenters) {
    const left = cx - lw / 2 - gap
    const right = cx + lw / 2 + gap
    const segEnd = Math.min(lineX2, left)
    if (segEnd > cursor + 0.5) segments.push({ x1: cursor, x2: segEnd })
    cursor = Math.max(cursor, right)
  }
  if (lineX2 > cursor + 0.5) segments.push({ x1: cursor, x2: lineX2 })

  const tickPad = margin + 8
  return {
    lineX1,
    lineX2,
    segments,
    labelCenters,
    innerTickX:
      xInner >= -tickPad && xInner <= opts.viewportW + tickPad ? xInner : null,
    outerTickX:
      xOuter >= -tickPad && xOuter <= opts.viewportW + tickPad ? xOuter : null,
  }
}

/** Logarithmic 0..1 position from the Sun out to `maxKm`. */
export function minimapTFromKm(
  km: number,
  maxKm: number,
  refKm: number
): number {
  if (!(maxKm > 0) || !(refKm > 0)) return 0
  const denom = Math.log1p(maxKm / refKm)
  if (!(denom > 0)) return 0
  const clamped = Math.min(maxKm, Math.max(0, km))
  return Math.log1p(clamped / refKm) / denom
}

/** Inverse of {@link minimapTFromKm}. */
export function kmFromMinimapT(
  t: number,
  maxKm: number,
  refKm: number
): number {
  if (!(maxKm > 0) || !(refKm > 0)) return 0
  const clamped = Math.min(1, Math.max(0, t))
  const denom = Math.log1p(maxKm / refKm)
  return refKm * Math.expm1(clamped * denom)
}
