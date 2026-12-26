import {
  MARCH_EQUINOX_DAY,
  JUNE_SOLSTICE_DAY,
  SEPTEMBER_EQUINOX_DAY,
  DECEMBER_SOLSTICE_DAY,
  orbitPoint,
  teachingMonthLabels,
  type TeachingMonthName,
} from "./tilt-model"

/** Axis length compared with the disk box. Matches the tilt graphic. */
const AXIS_SCALE = 1.35
const BAND_RING_OFFSET = 11
const MIN_ORBIT_RX = 72
const MIN_ORBIT_RY = 44
const EDGE_GAP = 8

export type SeasonsLayoutBox = {
  left: number
  top: number
  right: number
  bottom: number
}

export type SeasonsOrbitLayoutInput = {
  width: number
  height: number
  stationaryQuarters: boolean
  showSeasonLabels: boolean
}

export type SeasonsOrbitLayout = {
  mode: "grid" | "orbit"
  earthSizePx: number
  sunSizePx: number
  cx: number
  cy: number
  rx: number
  ry: number
  monthOutwardPx: number
  northIconOutwardPx: number
  southIconOutwardPx: number
  compact: boolean
  abbreviateMonths: boolean
  hudLabels: boolean
  cardWidthPx: number
  cardHeightPx: number
  captionTopPx: number
  captionBottomPx: number
  gridEarthSizePx: number
  gridSunSizePx: number
  gridStackGapPx: number
  gridArrangement: "stack" | "row"
}

export type SeasonsMonthPlacement = {
  name: TeachingMonthName
  label: string
  day: number
  x: number
  y: number
  box: SeasonsLayoutBox
}

export type SeasonsQuarterCards = {
  day: number
  north: SeasonsLayoutBox
  south: SeasonsLayoutBox
}

const QUARTER_DAYS = [
  MARCH_EQUINOX_DAY,
  JUNE_SOLSTICE_DAY,
  SEPTEMBER_EQUINOX_DAY,
  DECEMBER_SOLSTICE_DAY,
] as const

