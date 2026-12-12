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
