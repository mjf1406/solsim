import { formatScaledDiameter } from "@/lib/solar-system/scale/scaled-diameter-format"
import {
  PAPER_FORMATS,
  PAPER_PRINT_MARGIN_MM,
} from "@/lib/solar-system/scale/paper-formats"

import type {
  FlatPrintBody,
  PrintBodyGroup,
  ScaleBodyRow,
  ScalePageModel,
} from "./-data"
import { flattenPrintBodies } from "./-data"
import { MM_PER_IN, scaledBodyMm } from "./-scale-math"
import type {
  BodyPlacement,
  OmittedBody,
  PrintConfig,
  PrintLayoutResult,
  PrintPage,
  PrintPageSection,
  ScaleCheckBar,
  SunSectionPlan,
  TileCoverage,
  TileNeighbors,
} from "./-print-types"
import {
  APPENDIX_COL_GAP_MM,
  LABEL_HEIGHT_MM,
  LABEL_NAME_CHAR_MM,
  LABEL_SUBTITLE_CHAR_MM,
  MIN_LABEL_WIDTH_MM,
  MIN_PRINT_MM,
  PACK_GAP_MM,
  SCALE_BAR_BOX_WIDTH_MM,
  SCALE_BAR_HEIGHT_MM,
  SUN_TILE_PREVIEW_CAP,
  TILE_HEADER_MM,
} from "./-print-types"

type PrintableRect = {
  sheetWidthMm: number
  sheetHeightMm: number
  marginMm: number
  printableWidthMm: number
  printableHeightMm: number
}

type PackItem = {
  body: ScaleBodyRow
  group: PrintBodyGroup
  diameterMm: number
  label: string
  subtitle: string
}

function printableRect(
  paperId: PrintConfig["paperId"],
  orientation: PrintConfig["orientation"],
  marginMm: number
): PrintableRect {
  const format = PAPER_FORMATS[paperId]
  const sheetWidthMm =
    orientation === "portrait" ? format.widthMm : format.heightMm
  const sheetHeightMm =
    orientation === "portrait" ? format.heightMm : format.widthMm
  return {
    sheetWidthMm,
    sheetHeightMm,
    marginMm,
    printableWidthMm: sheetWidthMm - 2 * marginMm,
    printableHeightMm: sheetHeightMm - 2 * marginMm,
  }
}

function scaledDiameterMm(body: ScaleBodyRow, sunMm: number): number | null {
  if (body.diameterKm == null || !Number.isFinite(body.diameterKm)) return null
  return scaledBodyMm(body.diameterKm, sunMm)
}

function formatLabel(body: ScaleBodyRow, diameterMm: number): string {
  const formatted = formatScaledDiameter(diameterMm, "metric")
  const size =
    formatted.display !== "—"
      ? `${formatted.display} ${formatted.unit}`
      : undefined
  return size ? `${body.name} — ${size}` : body.name
}

function partitionBodies(
  bodies: FlatPrintBody[],
  sunMm: number
): { renderable: PackItem[]; omitted: OmittedBody[] } {
  const renderable: PackItem[] = []
  const omitted: OmittedBody[] = []

  for (const entry of bodies) {
    const diameterMm = scaledDiameterMm(entry.body, sunMm)
    if (diameterMm == null) {
      omitted.push({
        body: entry.body,
        reason: "unknown_size",
        context: entry.context,
      })
      continue
    }
    if (diameterMm < MIN_PRINT_MM) {
      omitted.push({
        body: entry.body,
        reason: "too_small",
        scaledMm: diameterMm,
        context: entry.context,
      })
      continue
    }
    renderable.push({
      body: entry.body,
      group: entry.group,
      diameterMm,
      label: entry.body.name,
      subtitle: formatLabel(entry.body, diameterMm).replace(
        `${entry.body.name} — `,
        ""
      ),
    })
  }

  return { renderable, omitted }
}

function createPage(
  section: PrintPageSection,
  pageNumber: number,
  rect: PrintableRect,
  title?: string
): PrintPage {
  return {
    section,
    pageNumber,
    sheetWidthMm: rect.sheetWidthMm,
    sheetHeightMm: rect.sheetHeightMm,
    marginMm: rect.marginMm,
    printableWidthMm: rect.printableWidthMm,
    printableHeightMm: rect.printableHeightMm,
    placements: [],
    title,
  }
}

function computeSunSingle(
  sunBody: ScaleBodyRow,
  sunMm: number,
  rect: PrintableRect,
  planetLayout: PrintConfig["planetLayout"]
): { pages: PrintPage[]; plan: SunSectionPlan } {
  const page = createPage("sun", 0, rect)
  const subtitle = formatLabel(sunBody, sunMm).replace("Sun — ", "")
  const labelClearance = 2 + LABEL_HEIGHT_MM + SCALE_BAR_HEIGHT_MM + PACK_GAP_MM
  const topAlign =
    planetLayout === "pack" && sunMm + labelClearance <= rect.printableHeightMm
  const cx = rect.marginMm + rect.printableWidthMm / 2
  const cy = topAlign
    ? rect.marginMm + sunMm / 2
    : rect.marginMm + rect.printableHeightMm / 2
  page.placements.push({
    kind: "sun_single",
    body: sunBody,
    centerXMm: cx,
    centerYMm: cy,
    diameterMm: sunMm,
    label: "Sun",
    subtitle,
    labelWidthMm: estimateLabelWidthMm("Sun", subtitle),
  })
  return { pages: [page], plan: { mode: "single", pages: 1 } }
}

