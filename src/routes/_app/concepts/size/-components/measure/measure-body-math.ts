/** Exact ratio of diameters (target ÷ unit). */
export function bodyDiameterRatio(targetKm: number, unitKm: number): number {
  return targetKm / unitKm
}

const MAX_TILED_UNIT_DISKS = 96

/**
 * Horizontal centers (px) for unit disks drawn edge-to-edge across the target's
 * diameter. When there are too many for `MAX_TILED_UNIT_DISKS`, centers are
 * sampled evenly along the chord (label still uses exact `ratio`).
 */
export function diskCentersAlongTargetDiameter(
  cx: number,
  targetRadiusPx: number,
  unitDiameterPx: number,
  ratio: number
): number[] {
  const Du = unitDiameterPx
  const ru = Du / 2
  const R = targetRadiusPx
  if (!(Du > 0) || !(R > 0)) return []

  const fullCount = Math.max(0, Math.floor(ratio))
  if (fullCount <= 0) return []

  const maxDraw = Math.min(fullCount, MAX_TILED_UNIT_DISKS)
  if (maxDraw <= 0) return []

  if (fullCount <= MAX_TILED_UNIT_DISKS) {
    const centers: number[] = []
    for (let k = 0; k < fullCount; k++) {
      centers.push(cx - R + ru + k * Du)
    }
    return centers
  }

  const left = cx - R + ru
  const right = cx + R - ru
  if (right <= left) return [cx]

  const centers: number[] = []
  for (let i = 0; i < maxDraw; i++) {
    const t = maxDraw === 1 ? 0 : i / (maxDraw - 1)
    centers.push(left + t * (right - left))
  }
  return centers
}

/** Display string for the measure label (≤1 decimal, no grouping). */
export function formatMeasureRatioForLabel(ratio: number): string {
  return ratio.toLocaleString("en-US", {
    maximumFractionDigits: 1,
    useGrouping: false,
  })
}

/** Gap between a measured disk (or the unit row) and the ratio label baseline. */
export const MEASURE_RATIO_LABEL_GAP_PX = 10

/**
 * Unit-disk centers along the part of the target that is on screen.
 * When the left limb is off-screen (the Sun sliver), disks pack against the
 * right limb so the row stays in the visible chord. At most
 * `MAX_TILED_UNIT_DISKS` centers are returned.
 */
export function visibleDiskCentersAlongTargetDiameter(
  cx: number,
  targetRadiusPx: number,
  unitDiameterPx: number,
  ratio: number,
  viewportLeft: number,
  viewportRight: number
): number[] {
  const diameter = unitDiameterPx
  const unitRadius = diameter / 2
  const targetRadius = targetRadiusPx
  if (!(diameter > 0) || !(targetRadius > 0)) return []
  if (!(viewportRight > viewportLeft)) return []

  const fullCount = Math.max(0, Math.floor(ratio))
  if (fullCount <= 0) return []

  const diskLeft = cx - targetRadius
  const diskRight = cx + targetRadius
  const visibleLeft = Math.max(diskLeft, viewportLeft)
  const visibleRight = Math.min(diskRight, viewportRight)
  if (!(visibleRight > visibleLeft)) return []

  const intersectsViewport = (center: number) =>
    center + unitRadius > viewportLeft && center - unitRadius < viewportRight

  if (diskLeft >= viewportLeft) {
    return diskCentersAlongTargetDiameter(
      cx,
      targetRadius,
      diameter,
      ratio
    ).filter(intersectsViewport)
  }

  const anchorRight = Math.min(diskRight, viewportRight)
  const fitCount = Math.floor((anchorRight - visibleLeft) / diameter)
  if (fitCount > MAX_TILED_UNIT_DISKS) {
    return sampleCenters(
      visibleLeft + unitRadius,
      anchorRight - unitRadius,
      MAX_TILED_UNIT_DISKS
    )
  }

  const drawCount = fitCount > 0 ? Math.min(fullCount, fitCount) : 1
  const centers: number[] = []
  for (let index = 0; index < drawCount; index++) {
    const center = anchorRight - unitRadius - index * diameter
    if (intersectsViewport(center)) centers.push(center)
  }
  centers.sort((a, b) => a - b)
  return centers
}

function sampleCenters(left: number, right: number, count: number): number[] {
  if (!(count > 0)) return []
  if (!(right > left)) return [(left + right) / 2]
  const centers: number[] = []
  for (let index = 0; index < count; index++) {
    const t = count === 1 ? 0.5 : index / (count - 1)
    centers.push(left + t * (right - left))
  }
  return centers
}

export type MeasureRatioLabelInput = {
  cx: number
  cy: number
  targetRadiusPx: number
  unitDiameterPx: number
  labelWidth: number
  labelHeight: number
  viewportLeft: number
  viewportTop: number
  viewportRight: number
  viewportBottom: number
}

/**
 * Baseline point for the ratio label (center x, bottom y).
 * Sits above the disk when that point is on screen. Otherwise it sits in the
 * visible horizontal span, just above the unit-disk row.
 */
export function measureRatioLabelPosition(input: MeasureRatioLabelInput): {
  x: number
  y: number
} {
  const diskTop = input.cy - input.targetRadiusPx
  const topOnScreen =
    diskTop >= input.viewportTop && diskTop <= input.viewportBottom
  const centerOnScreen =
    input.cx >= input.viewportLeft && input.cx <= input.viewportRight

  let x = input.cx
  let y = diskTop - MEASURE_RATIO_LABEL_GAP_PX
  let spanLeft = input.viewportLeft
  let spanRight = input.viewportRight

  if (!topOnScreen || !centerOnScreen) {
    const diskLeft = input.cx - input.targetRadiusPx
    const diskRight = input.cx + input.targetRadiusPx
    const visibleLeft = Math.max(diskLeft, input.viewportLeft)
    const visibleRight = Math.min(diskRight, input.viewportRight)
    if (visibleRight > visibleLeft) {
      spanLeft = visibleLeft
      spanRight = visibleRight
    }
    x = (spanLeft + spanRight) / 2
    const unitTop = input.cy - Math.max(input.unitDiameterPx, 0) / 2
    y = unitTop - MEASURE_RATIO_LABEL_GAP_PX
  }

  x = clampLabelCenterX(x, input.labelWidth, spanLeft, spanRight)
  x = clampLabelCenterX(
    x,
    input.labelWidth,
    input.viewportLeft,
    input.viewportRight
  )

  const minY = input.viewportTop + Math.max(input.labelHeight, 0)
  const maxY = input.viewportBottom
  if (y < minY) y = minY
  if (y > maxY) y = maxY
  return { x, y }
}

function clampLabelCenterX(
  x: number,
  labelWidth: number,
  left: number,
  right: number
): number {
  const half = Math.max(labelWidth, 0) / 2
  const min = left + half
  const max = right - half
  if (!(max > min)) return (left + right) / 2
  return Math.min(max, Math.max(min, x))
}
