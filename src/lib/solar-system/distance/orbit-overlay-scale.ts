/** Share of the fit width the closest-to-farthest span should fill. */
const ORBIT_FIT_SPAN_FRACTION = 0.55
/** Below this drawn span, the orbit is too round to separate the two points. */
const NEARLY_CIRCULAR_SPAN_PX = 24

export type OrbitRangeFitView = {
  /** Distance scale that draws the closest-to-farthest span at the target size. */
  pxPerKm: number
  /** World km (from the Sun) at the middle of the span. */
  centerKm: number
  /** Span width in CSS pixels after clamping the scale. */
  spanPx: number
  /** True when the clamped span is still too small to read as two points. */
  nearlyCircular: boolean
}

/**
 * Scale and camera center that put a body's closest and farthest points on screen.
 * `periKm` and `apoKm` are distances from the parent, not from the Sun.
 * For a moon, `parentWorldKm` is the parent's distance from the Sun. For a
 * Sun-orbiter, pass 0.
 */
export function computeOrbitRangeFitView(input: {
  parentWorldKm: number
  periKm: number
  apoKm: number
  fitWidthPx: number
  minPxPerKm: number
  maxPxPerKm: number
}): OrbitRangeFitView | null {
  const { parentWorldKm, periKm, apoKm, fitWidthPx, minPxPerKm, maxPxPerKm } =
    input
  if (
    !Number.isFinite(parentWorldKm) ||
    !Number.isFinite(periKm) ||
    !Number.isFinite(apoKm) ||
    !(fitWidthPx > 0) ||
    !(minPxPerKm > 0) ||
    !(maxPxPerKm >= minPxPerKm) ||
    periKm < 0 ||
    apoKm < 0
  ) {
    return null
  }

  const spanKm = Math.abs(apoKm - periKm)
  const targetSpanPx = fitWidthPx * ORBIT_FIT_SPAN_FRACTION
  const rawPxPerKm = spanKm > 0 ? targetSpanPx / spanKm : maxPxPerKm
  const pxPerKm = Math.min(maxPxPerKm, Math.max(minPxPerKm, rawPxPerKm))
  return {
    pxPerKm,
    centerKm: parentWorldKm + (periKm + apoKm) / 2,
    spanPx: spanKm * pxPerKm,
    nearlyCircular: spanKm * pxPerKm < NEARLY_CIRCULAR_SPAN_PX,
  }
}