function computeSunLimb(
  sunBody: ScaleBodyRow,
  sunMm: number,
  rect: PrintableRect
): { pages: PrintPage[]; plan: SunSectionPlan } {
  const page = createPage("sun", 0, rect)
  const radius = sunMm / 2
  const clipLeftMm = rect.marginMm
  const clipTopMm = rect.marginMm + TILE_HEADER_MM
  const clipWidthMm = rect.printableWidthMm
  const clipHeightMm = rect.printableHeightMm - TILE_HEADER_MM
  const cx = clipLeftMm - radius + clipWidthMm
  const cy = clipTopMm + clipHeightMm / 2

  page.placements.push({
    kind: "sun_limb",
    body: sunBody,
    centerXMm: cx,
    centerYMm: cy,
    diameterMm: sunMm,
    label: "Sun limb at scale",
    subtitle: "Full disk continues off page",
    clipLeftMm,
    clipTopMm,
    clipWidthMm,
    clipHeightMm,
  })

  return { pages: [page], plan: { mode: "limb", pages: 1 } }
}

function bodyFitsOnPage(
  diameterMm: number,
  rect: PrintableRect,
  labelSpace = LABEL_HEIGHT_MM
): boolean {
  return (
    diameterMm <= rect.printableWidthMm &&
    diameterMm + labelSpace <= rect.printableHeightMm
  )
}

function bodyNeedsTiling(diameterMm: number, rect: PrintableRect): boolean {
  return (
    diameterMm > rect.printableWidthMm || diameterMm > rect.printableHeightMm
  )
}

function rectCircleRelation(
  left: number,
  top: number,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number
): "none" | TileCoverage {
  const right = left + width
  const bottom = top + height
  const rSq = radius * radius
  const corners = [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
  ]
  let maxDistSq = 0
  for (const [x, y] of corners) {
    const distSq = (x - cx) ** 2 + (y - cy) ** 2
    if (distSq > maxDistSq) maxDistSq = distSq
  }
  if (maxDistSq <= rSq + 1e-4) return "full"

  const qx = Math.min(Math.max(cx, left), right)
  const qy = Math.min(Math.max(cy, top), bottom)
  const minDistSq = (qx - cx) ** 2 + (qy - cy) ** 2
  if (minDistSq >= rSq - 1e-4) return "none"
  return "partial"
}

function tileNeighborLabel(row: number, col: number): string {
  return `R${row + 1}C${col + 1}`
}

function computeDiskTiles(
  body: ScaleBodyRow,
  diameterMm: number,
  rect: PrintableRect,
  section: PrintPageSection,
  baseLabel: string,
  subtitle: string | undefined,
  placementKind: "sun_tile" | "body_tile",
  startPageNumber: number,
  overlapMm = 0
): { pages: PrintPage[]; rows: number; cols: number } {
  const tileW = rect.printableWidthMm
  const tileH = Math.max(1, rect.printableHeightMm - TILE_HEADER_MM)
  const overlap = Math.max(0, Math.min(overlapMm, tileW - 1, tileH - 1))
  const strideW = tileW - overlap
  const strideH = tileH - overlap
  const cols =
    diameterMm <= tileW ? 1 : Math.ceil((diameterMm - tileW) / strideW) + 1
  const rows =
    diameterMm <= tileH ? 1 : Math.ceil((diameterMm - tileH) / strideH) + 1
  const radius = diameterMm / 2
  const clipLeftMm = rect.marginMm
  const clipTopMm = rect.marginMm + TILE_HEADER_MM

  const active: {
    row: number
    col: number
    cx: number
    cy: number
    coverage: TileCoverage
  }[] = []

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = clipLeftMm + radius - col * strideW
      const cy = clipTopMm + radius - row * strideH
      const relation = rectCircleRelation(
        clipLeftMm,
        clipTopMm,
        tileW,
        tileH,
        cx,
        cy,
        radius
      )
      if (relation === "none") continue
      active.push({ row, col, cx, cy, coverage: relation })
    }
  }

  if (active.length === 0) {
    active.push({
      row: 0,
      col: 0,
      cx: clipLeftMm + radius,
      cy: clipTopMm + radius,
      coverage: "partial",
    })
  }

  const activeKeys = new Set(active.map((tile) => `${tile.row}:${tile.col}`))
  const pages: PrintPage[] = []

  for (const tile of active) {
    const neighbors: TileNeighbors = {}
    if (activeKeys.has(`${tile.row - 1}:${tile.col}`)) {
      neighbors.top = tileNeighborLabel(tile.row - 1, tile.col)
    }
    if (activeKeys.has(`${tile.row + 1}:${tile.col}`)) {
      neighbors.bottom = tileNeighborLabel(tile.row + 1, tile.col)
    }
    if (activeKeys.has(`${tile.row}:${tile.col - 1}`)) {
      neighbors.left = tileNeighborLabel(tile.row, tile.col - 1)
    }
    if (activeKeys.has(`${tile.row}:${tile.col + 1}`)) {
      neighbors.right = tileNeighborLabel(tile.row, tile.col + 1)
    }

    const page = createPage(section, startPageNumber + pages.length, rect)
    page.placements.push({
      kind: placementKind,
      body,
      centerXMm: tile.cx,
      centerYMm: tile.cy,
      diameterMm,
      label: `${baseLabel} (row ${tile.row + 1}, col ${tile.col + 1} of ${rows}×${cols})`,
      subtitle,
      clipLeftMm,
      clipTopMm,
      clipWidthMm: tileW,
      clipHeightMm: tileH,
      tileRow: tile.row,
      tileCol: tile.col,
      tileRows: rows,
      tileCols: cols,
      showRegistrationMarks: true,
      tileCoverage: tile.coverage,
      tileOverlapMm: overlap,
      tileNeighbors: neighbors,
    })
    pages.push(page)
  }

  return { pages, rows, cols }
}

