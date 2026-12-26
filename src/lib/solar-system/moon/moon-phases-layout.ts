import {
  MOON_PHASES,
  moonOrbitPoint,
  type MoonPhaseId,
  type MoonSkyView,
} from "./moon-phase-model"

const EDGE_GAP = 16
const MIN_ORBIT_RX = 56
const MIN_ORBIT_RY = 36

export type MoonPhasesCanvasScene =
  | "overview"
  | "orbit"
  | "space"
  | "earth-closeup"
  | "shape-teach"
  | "direction-teach"
  | "compare-shadow"
  | "place"

export type MoonPhasesLayoutBox = {
  left: number
  top: number
  right: number
  bottom: number
}

export type MoonPhasesTypeScale = {
  hemispherePx: number
  phaseNamePx: number
  bodyLabelPx: number
  directionLabelPx: number
  captionPx: number
  footerPx: number
  teachTitlePx: number
  teachCaptionPx: number
  compareLabelPx: number
  insetKickerPx: number
  insetTitlePx: number
  insetBodyPx: number
}

export type MoonPhasesLabelPlacement = {
  id: MoonPhaseId
  moonX: number
  moonY: number
  labelX: number
  labelY: number
  box: MoonPhasesLayoutBox
}

export type MoonPhasesEarthViewLayout = {
  visible: boolean
  stacked: boolean
  sizePx: number
  width: number
  height: number
  top: number
  captionTop: number
}

export type MoonPhasesOrbitLayout = {
  kind: "orbit"
  compact: boolean
  shortHemisphereLabels: boolean
  showHemisphereLabels: boolean
  scale: number
  sunSize: number
  earthSize: number
  moonSize: number
  earthViewDisk: number
  slotSize: number
  cx: number
  cy: number
  rx: number
  ry: number
  sunX: number
  captionTop: number
  footerBottom: number
  type: MoonPhasesTypeScale
  labels: MoonPhasesLabelPlacement[]
  overviewArrangement: "ring" | "grid" | "strip"
  earthView: MoonPhasesEarthViewLayout
}

export type MoonPhasesFigureLayout = {
  kind: "teach" | "compare" | "closeup"
  compact: boolean
  stacked: boolean
  shortHemisphereLabels: boolean
  scale: number
  figureSize: number
  type: MoonPhasesTypeScale
}

export type MoonPhasesLayout = MoonPhasesOrbitLayout | MoonPhasesFigureLayout