const MONTH_SHORT: Record<TeachingMonthName, string> = {
  January: "Jan",
  February: "Feb",
  March: "Mar",
  April: "Apr",
  May: "May",
  June: "Jun",
  July: "Jul",
  August: "Aug",
  September: "Sep",
  October: "Oct",
  November: "Nov",
  December: "Dec",
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function halfAxis(earthSizePx: number): number {
  return (earthSizePx * AXIS_SCALE) / 2
}

function boxesOverlap(
  a: SeasonsLayoutBox,
  b: SeasonsLayoutBox,
  pad = 0
): boolean {
  return !(
    a.right + pad <= b.left ||
    b.right + pad <= a.left ||
    a.bottom + pad <= b.top ||
    b.bottom + pad <= a.top
  )
}

function boxFromCenter(
  x: number,
  y: number,
  width: number,
  height: number
): SeasonsLayoutBox {
  return {
    left: x - width / 2,
    top: y - height / 2,
    right: x + width / 2,
    bottom: y + height / 2,
  }
}

function monthLabelSize(
  name: TeachingMonthName,
  compact: boolean,
  abbreviate: boolean
): { w: number; h: number; label: string } {
  const label = abbreviate ? MONTH_SHORT[name] : name
  const font = compact ? 10 : 12
  return {
    label,
    w: Math.ceil(label.length * font * 0.62) + 2,
    h: compact ? 14 : 16,
  }
}

function orbitOffsetPoint(
  day: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  radialOffset: number
): { x: number; y: number } {
  const point = orbitPoint(day, cx, cy, rx, ry)
  const dx = point.x - cx
  const dy = point.y - cy
  const length = Math.hypot(dx, dy) || 1
  return {
    x: point.x + (dx / length) * radialOffset,
    y: point.y + (dy / length) * radialOffset,
  }
}

function earthSizeForCanvas(
  width: number,
  height: number,
  stationaryQuarters: boolean,
  compact: boolean
): number {
  const max = stationaryQuarters ? 168 : 176
  const min = compact ? 56 : width < 520 ? 88 : 120
  return Math.round(
    clamp(
      Math.min(width * (stationaryQuarters ? 0.18 : 0.2), height * 0.24),
      min,
      max
    )
  )
}

function cardSize(compact: boolean, tight = false): { w: number; h: number } {
  if (tight) return { w: 108, h: 50 }
  return compact ? { w: 124, h: 68 } : { w: 168, h: 90 }
}

function captionBands(
  width: number,
  height: number,
  compact: boolean
): { top: number; bottom: number } {
  if (height < 360) return { top: 22, bottom: 20 }
  if (compact || width < 720) return { top: 40, bottom: 28 }
  return { top: 52, bottom: 32 }
}

function iconSize(compact: boolean): number {
  return compact ? 22 : 28
}

function monthOutwardFor(
  earthSizePx: number,
  compact: boolean,
  monthH: number
): number {
  const iconReach =
    BAND_RING_OFFSET + (compact ? 16 : 22) + iconSize(compact) / 2
  return (
    Math.max(halfAxis(earthSizePx), iconReach) +
    earthSizePx * 0.28 +
    10 +
    monthH / 2
  )
}

function tryOrbitLayout(
  input: SeasonsOrbitLayoutInput,
  compact: boolean,
  abbreviateMonths: boolean,
  earthSizePx: number
): SeasonsOrbitLayout | null {
  const { width, height, stationaryQuarters } = input
  const cards = cardSize(compact)
  const captions = captionBands(width, height, compact)
  const sampleMonth = monthLabelSize("September", compact, abbreviateMonths)
  const monthOutwardPx = monthOutwardFor(earthSizePx, compact, sampleMonth.h)
  const hudLabels = !stationaryQuarters
  const cardPadX = stationaryQuarters ? cards.w + 10 : 0
  const cardPadY = stationaryQuarters ? cards.h + 10 : 0
  const hudBottom = hudLabels && height >= 360 ? cards.h + 16 : 0
  const hudLeft = hudLabels && height < 360 ? cards.w + 12 : 0
  const padX = monthOutwardPx + sampleMonth.w / 2 + cardPadX + EDGE_GAP
  const padY =
    monthOutwardPx + sampleMonth.h / 2 + cardPadY + EDGE_GAP + captions.top / 4
  const cx = hudLeft + (width - hudLeft) / 2
  const cy =
    captions.top + (height - captions.top - captions.bottom - hudBottom) / 2
  const maxRx = Math.min(cx - hudLeft - padX, width - cx - padX)
  const maxRy =
    Math.min(cy - captions.top, height - captions.bottom - hudBottom - cy) -
    padY
  const rx = Math.min(width * 0.42, maxRx)
  const ry = Math.min(height * 0.42, maxRy)
  if (rx < MIN_ORBIT_RX || ry < MIN_ORBIT_RY) return null
  const sunSizePx = Math.round(
    clamp(Math.min(72, ry * 0.85, rx * 0.45), 28, 72)
  )
  return {
    mode: "orbit",
    earthSizePx,
    sunSizePx,
    cx,
    cy,
    rx,
    ry,
    monthOutwardPx,
    northIconOutwardPx: BAND_RING_OFFSET + (compact ? 16 : 22),
    southIconOutwardPx: -(BAND_RING_OFFSET + (compact ? 16 : 22)),
    compact,
    abbreviateMonths,
    hudLabels,
    cardWidthPx: cards.w,
    cardHeightPx: cards.h,
    captionTopPx: captions.top,
    captionBottomPx: captions.bottom + hudBottom,
    gridEarthSizePx: earthSizePx,
    gridSunSizePx: height < 420 ? 40 : 64,
    gridStackGapPx: compact ? 4 : 6,
    gridArrangement: "stack",
  }
}

function gridArrangementFor(width: number, height: number): "stack" | "row" {
  return height < 480 && width >= 600 ? "row" : "stack"
}

function gridEarthSize(
  width: number,
  height: number,
  compact: boolean
): number {
  const arrangement = gridArrangementFor(width, height)
  const tight = height < 480
  const sun = arrangement === "row" ? 0 : height < 420 ? 36 : 64
  const captions = captionBands(width, height, compact)
  const cards = cardSize(true, tight)
  const rowH =
    arrangement === "row"
      ? height - captions.bottom - 12
      : (height - sun - captions.bottom - 16) / 2
  const rowW = arrangement === "row" ? width / 4 : width / 2
  const stackH = cards.h * 2 + 8
  const axisPad = 10
  const available = rowH - stackH - 20 - axisPad * 2
  return Math.round(
    clamp(Math.min(rowW * 0.34, available / AXIS_SCALE), 36, 120)
  )
}

function fallbackOrbit(input: SeasonsOrbitLayoutInput): SeasonsOrbitLayout {
  const { width, height, stationaryQuarters } = input
  const compact = width < 900 || height < 640
  const earthSizePx = earthSizeForCanvas(
    width,
    height,
    stationaryQuarters,
    compact
  )
  const captions = captionBands(width, height, compact)
  const cx = width / 2
  const cy = height / 2
  const pad = 20
  return {
    mode: "orbit",
    earthSizePx,
    sunSizePx: 72,
    cx,
    cy,
    rx: Math.max(MIN_ORBIT_RX, Math.min(width * 0.36, cx - pad)),
    ry: Math.max(MIN_ORBIT_RY, Math.min(height * 0.34, cy - pad)),
    monthOutwardPx: earthSizePx * 1.05,
    northIconOutwardPx: BAND_RING_OFFSET + 22,
    southIconOutwardPx: -(BAND_RING_OFFSET + 22),
    compact,
    abbreviateMonths: false,
    hudLabels: false,
    cardWidthPx: 168,
    cardHeightPx: 90,
    captionTopPx: captions.top,
    captionBottomPx: captions.bottom,
    gridEarthSizePx: earthSizePx,
    gridSunSizePx: 64,
    gridStackGapPx: 6,
    gridArrangement: "stack",
  }
}

/** Fit the seasons orbit, month clock, and cards to the canvas. */
export function computeSeasonsOrbitLayout(
  input: SeasonsOrbitLayoutInput
): SeasonsOrbitLayout {
  const width = Math.max(1, input.width)
  const height = Math.max(1, input.height)
  const next = { ...input, width, height }
  if (!input.showSeasonLabels) return fallbackOrbit(next)

  const compactGuess = width < 980 || height < 700
  const earthGuess = earthSizeForCanvas(
    width,
    height,
    input.stationaryQuarters,
    compactGuess
  )
  const attempts: Array<{
    compact: boolean
    abbreviate: boolean
    earth: number
  }> = [
    { compact: compactGuess, abbreviate: false, earth: earthGuess },
    {
      compact: compactGuess,
      abbreviate: false,
      earth: Math.min(earthGuess, 148),
    },
    {
      compact: compactGuess,
      abbreviate: false,
      earth: Math.min(earthGuess, 132),
    },
    { compact: true, abbreviate: false, earth: Math.min(earthGuess, 120) },
    { compact: true, abbreviate: false, earth: Math.min(earthGuess, 112) },
    { compact: true, abbreviate: true, earth: Math.min(earthGuess, 96) },
    { compact: true, abbreviate: true, earth: 72 },
    { compact: true, abbreviate: true, earth: 56 },
  ]

  if (input.stationaryQuarters) {
    for (const attempt of attempts) {
      const layout = tryOrbitLayout(
        next,
        attempt.compact,
        attempt.abbreviate,
        attempt.earth
      )
      if (layout && layoutClearsBodies(layout)) return layout
    }
    const compact = true
    const tight = height < 480
    const gridEarth = gridEarthSize(width, height, compact)
    const cards = cardSize(true, tight)
    return {
      mode: "grid",
      earthSizePx: gridEarth,
      sunSizePx: height < 420 ? 36 : 64,
      cx: width / 2,
      cy: height / 2,
      rx: 0,
      ry: 0,
      monthOutwardPx: 0,
      northIconOutwardPx: 0,
      southIconOutwardPx: 0,
      compact,
      abbreviateMonths: false,
      hudLabels: false,
      cardWidthPx: cards.w,
      cardHeightPx: cards.h,
      captionTopPx: captionBands(width, height, compact).top,
      captionBottomPx: captionBands(width, height, compact).bottom,
      gridEarthSizePx: gridEarth,
      gridSunSizePx: height < 420 ? 36 : 64,
      gridStackGapPx: 4,
      gridArrangement: gridArrangementFor(width, height),
    }
  }

  for (const attempt of attempts) {
    const layout = tryOrbitLayout(
      next,
      attempt.compact,
      attempt.abbreviate,
      attempt.earth
    )
    if (layout && layoutClearsBodies(layout)) return layout
  }

  const earthSizePx = 48
  const compact = true
  const abbreviateMonths = true
  const cards = cardSize(compact)
  const captions = captionBands(width, height, compact)
  const sampleMonth = monthLabelSize("September", compact, abbreviateMonths)
  const monthOutwardPx = monthOutwardFor(earthSizePx, compact, sampleMonth.h)
  const hudLeft = height < 360 ? cards.w + 12 : 0
  const cx = hudLeft + (width - hudLeft) / 2
  const cy = height / 2
  const rx = Math.max(
    36,
    Math.min(
      cx - hudLeft - (monthOutwardPx + sampleMonth.w / 2 + EDGE_GAP),
      width - cx - (monthOutwardPx + sampleMonth.w / 2 + EDGE_GAP)
    )
  )
  const ry = Math.max(
    28,
    height / 2 - (monthOutwardPx + sampleMonth.h / 2 + captions.top / 3)
  )
  return {
    mode: "orbit",
    earthSizePx,
    sunSizePx: Math.round(clamp(Math.min(ry * 0.8, rx * 0.4), 24, 56)),
    cx,
    cy,
    rx,
    ry,
    monthOutwardPx,
    northIconOutwardPx: BAND_RING_OFFSET + 16,
    southIconOutwardPx: -(BAND_RING_OFFSET + 16),
    compact,
    abbreviateMonths,
    hudLabels: true,
    cardWidthPx: cards.w,
    cardHeightPx: cards.h,
    captionTopPx: captions.top,
    captionBottomPx: captions.bottom,
    gridEarthSizePx: earthSizePx,
    gridSunSizePx: 40,
    gridStackGapPx: 4,
    gridArrangement: "stack",
  }
}

export function seasonsMonthPlacements(
  layout: SeasonsOrbitLayout
): SeasonsMonthPlacement[] {
  if (layout.mode !== "orbit") return []
  return teachingMonthLabels().map((month) => {
    const size = monthLabelSize(
      month.name,
      layout.compact,
      layout.abbreviateMonths
    )
    const point = orbitOffsetPoint(
      month.day,
      layout.cx,
      layout.cy,
      layout.rx,
      layout.ry,
      layout.monthOutwardPx
    )
    return {
      name: month.name,
      label: size.label,
      day: month.day,
      x: point.x,
      y: point.y,
      box: boxFromCenter(point.x, point.y, size.w, size.h),
    }
  })
}

function cardPairBoxes(
  anchorX: number,
  anchorY: number,
  layout: SeasonsOrbitLayout,
  axis: "horizontal" | "vertical"
): { north: SeasonsLayoutBox; south: SeasonsLayoutBox } {
  const w = layout.cardWidthPx
  const h = layout.cardHeightPx
  const gap = 8
  if (axis === "horizontal") {
    return {
      north: boxFromCenter(anchorX - (w + gap) / 2, anchorY, w, h),
      south: boxFromCenter(anchorX + (w + gap) / 2, anchorY, w, h),
    }
  }
  return {
    north: boxFromCenter(anchorX, anchorY - (h + gap) / 2, w, h),
    south: boxFromCenter(anchorX, anchorY + (h + gap) / 2, w, h),
  }
}

/** Four-season cards sit outside the month ring, lined up with each quarter Earth. */
export function seasonsQuarterCardPlacements(
  layout: SeasonsOrbitLayout
): SeasonsQuarterCards[] {
  if (layout.mode !== "orbit" || layout.hudLabels) return []
  const months = seasonsMonthPlacements(layout)
  return QUARTER_DAYS.map((day) => {
    const earth = orbitPoint(day, layout.cx, layout.cy, layout.rx, layout.ry)
    const dx = earth.x - layout.cx
    const dy = earth.y - layout.cy
    const horizontal = Math.abs(dx) >= Math.abs(dy)
    const month = months.reduce((best, item) =>
      Math.abs(item.day - day) < Math.abs(best.day - day) ? item : best
    )
    if (horizontal) {
      const dir = dx >= 0 ? 1 : -1
      const anchorX =
        dir > 0
          ? month.box.right + 10 + layout.cardWidthPx / 2
          : month.box.left - 10 - layout.cardWidthPx / 2
      return {
        day,
        ...cardPairBoxes(anchorX, earth.y, layout, "vertical"),
      }
    }
    const dir = dy >= 0 ? 1 : -1
    const anchorY =
      dir > 0
        ? month.box.bottom + 10 + layout.cardHeightPx / 2
        : month.box.top - 10 - layout.cardHeightPx / 2
    return {
      day,
      ...cardPairBoxes(layout.cx, anchorY, layout, "horizontal"),
    }
  })
}

export function seasonsOrbitHudBoxes(
  layout: SeasonsOrbitLayout,
  width: number,
  height: number
): { north: SeasonsLayoutBox; south: SeasonsLayoutBox } | null {
  if (!layout.hudLabels || layout.mode !== "orbit") return null
  const w = layout.cardWidthPx
  const h = layout.cardHeightPx
  if (height < 360) {
    return {
      north: {
        left: 8,
        top: layout.captionTopPx,
        right: 8 + w,
        bottom: layout.captionTopPx + h,
      },
      south: {
        left: 8,
        top: layout.captionTopPx + h + 6,
        right: 8 + w,
        bottom: layout.captionTopPx + h * 2 + 6,
      },
    }
  }
  const top = height - layout.captionBottomPx + 8
  const pairW = w * 2 + 8
  const left = (width - pairW) / 2
  return {
    north: { left, top, right: left + w, bottom: top + h },
    south: { left: left + w + 8, top, right: left + pairW, bottom: top + h },
  }
}

export function seasonsEarthBox(
  layout: SeasonsOrbitLayout,
  day: number
): SeasonsLayoutBox {
  const point = orbitPoint(day, layout.cx, layout.cy, layout.rx, layout.ry)
  return boxFromCenter(point.x, point.y, layout.earthSizePx, layout.earthSizePx)
}

function layoutClearsBodies(layout: SeasonsOrbitLayout): boolean {
  if (layout.mode !== "orbit") return true
  const months = seasonsMonthPlacements(layout)
  const days = layout.hudLabels
    ? [...teachingMonthLabels().map((month) => month.day), ...QUARTER_DAYS]
    : [...QUARTER_DAYS]
  for (const month of months) {
    for (const day of days) {
      if (boxesOverlap(month.box, seasonsEarthBox(layout, day), 2)) return false
    }
  }
  if (!layout.hudLabels) {
    for (const cards of seasonsQuarterCardPlacements(layout)) {
      for (const day of QUARTER_DAYS) {
        const earth = seasonsEarthBox(layout, day)
        if (
          boxesOverlap(cards.north, earth, 2) ||
          boxesOverlap(cards.south, earth, 2)
        ) {
          return false
        }
      }
    }
  }
  return true
}

export function seasonsLayoutBoxesOverlap(
  a: SeasonsLayoutBox,
  b: SeasonsLayoutBox,
  pad = 0
): boolean {
  return boxesOverlap(a, b, pad)
}