function computeSunTiles(
  sunBody: ScaleBodyRow,
  sunMm: number,
  rect: PrintableRect,
  overlapMm: number
): { pages: PrintPage[]; plan: SunSectionPlan; warning?: string } {
  const { pages, rows, cols } = computeDiskTiles(
    sunBody,
    sunMm,
    rect,
    "sun",
    "Sun",
    formatLabel(sunBody, sunMm).replace("Sun — ", ""),
    "sun_tile",
    0,
    overlapMm
  )

  let warning: string | undefined
  if (pages.length > SUN_TILE_PREVIEW_CAP) {
    warning = `Sun spans ${pages.length} pages (${rows}×${cols} grid). Preview may be slow; print still includes all tiles.`
  }

  return {
    pages,
    plan: { mode: "tile", pages: pages.length, rows, cols },
    warning,
  }
}

function resolveSunPages(
  sunBody: ScaleBodyRow,
  config: PrintConfig,
  rect: PrintableRect
): {
  pages: PrintPage[]
  plan: SunSectionPlan
  warning?: string
} {
  const { sunMm, sunMode, planetLayout } = config
  const shortEdge = Math.min(rect.printableWidthMm, rect.printableHeightMm)

  if (sunMode === "none") {
    return { pages: [], plan: { mode: "none", pages: 0 } }
  }

  if (sunMode === "limb_edge") {
    return computeSunLimb(sunBody, sunMm, rect)
  }

  if (sunMode === "fit_if_possible" && sunMm <= shortEdge) {
    return computeSunSingle(sunBody, sunMm, rect, planetLayout)
  }

  if (sunMode === "fit_if_possible" && sunMm > shortEdge) {
    return computeSunTiles(sunBody, sunMm, rect, config.tileOverlapMm)
  }

  return computeSunTiles(sunBody, sunMm, rect, config.tileOverlapMm)
}

function layoutOnePerPage(
  items: PackItem[],
  section: PrintPageSection,
  rect: PrintableRect,
  startPageNumber: number,
  overlapMm: number
): PrintPage[] {
  const pages: PrintPage[] = []
  for (const item of items) {
    if (bodyNeedsTiling(item.diameterMm, rect)) {
      const { pages: tilePages } = computeDiskTiles(
        item.body,
        item.diameterMm,
        rect,
        section,
        item.label,
        item.subtitle,
        "body_tile",
        startPageNumber + pages.length,
        overlapMm
      )
      pages.push(...tilePages)
      continue
    }

    const page = createPage(section, startPageNumber + pages.length, rect)
    const cx = rect.marginMm + rect.printableWidthMm / 2
    const cy = rect.marginMm + rect.printableHeightMm / 2
    page.placements.push({
      kind: "body",
      body: item.body,
      centerXMm: cx,
      centerYMm: cy,
      diameterMm: item.diameterMm,
      label: item.label,
      subtitle: item.subtitle,
    })
    pages.push(page)
  }
  return pages
}

type FootprintRect = {
  x: number
  y: number
  w: number
  h: number
}

type CircleObstacle = {
  cx: number
  cy: number
  r: number
}

type HostState = {
  page: PrintPage
  placed: FootprintRect[]
  bounds: FootprintRect
  circles: CircleObstacle[]
}

function estimateLabelWidthMm(name: string, subtitle: string): number {
  const nameWidth = name.length * LABEL_NAME_CHAR_MM
  const subtitleWidth = subtitle.length * LABEL_SUBTITLE_CHAR_MM
  return Math.max(MIN_LABEL_WIDTH_MM, nameWidth, subtitleWidth)
}

