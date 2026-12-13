import { worldKmToScreenX } from "./distance-camera"

/** Max prev/next card width: `max-w-[14rem]` at 16px per rem. */
const NEIGHBOR_CARD_WIDTH_PX = 224
/** Extra reach so a disk and its label count as under the card. */
const NEIGHBOR_CARD_BODY_PAD_PX = 36

export type DistanceNeighborStop = {
  canvasId: string
  name: string
  km: number
}

export type DistanceNeighborPair = {
  previous: DistanceNeighborStop | null
  next: DistanceNeighborStop | null
}

function sortedStops(
  stops: readonly DistanceNeighborStop[]
): DistanceNeighborStop[] {
  return stops
    .filter((stop) => Number.isFinite(stop.km))
    .slice()
    .sort((a, b) => a.km - b.km || a.name.localeCompare(b.name))
}

/**
 * Nearest visible body sunward of `anchorKm`, and the nearest farther out.
 * Pass the selected body's id so that body is not offered as a destination.
 */
export function pickDistanceNeighbors(
  stops: readonly DistanceNeighborStop[],
  anchorKm: number,
  excludeCanvasId?: string | null
): DistanceNeighborPair {
  if (!Number.isFinite(anchorKm)) {
    return { previous: null, next: null }
  }
  let previous: DistanceNeighborStop | null = null
  let next: DistanceNeighborStop | null = null
  for (const stop of sortedStops(stops)) {
    if (excludeCanvasId != null && stop.canvasId === excludeCanvasId) continue
    if (stop.km < anchorKm - 1) previous = stop
    else if (next == null && stop.km > anchorKm + 1) next = stop
  }
  return { previous, next }
}

/** Km span currently inside the gutter, centered on the camera. */
export function screenKmSpan(
  centerKm: number,
  gutterWidthPx: number,
  pxPerKmDistance: number
): { leftKm: number; rightKm: number } | null {
  if (!Number.isFinite(centerKm) || centerKm < 0) return null
  if (!(gutterWidthPx > 0) || !(pxPerKmDistance > 0)) return null
  const halfKm = gutterWidthPx / 2 / pxPerKmDistance
  if (!Number.isFinite(halfKm)) return null
  return { leftKm: centerKm - halfKm, rightKm: centerKm + halfKm }
}

/**
 * Body just off the left edge of the screen, and the body just off the right edge.
 * Bodies already on screen are not destinations.
 */
export function pickOffScreenNeighbors(
  stops: readonly DistanceNeighborStop[],
  screenLeftKm: number,
  screenRightKm: number
): DistanceNeighborPair {
  if (!Number.isFinite(screenLeftKm) || !Number.isFinite(screenRightKm)) {
    return { previous: null, next: null }
  }
  const left = Math.min(screenLeftKm, screenRightKm)
  const right = Math.max(screenLeftKm, screenRightKm)
  let previous: DistanceNeighborStop | null = null
  let next: DistanceNeighborStop | null = null
  for (const stop of sortedStops(stops)) {
    if (stop.km < left) previous = stop
    else if (next == null && stop.km > right) next = stop
  }
  return { previous, next }
}

/**
 * True when a prev/next card on the vertical middle would sit on a body.
 * Screen x is measured from the left edge of the gutter.
 * A zoomed-in world stays near the middle, so its center misses the side slots.
 */
export function neighborCardCoversBody(
  stops: readonly { km: number }[],
  centerKm: number,
  gutterWidthPx: number,
  pxPerKmDistance: number,
  side: "previous" | "next"
): boolean {
  if (
    !Number.isFinite(centerKm) ||
    !(gutterWidthPx > 0) ||
    !(pxPerKmDistance > 0)
  ) {
    return false
  }
  const slot = NEIGHBOR_CARD_WIDTH_PX + NEIGHBOR_CARD_BODY_PAD_PX
  const slotStart = side === "previous" ? 0 : Math.max(0, gutterWidthPx - slot)
  const slotEnd =
    side === "previous" ? Math.min(gutterWidthPx, slot) : gutterWidthPx
  const gutterCenterX = gutterWidthPx / 2
  for (const stop of stops) {
    if (!Number.isFinite(stop.km)) continue
    const x = worldKmToScreenX(
      stop.km,
      centerKm,
      gutterCenterX,
      pxPerKmDistance
    )
    if (x >= slotStart && x <= slotEnd) return true
  }
  return false
}