export type MoonPhasesLayoutInput = {
  width: number
  height: number
  skyView: MoonSkyView
  scene: MoonPhasesCanvasScene
  showEarthView?: boolean
  earthViewLarge?: boolean
  showOrbitLabels?: boolean
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round(value: number): number {
  return Math.round(value)
}

export function moonPhasesLayoutBoxesOverlap(
  a: MoonPhasesLayoutBox,
  b: MoonPhasesLayoutBox,
  pad = 0
): boolean {
  return !(
    a.right + pad <= b.left ||
    b.right + pad <= a.left ||
    a.bottom + pad <= b.top ||
    b.bottom + pad <= a.top
  )
}

export function moonPhasesScale(width: number, height: number): number {
  const shortSide = Math.max(1, Math.min(width, height))
  return clamp(shortSide / 640, 0.78, 1.6)
}

function typePx(scale: number, min: number, max: number): number {
  return round(clamp(min + (scale - 0.78) * ((max - min) / 0.82), min, max))
}

export function moonPhasesTypeScale(scale: number): MoonPhasesTypeScale {
  return {
    hemispherePx: typePx(scale, 11, 16),
    phaseNamePx: typePx(scale, 12, 18),
    bodyLabelPx: typePx(scale, 12, 18),
    directionLabelPx: typePx(scale, 12, 18),
    captionPx: typePx(scale, 13, 18),
    footerPx: typePx(scale, 12, 16),
    teachTitlePx: typePx(scale, 18, 28),
    teachCaptionPx: typePx(scale, 14, 18),
    compareLabelPx: typePx(scale, 18, 26),
    insetKickerPx: typePx(scale, 11, 18),
    insetTitlePx: typePx(scale, 14, 28),
    insetBodyPx: typePx(scale, 12, 20),
  }
}

export function moonPhasesShortHemisphereLabels(
  width: number,
  height: number,
  skyView: MoonSkyView
): boolean {
  if (width < 700 || height < 420) return true
  return skyView === "both" && width < 980
}

function hemisphereCaptionWidth(
  type: MoonPhasesTypeScale,
  short: boolean
): number {
  const label = short ? "North" : "Northern Hemisphere"
  return Math.ceil(label.length * type.hemispherePx * 0.56) + 2
}

function phaseNameWidth(type: MoonPhasesTypeScale): number {
  return Math.ceil("Waning Crescent".length * type.phaseNamePx * 0.56) + 4
}

export function moonPhasesInsetPhaseNameWidth(
  type: Pick<MoonPhasesTypeScale, "insetTitlePx">
): number {
  return Math.ceil("Waning Crescent".length * type.insetTitlePx * 0.62) + 4
}

export function moonPhasesOverviewLabelSize(
  skyView: MoonSkyView,
  diskPx: number,
  type: MoonPhasesTypeScale,
  shortHemisphereLabels: boolean
): { w: number; h: number } {
  const pair = skyView === "both"
  const moonsW = pair ? diskPx * 2 + 10 : diskPx
  const captionW = hemisphereCaptionWidth(type, shortHemisphereLabels)
  const captionLines = shortHemisphereLabels || captionW <= diskPx + 6 ? 1 : 2
  const w = Math.max(
    moonsW,
    pair ? captionW : Math.max(diskPx, captionW),
    phaseNameWidth(type)
  )
  const h =
    diskPx + captionLines * (type.hemispherePx + 1) + 4 + type.phaseNamePx + 8
  return { w, h }
}

export function moonPhasesOverviewLabelSizeForLayout(
  skyView: MoonSkyView,
  diskPx: number,
  type: MoonPhasesTypeScale,
  shortHemisphereLabels: boolean,
  showHemisphereLabels: boolean
): { w: number; h: number } {
  const size = moonPhasesOverviewLabelSize(
    skyView,
    diskPx,
    type,
    shortHemisphereLabels
  )
  if (showHemisphereLabels) return size
  const pair = skyView === "both"
  return {
    w: Math.max(pair ? diskPx * 2 + 10 : diskPx, phaseNameWidth(type)),
    h: diskPx + type.phaseNamePx + 8,
  }
}

function moonPhasesInsetDisk(
  width: number,
  height: number,
  skyView: MoonSkyView,
  large: boolean
): number {
  if (!large) {
    return round(clamp(72 * moonPhasesScale(width, height), 52, 96))
  }
  const both = skyView === "both"
  const grow = clamp(
    Math.max(width / 1000, Math.min(height / 620, width / 1400)),
    height < 420 ? 0.62 : 0.78,
    1.9
  )
  const min = both ? (height < 420 ? 40 : 56) : height < 420 ? 56 : 72
  const max = both ? 200 : 280
  return round(
    clamp((both ? 104 : 156) * grow * (height < 220 ? 0.7 : 1), min, max)
  )
}

function moonPhasesInsetType(
  diskPx: number,
  base: MoonPhasesTypeScale
): MoonPhasesTypeScale {
  return {
    ...base,
    hemispherePx: round(clamp(diskPx * 0.11, base.hemispherePx, 18)),
    insetKickerPx: round(clamp(diskPx * 0.09, base.insetKickerPx, 18)),
    insetTitlePx: round(clamp(diskPx * 0.14, base.insetTitlePx, 28)),
    insetBodyPx: round(clamp(diskPx * 0.1, base.insetBodyPx, 20)),
  }
}

function earthViewInsetSize(
  skyView: MoonSkyView,
  diskPx: number,
  type: MoonPhasesTypeScale,
  large: boolean,
  showPhaseName: boolean
): { width: number; height: number } {
  const pair = skyView === "both"
  const moonsW = pair ? diskPx * 2 + 10 : diskPx
  const moonsH = diskPx + type.hemispherePx + 10
  const textH =
    type.insetKickerPx +
    4 +
    (showPhaseName ? type.insetTitlePx + 6 : 0) +
    type.insetBodyPx * 2 +
    16
  const pad = large ? 36 : 28
  const compact = diskPx < 72
  const titleW = showPhaseName ? moonPhasesInsetPhaseNameWidth(type) : 0
  return {
    width: compact
      ? moonsW + Math.max(96, titleW) + pad
      : Math.max(moonsW, 112, titleW) + pad,
    height: compact ? Math.max(moonsH, textH) + 16 : moonsH + textH + pad,
  }
}

function boxFromCenter(
  x: number,
  y: number,
  width: number,
  height: number
): MoonPhasesLayoutBox {
  return {
    left: x - width / 2,
    top: y - height / 2,
    right: x + width / 2,
    bottom: y + height / 2,
  }
}

function clampLabelCenter(
  x: number,
  y: number,
  size: { w: number; h: number },
  width: number,
  height: number,
  top: number,
  bottom: number
): { x: number; y: number } {
  const halfW = size.w / 2
  const halfH = size.h / 2
  return {
    x: clamp(x, halfW + EDGE_GAP, width - halfW - EDGE_GAP),
    y: clamp(y, top + halfH + 4, height - bottom - halfH - 4),
  }
}

function radialHalfExtent(
  dx: number,
  dy: number,
  length: number,
  size: { w: number; h: number }
): number {
  return (
    Math.abs(dx / length) * (size.w / 2) + Math.abs(dy / length) * (size.h / 2)
  )
}

function placeOverviewLabels(
  layout: {
    cx: number
    cy: number
    rx: number
    ry: number
    moonSize: number
    sunX: number
    sunSize: number
  },
  width: number,
  height: number,
  captionTop: number,
  footerBottom: number,
  labelSize: { w: number; h: number }
): MoonPhasesLabelPlacement[] {
  const sunBox = boxFromCenter(
    layout.sunX,
    layout.cy,
    layout.sunSize,
    layout.sunSize + 18
  )
  return MOON_PHASES.map((phase) => {
    const point = moonOrbitPoint(
      phase.day,
      layout.cx,
      layout.cy,
      layout.rx,
      layout.ry
    )
    const dx = point.x - layout.cx
    const dy = point.y - layout.cy
    const length = Math.hypot(dx, dy) || 1
    const outward =
      layout.moonSize / 2 + 12 + radialHalfExtent(dx, dy, length, labelSize)
    const moonBox = boxFromCenter(
      point.x,
      point.y,
      layout.moonSize,
      layout.moonSize
    )
    const gap = layout.moonSize / 2 + 12
    const candidates = [
      {
        x: point.x + (dx / length) * outward,
        y: point.y + (dy / length) * outward,
      },
      { x: point.x, y: point.y + gap + labelSize.h / 2 },
      { x: point.x, y: point.y - gap - labelSize.h / 2 },
      { x: point.x + gap + labelSize.w / 2, y: point.y },
      { x: point.x - gap - labelSize.w / 2, y: point.y },
    ]
    if (phase.id === "new") {
      candidates.unshift({
        x: layout.sunX - layout.sunSize / 2 - 12 - labelSize.w / 2,
        y: layout.cy,
      })
    }
    let chosen = candidates[0]!
    for (const candidate of candidates) {
      const placed = clampLabelCenter(
        candidate.x,
        candidate.y,
        labelSize,
        width,
        height,
        captionTop,
        footerBottom
      )
      const box = boxFromCenter(placed.x, placed.y, labelSize.w, labelSize.h)
      if (
        !moonPhasesLayoutBoxesOverlap(box, moonBox, 4) &&
        !moonPhasesLayoutBoxesOverlap(box, sunBox, 4)
      ) {
        chosen = placed
        break
      }
      chosen = placed
    }
    return {
      id: phase.id,
      moonX: point.x,
      moonY: point.y,
      labelX: chosen.x,
      labelY: chosen.y,
      box: boxFromCenter(chosen.x, chosen.y, labelSize.w, labelSize.h),
    }
  })
}

function computeOrbitLayout(
  input: MoonPhasesLayoutInput
): MoonPhasesOrbitLayout {
  const width = Math.max(1, input.width)
  const height = Math.max(1, input.height)
  const scale = moonPhasesScale(width, height)
  const type = moonPhasesTypeScale(scale)
  const compact = width < 720 || height < 480
  const shortHemisphereLabels = moonPhasesShortHemisphereLabels(
    width,
    height,
    input.skyView
  )
  const overview = input.scene === "overview"
  const showHemisphereLabels = !(overview && width >= 560 && height < 300)
  const place = input.scene === "place"
  const showEarthView = Boolean(input.showEarthView) && !overview && !place
  const earthViewLarge = Boolean(input.earthViewLarge) && showEarthView

  const sunSize = round(
    clamp((width < 480 ? 64 : 84) * scale, width < 480 ? 40 : 48, 140)
  )
  const earthSize = round(
    clamp((width < 480 ? 56 : 72) * scale, width < 480 ? 36 : 44, 120)
  )
  const moonSize = round(
    clamp((width < 480 ? 32 : 42) * scale, 22, width < 480 ? 36 : 76)
  )
  let earthViewDisk = overview
    ? round(
        clamp(
          (input.skyView === "both" ? (width < 480 ? 28 : 56) : 48) * scale,
          input.skyView === "both" ? 20 : 26,
          input.skyView === "both" ? 104 : 96
        )
      )
    : round(clamp(36 * scale, 24, 64))
  const slotSize = round(
    clamp(
      (input.skyView === "both" ? 64 : 72) * scale,
      input.skyView === "both" ? 48 : 52,
      input.skyView === "both" ? 108 : 120
    )
  )

  const captionLines = width < 420 ? 3 : width < 760 ? 2 : 1
  const footerLines = height < 220 ? 1 : width < 420 ? 3 : 2
  const captionTop = Math.max(
    height < 220 ? 22 : 32,
    type.captionPx * (height < 220 ? 1 : captionLines) + (height < 220 ? 8 : 20)
  )
  const footerBottom = Math.max(
    height < 220 ? 22 : 40,
    type.footerPx * footerLines + (height < 220 ? 10 : 20)
  )
  let labelSize = overview
    ? moonPhasesOverviewLabelSizeForLayout(
        input.skyView,
        earthViewDisk,
        type,
        shortHemisphereLabels,
        showHemisphereLabels
      )
    : place
      ? {
          w: Math.max(
            slotSize,
            input.skyView === "both" ? slotSize * 1.6 : slotSize
          ),
          h: slotSize + type.phaseNamePx + 10,
        }
      : { w: moonSize, h: moonSize }
  if (overview) {
    const minDisk = input.skyView === "both" ? 22 : 26
    while (
      earthViewDisk > minDisk &&
      (labelSize.w + sunSize + labelSize.w + moonSize + 48 > width ||
        labelSize.h * 2 + captionTop + footerBottom + moonSize + 48 > height)
    ) {
      earthViewDisk -= 2
      labelSize = moonPhasesOverviewLabelSizeForLayout(
        input.skyView,
        earthViewDisk,
        type,
        shortHemisphereLabels,
        showHemisphereLabels
      )
    }
    if (width >= 560 && height < 480) {
      const minDisk = input.skyView === "both" ? 20 : 22
      const cellW = width / 8 - 4
      while (earthViewDisk > minDisk && labelSize.w > cellW) {
        earthViewDisk -= 2
        labelSize = moonPhasesOverviewLabelSizeForLayout(
          input.skyView,
          earthViewDisk,
          type,
          shortHemisphereLabels,
          showHemisphereLabels
        )
      }
      labelSize = {
        w: Math.min(labelSize.w, cellW),
        h: labelSize.h + type.phaseNamePx + 2,
      }
    }
  }

  let insetDisk = moonPhasesInsetDisk(
    width,
    height,
    input.skyView,
    earthViewLarge
  )
  let insetType = moonPhasesInsetType(insetDisk, type)
  let inset = earthViewInsetSize(
    input.skyView,
    insetDisk,
    insetType,
    earthViewLarge,
    true
  )
  if (earthViewLarge && height < 520 && width < 560) {
    insetDisk = Math.min(insetDisk, input.skyView === "both" ? 64 : 68)
    insetType = moonPhasesInsetType(insetDisk, type)
    inset = earthViewInsetSize(
      input.skyView,
      insetDisk,
      insetType,
      earthViewLarge,
      true
    )
  }
  if (earthViewLarge) {
    const minDisk = input.skyView === "both" ? 40 : 56
    while (
      insetDisk > minDisk &&
      (inset.width > width - 72 || inset.height > height - captionTop - 28)
    ) {
      insetDisk -= 2
      insetType = moonPhasesInsetType(insetDisk, type)
      inset = earthViewInsetSize(
        input.skyView,
        insetDisk,
        insetType,
        earthViewLarge,
        true
      )
    }
  }
  const stackedEarthView =
    showEarthView && height >= 360 && (width < 860 || width - inset.width < 460)
  const earthView: MoonPhasesEarthViewLayout = {
    visible: showEarthView,
    stacked: stackedEarthView,
    sizePx: insetDisk,
    width: inset.width,
    height: inset.height,
    top: 10,
    captionTop: stackedEarthView ? inset.height + 28 : captionTop,
  }

  const leftReserve = overview
    ? labelSize.w + 16 + sunSize + 12 + moonSize / 2
    : sunSize + 18 + (place ? slotSize * 0.35 : moonSize * 0.4)
  const rightReserve =
    (stackedEarthView || !showEarthView ? 12 : inset.width + 16) +
    (overview
      ? labelSize.w + moonSize / 2 + 16
      : place
        ? slotSize * 0.35
        : moonSize / 2 + 16)
  const topReserve =
    (stackedEarthView
      ? earthView.captionTop + type.captionPx * (height < 520 ? 2 : 2) + 12
      : captionTop) +
    (overview
      ? labelSize.h + moonSize / 2 + 12
      : place
        ? slotSize * 0.4
        : moonSize * 0.35)
  const bottomReserve =
    footerBottom +
    (overview
      ? labelSize.h + moonSize / 2 + 12
      : place
        ? slotSize * 0.4
        : moonSize * 0.35)

  const cx = leftReserve + (width - leftReserve - rightReserve) / 2
  const cy = topReserve + (height - topReserve - bottomReserve) / 2
  const maxRx = Math.min(cx - leftReserve, width - cx - rightReserve)
  const maxRy = Math.min(cy - topReserve, height - bottomReserve - cy)
  const rx = Math.max(
    Math.min(MIN_ORBIT_RX, Math.max(36, maxRx)),
    Math.min(width * 0.4, Math.max(36, maxRx))
  )
  let ry = Math.max(
    Math.min(MIN_ORBIT_RY, Math.max(24, maxRy)),
    Math.min(height * 0.38, Math.max(24, maxRy))
  )
  if (overview && rx < 80) {
    ry = Math.min(ry, Math.max(rx * 1.35, 48))
  }
  const sunX = Math.max(
    (overview ? labelSize.w + 12 : 0) + sunSize / 2 + 10,
    cx - rx - sunSize * 0.85
  )

  const useOverviewStrip = overview && width >= 560 && height < 480
  const useOverviewGrid =
    overview && !useOverviewStrip && (width < 560 || rx < 72 || ry < 56)
  const stripOrbit = useOverviewStrip
    ? fitOverviewStripOrbit({
        width,
        height,
        captionTop,
        footerBottom,
        sunSize,
        moonSize,
        labelSize,
      })
    : null
  const gridOrbit = useOverviewGrid
    ? fitOverviewGridOrbit({
        width,
        height,
        captionTop,
        footerBottom,
        sunSize,
        moonSize,
        labelSize,
      })
    : null
  const packedOrbit = stripOrbit ?? gridOrbit
  const finalCx = packedOrbit?.cx ?? cx
  const finalCy = packedOrbit?.cy ?? cy
  const finalRx = packedOrbit?.rx ?? rx
  let finalRy = packedOrbit?.ry ?? ry
  const finalSunX = packedOrbit?.sunX ?? sunX
  if (useOverviewStrip) {
    const stripTop = height - footerBottom - labelSize.h - 8
    finalRy = Math.max(
      24,
      Math.min(finalRy, stripTop - finalCy - moonSize / 2 - 8)
    )
  }
  const labels = overview
    ? useOverviewStrip
      ? placeOverviewStripLabels(
          {
            cx: finalCx,
            cy: finalCy,
            rx: finalRx,
            ry: finalRy,
          },
          width,
          height,
          captionTop,
          footerBottom,
          labelSize
        )
      : useOverviewGrid
        ? placeOverviewGridLabels(
            {
              cx: finalCx,
              cy: finalCy,
              rx: finalRx,
              ry: finalRy,
            },
            width,
            height,
            captionTop,
            footerBottom,
            labelSize
          )
        : placeOverviewLabels(
            {
              cx: finalCx,
              cy: finalCy,
              rx: finalRx,
              ry: finalRy,
              moonSize,
              sunX: finalSunX,
              sunSize,
            },
            width,
            height,
            captionTop,
            footerBottom,
            labelSize
          )
    : []

  return {
    kind: "orbit",
    compact,
    shortHemisphereLabels,
    showHemisphereLabels,
    scale,
    sunSize,
    earthSize,
    moonSize,
    earthViewDisk,
    slotSize,
    cx: finalCx,
    cy: finalCy,
    rx: finalRx,
    ry: finalRy,
    sunX: finalSunX,
    captionTop,
    footerBottom,
    type: showEarthView ? insetType : type,
    labels,
    overviewArrangement: useOverviewStrip
      ? "strip"
      : useOverviewGrid
        ? "grid"
        : "ring",
    earthView,
  }
}

function fitOverviewGridOrbit(input: {
  width: number
  height: number
  captionTop: number
  footerBottom: number
  sunSize: number
  moonSize: number
  labelSize: { w: number; h: number }
}): { cx: number; cy: number; rx: number; ry: number; sunX: number } {
  const cols = input.width < 560 ? 2 : 4
  const rows = Math.ceil(8 / cols)
  const gridH = rows * (input.labelSize.h + 10) + 16
  const orbitBottom = input.height - input.footerBottom - gridH
  const orbitTop = input.captionTop
  const orbitH = Math.max(80, orbitBottom - orbitTop)
  const cx = input.width * 0.54
  const cy = orbitTop + orbitH / 2
  const rx = Math.max(
    48,
    Math.min(input.width * 0.32, cx - input.sunSize - 16, input.width - cx - 20)
  )
  const ry = Math.max(28, Math.min(orbitH * 0.32, orbitH / 2 - input.moonSize))
  const sunX = Math.max(input.sunSize / 2 + 8, cx - rx - input.sunSize * 0.8)
  return { cx, cy, rx, ry, sunX }
}

function fitOverviewStripOrbit(input: {
  width: number
  height: number
  captionTop: number
  footerBottom: number
  sunSize: number
  moonSize: number
  labelSize: { w: number; h: number }
}): { cx: number; cy: number; rx: number; ry: number; sunX: number } {
  const stripH = input.labelSize.h + 12
  const orbitBottom = input.height - input.footerBottom - stripH
  const orbitTop = input.captionTop
  const orbitH = Math.max(72, orbitBottom - orbitTop)
  const cx = input.width * 0.54
  const cy = orbitTop + orbitH / 2
  const rx = Math.max(
    64,
    Math.min(input.width * 0.34, cx - input.sunSize - 16, input.width - cx - 20)
  )
  const ry = Math.max(28, Math.min(orbitH * 0.34, orbitH / 2 - input.moonSize))
  const sunX = Math.max(input.sunSize / 2 + 8, cx - rx - input.sunSize * 0.8)
  return { cx, cy, rx, ry, sunX }
}

function placeOverviewStripLabels(
  orbit: { cx: number; cy: number; rx: number; ry: number },
  width: number,
  height: number,
  captionTop: number,
  footerBottom: number,
  labelSize: { w: number; h: number }
): MoonPhasesLabelPlacement[] {
  const stripTop = height - footerBottom - labelSize.h - 8
  const cellW = width / 8
  return MOON_PHASES.map((phase, index) => {
    const point = moonOrbitPoint(
      phase.day,
      orbit.cx,
      orbit.cy,
      orbit.rx,
      orbit.ry
    )
    const labelX = cellW * index + cellW / 2
    const labelY = stripTop + labelSize.h / 2
    const placed = clampLabelCenter(
      labelX,
      labelY,
      { w: Math.min(labelSize.w, cellW - 4), h: labelSize.h },
      width,
      height,
      captionTop,
      footerBottom
    )
    return {
      id: phase.id,
      moonX: point.x,
      moonY: point.y,
      labelX: placed.x,
      labelY: placed.y,
      box: boxFromCenter(
        placed.x,
        placed.y,
        Math.min(labelSize.w, cellW - 4),
        labelSize.h
      ),
    }
  })
}

function placeOverviewGridLabels(
  orbit: { cx: number; cy: number; rx: number; ry: number },
  width: number,
  height: number,
  captionTop: number,
  footerBottom: number,
  labelSize: { w: number; h: number }
): MoonPhasesLabelPlacement[] {
  const cols = width < 560 ? 2 : 4
  const rows = Math.ceil(8 / cols)
  const gridTop = height - footerBottom - rows * (labelSize.h + 10) - 8
  const cellW = width / cols
  return MOON_PHASES.map((phase, index) => {
    const point = moonOrbitPoint(
      phase.day,
      orbit.cx,
      orbit.cy,
      orbit.rx,
      orbit.ry
    )
    const col = index % cols
    const row = Math.floor(index / cols)
    const labelX = cellW * col + cellW / 2
    const labelY = gridTop + row * (labelSize.h + 8) + labelSize.h / 2
    const placed = clampLabelCenter(
      labelX,
      labelY,
      labelSize,
      width,
      height,
      captionTop,
      footerBottom
    )
    return {
      id: phase.id,
      moonX: point.x,
      moonY: point.y,
      labelX: placed.x,
      labelY: placed.y,
      box: boxFromCenter(placed.x, placed.y, labelSize.w, labelSize.h),
    }
  })
}

function figureFitsSideBySide(
  width: number,
  height: number,
  figureSize: number,
  skyView: MoonSkyView,
  captionLines: number
): boolean {
  const pair = skyView === "both"
  const figureW = pair ? figureSize * 2 + 16 : figureSize
  const figureH = figureSize + 28 + captionLines * 20
  return width >= figureW * 2 + 48 && height >= figureH + 24
}

function computeFigureLayout(
  input: MoonPhasesLayoutInput
): MoonPhasesFigureLayout {
  const width = Math.max(1, input.width)
  const height = Math.max(1, input.height)
  const scale = moonPhasesScale(width, height)
  const type = moonPhasesTypeScale(scale)
  const compact = width < 720 || height < 480
  const shortHemisphereLabels = moonPhasesShortHemisphereLabels(
    width,
    height,
    input.skyView
  )
  const pair = input.skyView === "both"
  const closeup = input.scene === "earth-closeup"
  const compare = input.scene === "compare-shadow"
  const kind = closeup ? "closeup" : compare ? "compare" : "teach"

  const stackedGuess =
    !closeup && (width < 640 || height < 420 || (pair && width < 780))
  const diskMax = closeup
    ? pair
      ? 280
      : 360
    : compare
      ? pair
        ? 240
        : 300
      : pair
        ? 240
        : 320
  const diskMin = closeup ? 88 : pair ? 56 : 72
  const widthFactor = closeup
    ? pair
      ? 0.32
      : 0.46
    : stackedGuess
      ? pair
        ? 0.32
        : 0.44
      : pair
        ? 0.2
        : 0.3
  const heightFactor = closeup ? 0.5 : stackedGuess ? 0.26 : 0.44
  const figureSize = round(
    clamp(
      Math.min(width * widthFactor, height * heightFactor),
      diskMin,
      diskMax
    )
  )
  const stacked =
    !closeup &&
    !figureFitsSideBySide(
      width,
      height,
      figureSize,
      input.skyView,
      compare ? 1 : 3
    )

  return {
    kind,
    compact,
    stacked,
    shortHemisphereLabels,
    scale,
    figureSize,
    type,
  }
}

/** Fit a moon-phases canvas scene to the measured frame. */
export function computeMoonPhasesLayout(
  input: MoonPhasesLayoutInput
): MoonPhasesLayout {
  if (
    input.scene === "shape-teach" ||
    input.scene === "direction-teach" ||
    input.scene === "compare-shadow" ||
    input.scene === "earth-closeup"
  ) {
    return computeFigureLayout(input)
  }
  return computeOrbitLayout(input)
}

export function moonPhasesPickerMoonSize(
  cardWidth: number,
  skyView: MoonSkyView
): number {
  const both = skyView === "both"
  return round(
    clamp(cardWidth * (both ? 0.07 : 0.09), both ? 36 : 52, both ? 64 : 88)
  )
}