function itemFootprintSize(item: PackItem): { w: number; h: number } {
  const labelW = estimateLabelWidthMm(item.label, item.subtitle)
  return {
    w: Math.max(item.diameterMm, labelW),
    h: item.diameterMm + LABEL_HEIGHT_MM,
  }
}

function printableBounds(rect: PrintableRect): FootprintRect {
  return {
    x: rect.marginMm,
    y: rect.marginMm,
    w: rect.printableWidthMm,
    h: rect.printableHeightMm,
  }
}

function rectsCollide(
  a: FootprintRect,
  b: FootprintRect,
  gap: number
): boolean {
  return !(
    a.x + a.w + gap <= b.x ||
    b.x + b.w + gap <= a.x ||
    a.y + a.h + gap <= b.y ||
    b.y + b.h + gap <= a.y
  )
}

function fitsInBounds(box: FootprintRect, bounds: FootprintRect): boolean {
  return (
    box.x >= bounds.x &&
    box.y >= bounds.y &&
    box.x + box.w <= bounds.x + bounds.w &&
    box.y + box.h <= bounds.y + bounds.h
  )
}

function circleBlocksBox(circle: CircleObstacle, box: FootprintRect): boolean {
  const qx = Math.min(Math.max(circle.cx, box.x), box.x + box.w)
  const qy = Math.min(Math.max(circle.cy, box.y), box.y + box.h)
  const dx = qx - circle.cx
  const dy = qy - circle.cy
  return dx * dx + dy * dy < circle.r * circle.r - 1e-6
}

/** Lowest y where a box spanning [x0, x1] sits fully under the circle. */
function circleClearY(
  circle: CircleObstacle,
  x0: number,
  x1: number
): number | null {
  const left = Math.max(x0, circle.cx - circle.r)
  const right = Math.min(x1, circle.cx + circle.r)
  if (left > right) return null
  const nearest = Math.min(Math.max(circle.cx, left), right)
  const dx = nearest - circle.cx
  const dy = Math.sqrt(Math.max(0, circle.r * circle.r - dx * dx))
  return circle.cy + dy
}

function lowestYForX(
  x: number,
  w: number,
  h: number,
  placed: FootprintRect[],
  bounds: FootprintRect,
  gap: number,
  circles: CircleObstacle[] = []
): number | null {
  let y = bounds.y
  const limit = placed.length + circles.length + 1

  for (let iter = 0; iter <= limit; iter++) {
    let bumped = false
    const box: FootprintRect = { x, y, w, h }
    for (const p of placed) {
      if (rectsCollide(box, p, gap)) {
        const nextY = p.y + p.h + gap
        if (nextY > y) {
          y = nextY
          bumped = true
        }
      }
    }
    for (const circle of circles) {
      if (!circleBlocksBox(circle, { x, y, w, h })) continue
      const nextY = circleClearY(circle, x, x + w)
      if (nextY != null && nextY + 0.05 > y) {
        y = nextY + 0.05
        bumped = true
      }
    }
    if (!bumped) break
  }

  const box: FootprintRect = { x, y, w, h }
  return fitsInBounds(box, bounds) ? y : null
}

/** Bottom-left 2D bin pack: tuck smaller disks into gaps beside taller ones. */
function findBottomLeftSlot(
  w: number,
  h: number,
  placed: FootprintRect[],
  bounds: FootprintRect,
  gap: number,
  circles: CircleObstacle[] = []
): { x: number; y: number } | null {
  const xs = new Set<number>([bounds.x])
  for (const p of placed) {
    xs.add(p.x)
    const right = p.x + p.w + gap
    if (right + w <= bounds.x + bounds.w) {
      xs.add(right)
    }
  }
  for (const circle of circles) {
    const rightOf = circle.cx + circle.r
    if (rightOf + w <= bounds.x + bounds.w) xs.add(rightOf)
    const leftOf = circle.cx - circle.r - w
    if (leftOf >= bounds.x) xs.add(leftOf)
    for (const t of [0.25, 0.5, 0.75]) {
      const dx = circle.r * t
      const fromRight = circle.cx + dx
      if (fromRight + w <= bounds.x + bounds.w) xs.add(fromRight)
      const fromLeft = circle.cx - dx - w
      if (fromLeft >= bounds.x) xs.add(fromLeft)
    }
  }

  let best: { x: number; y: number } | null = null
  for (const x of [...xs].sort((a, b) => a - b)) {
    if (x + w > bounds.x + bounds.w) continue
    const y = lowestYForX(x, w, h, placed, bounds, gap, circles)
    if (y == null) continue
    if (!best || y < best.y || (y === best.y && x < best.x)) {
      best = { x, y }
    }
  }
  return best
}

function packItemToPlacement(
  item: PackItem,
  slot: { x: number; y: number },
  footprintW: number
): BodyPlacement {
  return {
    kind: "body",
    body: item.body,
    centerXMm: slot.x + footprintW / 2,
    centerYMm: slot.y + item.diameterMm / 2,
    diameterMm: item.diameterMm,
    label: item.label,
    subtitle: item.subtitle,
    labelWidthMm: footprintW,
  }
}

function layoutPack(
  items: PackItem[],
  section: PrintPageSection,
  rect: PrintableRect,
  startPageNumber: number,
  overlapMm: number,
  scaleBar?: ScaleCheckBar
): PrintPage[] {
  if (items.length === 0) return []

  const sorted = [...items].sort((a, b) => b.diameterMm - a.diameterMm)
  const bounds = printableBounds(rect)
  const pages: PrintPage[] = []
  let page = createPage(section, startPageNumber, rect)
  let placed: FootprintRect[] = []
  if (scaleBar) {
    page.scaleCheckBar = scaleBar
    placed.push(scaleBarFootprint(scaleBar))
  }

  const flushPage = () => {
    if (page.placements.length > 0) {
      pages.push(page)
      page = createPage(section, startPageNumber + pages.length, rect)
      placed = []
    }
  }

  for (const item of sorted) {
    if (bodyNeedsTiling(item.diameterMm, rect)) {
      flushPage()
      const { pages: tilePages } = computeDiskTiles(
        item.body,
        item.diameterMm,
        rect,
        section,
        item.label,
        item.subtitle,
        "body_tile",
        startPageNumber + pages.length,
        overlapMm
      )
      pages.push(...tilePages)
      continue
    }

    const { w, h } = itemFootprintSize(item)
    let slot = findBottomLeftSlot(w, h, placed, bounds, PACK_GAP_MM)

    if (!slot) {
      flushPage()
      slot = findBottomLeftSlot(w, h, placed, bounds, PACK_GAP_MM)
    }

    if (!slot && placed.length > 0 && page.placements.length === 0) {
      pages.push(page)
      page = createPage(section, startPageNumber + pages.length, rect)
      placed = []
      slot = findBottomLeftSlot(w, h, placed, bounds, PACK_GAP_MM)
    }

    if (!slot) {
      continue
    }

    page.placements.push(packItemToPlacement(item, slot, w))
    placed.push({ x: slot.x, y: slot.y, w, h })
  }

  if (page.placements.length > 0) {
    pages.push(page)
  }

  return pages
}

function layoutAllBodies(
  items: PackItem[],
  layout: PrintConfig["planetLayout"],
  rect: PrintableRect,
  startPageNumber: number,
  overlapMm: number
): PrintPage[] {
  if (layout === "pack") {
    return layoutPack(items, "planets", rect, startPageNumber, overlapMm)
  }

  const planets = items.filter((item) => item.group === "planets")
  const secondary = items.filter(
    (item) => item.group === "moons" || item.group === "belts"
  )

  const pages = layoutOnePerPage(
    planets,
    "planets",
    rect,
    startPageNumber,
    overlapMm
  )

  if (secondary.length > 0) {
    pages.push(
      ...layoutPack(
        secondary,
        "planets",
        rect,
        startPageNumber + pages.length,
        overlapMm
      )
    )
  }

  return pages
}

function countPagesWithGroup(
  pages: PrintPage[],
  group: PrintBodyGroup
): number {
  return pages.filter((page) =>
    page.placements.some(
      (p) =>
        p.body != null &&
        ((group === "moons" && p.body.kind === "moon") ||
          (group === "belts" &&
            (p.body.kind === "dwarf" ||
              p.body.kind === "asteroid" ||
              p.body.kind === "comet")))
    )
  ).length
}

function layoutAppendix(
  omitted: OmittedBody[],
  rect: PrintableRect,
  startPageNumber: number
): PrintPage[] {
  if (omitted.length === 0) return []

  const lineHeight = 6
  const titleSpace = 12
  const colWidth = (rect.printableWidthMm - APPENDIX_COL_GAP_MM) / 2
  const maxRows = Math.floor((rect.printableHeightMm - titleSpace) / lineHeight)

  const lines: string[] = [
    "The following bodies are not drawn at this scale:",
    ...omitted.map((entry) => {
      const size =
        entry.reason === "unknown_size"
          ? "size unknown"
          : entry.scaledMm != null
            ? formatScaledDiameter(entry.scaledMm, "metric")
            : null
      const sizeStr =
        size && typeof size === "object" && size.display !== "—"
          ? `${size.display} ${size.unit}`
          : "too small"
      const ctx = entry.context ? ` (${entry.context})` : ""
      return `• ${entry.body.name}${ctx} — ${sizeStr}`
    }),
  ]

  const pages: PrintPage[] = []
  let page = createPage(
    "appendix",
    startPageNumber,
    rect,
    "Bodies too small or unknown at this scale"
  )
  let lineIdx = 0

  const addLine = (text: string) => {
    let row = Math.floor(lineIdx / 2)
    while (row >= maxRows) {
      pages.push(page)
      page = createPage(
        "appendix",
        startPageNumber + pages.length,
        rect,
        "Bodies too small or unknown at this scale (continued)"
      )
      lineIdx = 0
      row = 0
    }

    const col = lineIdx % 2
    const x = rect.marginMm + col * (colWidth + APPENDIX_COL_GAP_MM) + 4
    const y = rect.marginMm + titleSpace + row * lineHeight

    page.placements.push({
      kind: "appendix_line",
      centerXMm: x,
      centerYMm: y,
      diameterMm: 0,
      label: text,
    })
    lineIdx++
  }

  for (const text of lines) {
    addLine(text)
  }

  pages.push(page)
  return pages
}

function renumberPages(pages: PrintPage[]): PrintPage[] {
  return pages.map((page, index) => ({ ...page, pageNumber: index + 1 }))
}

function scaleBarSpec(
  unit: PrintConfig["unit"]
): Pick<ScaleCheckBar, "lengthMm" | "tickStepMm" | "label"> {
  if (unit === "cm") {
    return {
      lengthMm: 50,
      tickStepMm: 10,
      label: "Scale check: 5 cm (print at 100%)",
    }
  }
  return {
    lengthMm: 2 * MM_PER_IN,
    tickStepMm: MM_PER_IN,
    label: "Scale check: 2 in (print at 100%)",
  }
}

function scaleBarFootprint(bar: ScaleCheckBar): FootprintRect {
  return {
    x: bar.xMm,
    y: bar.yMm,
    w: SCALE_BAR_BOX_WIDTH_MM,
    h: SCALE_BAR_HEIGHT_MM,
  }
}

function bottomLeftScaleBar(
  rect: PrintableRect,
  unit: PrintConfig["unit"]
): ScaleCheckBar {
  return {
    xMm: rect.marginMm,
    yMm: rect.marginMm + rect.printableHeightMm - SCALE_BAR_HEIGHT_MM,
    ...scaleBarSpec(unit),
  }
}

/** Printable region left after glue-overlap strips are removed. */
function packingBoundsForPlacement(
  placement: BodyPlacement,
  fallback: FootprintRect
): FootprintRect {
  if (
    placement.clipLeftMm == null ||
    placement.clipTopMm == null ||
    placement.clipWidthMm == null ||
    placement.clipHeightMm == null
  ) {
    return fallback
  }

  let x = placement.clipLeftMm
  let y = placement.clipTopMm
  let w = placement.clipWidthMm
  let h = placement.clipHeightMm
  const overlap = placement.tileOverlapMm ?? 0
  const neighbors = placement.tileNeighbors
  if (overlap > 0 && neighbors) {
    if (neighbors.left) {
      x += overlap
      w -= overlap
    }
    if (neighbors.right) w -= overlap
    if (neighbors.top) {
      y += overlap
      h -= overlap
    }
    if (neighbors.bottom) h -= overlap
  }

  if (w <= 0 || h <= 0) {
    return {
      x: placement.clipLeftMm,
      y: placement.clipTopMm,
      w: placement.clipWidthMm,
      h: placement.clipHeightMm,
    }
  }
  return { x, y, w, h }
}

function labelFootprint(placement: BodyPlacement): FootprintRect | null {
  if (
    placement.kind === "sun_tile" ||
    placement.kind === "body_tile" ||
    placement.kind === "sun_limb" ||
    placement.kind === "appendix_line"
  ) {
    return null
  }
  const labelW =
    placement.labelWidthMm ??
    estimateLabelWidthMm(placement.label, placement.subtitle ?? "")
  return {
    x: placement.centerXMm - labelW / 2,
    y: placement.centerYMm + placement.diameterMm / 2 + 2,
    w: labelW,
    h: LABEL_HEIGHT_MM,
  }
}

function rectHitsCircle(
  box: FootprintRect,
  cx: number,
  cy: number,
  radius: number
): boolean {
  return circleBlocksBox({ cx, cy, r: radius }, box)
}

function diskPlacements(page: PrintPage): BodyPlacement[] {
  return page.placements.filter(
    (placement) =>
      placement.kind !== "appendix_line" && placement.diameterMm > 0
  )
}

function chooseScaleBar(
  page: PrintPage,
  unit: PrintConfig["unit"]
): ScaleCheckBar {
  const spec = scaleBarSpec(unit)
  const disks = diskPlacements(page)
  const tiled = disks.find(
    (disk) =>
      disk.kind === "sun_tile" ||
      disk.kind === "body_tile" ||
      disk.kind === "sun_limb"
  )
  const barW = SCALE_BAR_BOX_WIDTH_MM
  const barH = SCALE_BAR_HEIGHT_MM
  const candidates: { x: number; y: number }[] = []

  if (tiled?.clipLeftMm != null) {
    const bounds = packingBoundsForPlacement(
      tiled,
      printableBoundsFromPage(page)
    )
    const cornerInset = 5
    const corners = [
      { x: bounds.x, y: bounds.y, dx: cornerInset, dy: cornerInset },
      {
        x: bounds.x + bounds.w - barW,
        y: bounds.y,
        dx: -cornerInset,
        dy: cornerInset,
      },
      {
        x: bounds.x,
        y: bounds.y + bounds.h - barH,
        dx: cornerInset,
        dy: -cornerInset,
      },
      {
        x: bounds.x + bounds.w - barW,
        y: bounds.y + bounds.h - barH,
        dx: -cornerInset,
        dy: -cornerInset,
      },
    ]
    const inside = (x: number, y: number) =>
      x >= bounds.x - 0.1 &&
      y >= bounds.y - 0.1 &&
      x + barW <= bounds.x + bounds.w + 0.1 &&
      y + barH <= bounds.y + bounds.h + 0.1
    const scoreOf = (x: number, y: number) =>
      (x + barW / 2 - tiled.centerXMm) ** 2 +
      (y + barH / 2 - tiled.centerYMm) ** 2
    const inset = corners
      .map((corner) => ({ x: corner.x + corner.dx, y: corner.y + corner.dy }))
      .filter((option) => inside(option.x, option.y))
      .map((option) => ({ ...option, score: scoreOf(option.x, option.y) }))
      .sort((a, b) => b.score - a.score)
    const flush = corners
      .filter((corner) => inside(corner.x, corner.y))
      .map((corner) => ({
        x: corner.x,
        y: corner.y,
        score: scoreOf(corner.x, corner.y),
      }))
      .sort((a, b) => b.score - a.score)
    candidates.push(...inset, ...flush)
  } else {
    candidates.push(
      {
        x: page.marginMm,
        y: page.marginMm + page.printableHeightMm - barH,
      },
      {
        x: page.marginMm + page.printableWidthMm - barW,
        y: page.marginMm + page.printableHeightMm - barH,
      },
      { x: page.marginMm, y: page.marginMm },
      {
        x: page.marginMm + page.printableWidthMm - barW,
        y: page.marginMm,
      }
    )
  }

  const fits = (x: number, y: number) => {
    const box = { x, y, w: barW, h: barH }
    for (const disk of disks) {
      if (
        rectHitsCircle(box, disk.centerXMm, disk.centerYMm, disk.diameterMm / 2)
      ) {
        return false
      }
      const label = labelFootprint(disk)
      if (label && rectsCollide(box, label, 0)) return false
    }
    return true
  }

  const chosen =
    candidates.find((candidate) => fits(candidate.x, candidate.y)) ??
    candidates[0]

  if (!chosen) {
    return {
      xMm: page.marginMm,
      yMm: page.marginMm + page.printableHeightMm - barH,
      ...spec,
    }
  }
  return { xMm: chosen.x, yMm: chosen.y, ...spec }
}

function printableBoundsFromPage(page: PrintPage): FootprintRect {
  return {
    x: page.marginMm,
    y: page.marginMm,
    w: page.printableWidthMm,
    h: page.printableHeightMm,
  }
}

function applyScaleBar(
  page: PrintPage,
  unit: PrintConfig["unit"],
  hosts: HostState[]
): void {
  const bar = chooseScaleBar(page, unit)
  page.scaleCheckBar = bar
  const host = hosts.find((entry) => entry.page === page)
  if (host) host.placed.push(scaleBarFootprint(bar))
}

function createHost(page: PrintPage, rect: PrintableRect): HostState | null {
  const disk = page.placements.find(
    (placement) => placement.body != null && placement.diameterMm > 0
  )
  if (!disk || disk.tileCoverage === "full") return null

  const bounds = packingBoundsForPlacement(disk, printableBounds(rect))
  if (
    bounds.w < MIN_LABEL_WIDTH_MM ||
    bounds.h < MIN_PRINT_MM + LABEL_HEIGHT_MM
  ) {
    return null
  }

  const placed: FootprintRect[] = []
  const label = labelFootprint(disk)
  if (label) placed.push(label)

  return {
    page,
    placed,
    bounds,
    circles: [
      {
        cx: disk.centerXMm,
        cy: disk.centerYMm,
        r: disk.diameterMm / 2 + PACK_GAP_MM,
      },
    ],
  }
}

function packIntoHosts(items: PackItem[], hosts: HostState[]): PackItem[] {
  const overflow: PackItem[] = []
  const sorted = [...items].sort((a, b) => b.diameterMm - a.diameterMm)

  for (const item of sorted) {
    const { w, h } = itemFootprintSize(item)
    let slot: { x: number; y: number } | null = null
    let host: HostState | null = null

    for (const candidate of hosts) {
      const found = findBottomLeftSlot(
        w,
        h,
        candidate.placed,
        candidate.bounds,
        PACK_GAP_MM,
        candidate.circles
      )
      if (!found) continue
      slot = found
      host = candidate
      break
    }

    if (!host || !slot) {
      overflow.push(item)
      continue
    }

    host.page.placements.push(packItemToPlacement(item, slot, w))
    host.placed.push({ x: slot.x, y: slot.y, w, h })
  }

  return overflow
}

function layoutPackedBodies(
  items: PackItem[],
  sunPages: PrintPage[],
  rect: PrintableRect,
  config: PrintConfig
): PrintPage[] {
  const oversized = items.filter((item) =>
    bodyNeedsTiling(item.diameterMm, rect)
  )
  const normal = items.filter((item) => !bodyNeedsTiling(item.diameterMm, rect))
  const hosts: HostState[] = []

  for (const page of sunPages) {
    const host = createHost(page, rect)
    if (host) hosts.push(host)
  }

  const oversizedPages: PrintPage[] = []
  for (const item of [...oversized].sort(
    (a, b) => b.diameterMm - a.diameterMm
  )) {
    const { pages: tilePages } = computeDiskTiles(
      item.body,
      item.diameterMm,
      rect,
      "planets",
      item.label,
      item.subtitle,
      "body_tile",
      sunPages.length + oversizedPages.length,
      config.tileOverlapMm
    )
    for (const tilePage of tilePages) {
      oversizedPages.push(tilePage)
      const host = createHost(tilePage, rect)
      if (host) hosts.push(host)
    }
  }

  const leading = [...sunPages, ...oversizedPages]
  if (leading[0]) {
    applyScaleBar(leading[0], config.unit, hosts)
  }

  const overflow = packIntoHosts(normal, hosts)
  const packedPages = layoutPack(
    overflow,
    "planets",
    rect,
    leading.length,
    config.tileOverlapMm,
    leading.length === 0 ? bottomLeftScaleBar(rect, config.unit) : undefined
  )

  return [...oversizedPages, ...packedPages]
}

export function computePrintLayout(
  model: ScalePageModel,
  config: PrintConfig
): PrintLayoutResult {
  const rect = printableRect(
    config.paperId,
    config.orientation,
    config.marginMm ?? PAPER_PRINT_MARGIN_MM
  )

  const sunSection = model.sections.find((s) => s.type === "sun")
  const allOmitted: OmittedBody[] = []
  const pages: PrintPage[] = []

  let sunSectionPlan: SunSectionPlan | null = null
  let sunTileWarning: string | undefined

  if (sunSection) {
    const sunResult = resolveSunPages(sunSection.body, config, rect)
    pages.push(...sunResult.pages)
    sunSectionPlan = sunResult.plan
    sunTileWarning = sunResult.warning
  }

  const flat = flattenPrintBodies(model, {
    includeMoons: config.includeMoons,
    includeBelts: config.includeBelts,
  })

  const bodyEntries = flat.filter(
    (b) =>
      b.group === "planets" ||
      (config.includeMoons && b.group === "moons") ||
      (config.includeBelts && b.group === "belts")
  )

  const bodyPack = partitionBodies(bodyEntries, config.sunMm)
  allOmitted.push(...bodyPack.omitted)

  const bodyPages =
    config.planetLayout === "pack"
      ? layoutPackedBodies(bodyPack.renderable, pages, rect, config)
      : layoutAllBodies(
          bodyPack.renderable,
          config.planetLayout,
          rect,
          pages.length,
          config.tileOverlapMm
        )
  pages.push(...bodyPages)

  const appendixPages = config.includeAppendix
    ? layoutAppendix(allOmitted, rect, pages.length)
    : []
  pages.push(...appendixPages)

  if (pages[0] && !pages[0].scaleCheckBar) {
    pages[0].scaleCheckBar = chooseScaleBar(pages[0], config.unit)
  }

  const numbered = renumberPages(pages)

  const summary = {
    totalPages: numbered.length,
    sunPages: sunSectionPlan?.pages ?? 0,
    planetPages: bodyPages.length,
    moonPages: countPagesWithGroup(numbered, "moons"),
    beltPages: countPagesWithGroup(numbered, "belts"),
    appendixPages: appendixPages.length,
  }

  return {
    pages: numbered,
    sunSection: sunSectionPlan,
    omitted: allOmitted,
    summary,
    sunTileWarning,
  }
}

export function formatLayoutSummary(
  summary: PrintLayoutResult["summary"]
): string {
  const parts: string[] = []
  if (summary.sunPages > 0) {
    parts.push(
      `${summary.sunPages} Sun page${summary.sunPages === 1 ? "" : "s"}`
    )
  }
  if (summary.planetPages > 0) {
    parts.push(
      `${summary.planetPages} planet page${summary.planetPages === 1 ? "" : "s"}`
    )
  }
  if (summary.moonPages > 0) {
    parts.push(
      `${summary.moonPages} moon page${summary.moonPages === 1 ? "" : "s"}`
    )
  }
  if (summary.beltPages > 0) {
    parts.push(
      `${summary.beltPages} belt page${summary.beltPages === 1 ? "" : "s"}`
    )
  }
  if (summary.appendixPages > 0) {
    parts.push(
      `${summary.appendixPages} appendix page${summary.appendixPages === 1 ? "" : "s"}`
    )
  }
  return `${summary.totalPages} page${summary.totalPages === 1 ? "" : "s"} (${parts.join(" + ")})`
}

/** @internal exported for tests */
export {
  printableRect,
  computeSunTiles,
  computeDiskTiles,
  bodyFitsOnPage,
  bodyNeedsTiling,
  partitionBodies,
  layoutPack,
  estimateLabelWidthMm,
  packingBoundsForPlacement,
}
