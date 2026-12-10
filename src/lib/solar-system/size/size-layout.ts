import {
  canvasLabelFitsInsideDisk,
  CANVAS_BODY_LABEL_OUTSIDE_GAP_PX,
} from "@/lib/canvas"
import {
  leftSliverAnchorCenter,
  OVERSIZED_DISK_VISIBLE_ARC_PX,
  shouldAnchorDiskOnLeft,
} from "@/lib/canvas/oversized-left-sliver-anchor"

import type { SizeBodyKind } from "@/routes/_app/solar-system/size/-data"

/** How bodies are arranged on the size canvas. `"orbit"` is the default. */
export type SizeLayoutMode = "orbit" | "size" | "stack"

export type SizeLayoutInset = {
  top: number
  right: number
  bottom: number
  left: number
}

export type SizeLayoutBody = {
  canvasId: string
  kind: SizeBodyKind
  name: string
  diameterPx: number
  /** Host canvas id when this body is a moon. */
  parentCanvasId: string | null
  /**
   * Semi-major axis in AU. Distance from the Sun for Sun-orbiters.
   * Distance from the host for moons. Null when unknown.
   */
  orbitAu: number | null
}

export type SizeLayoutPoint = {
  cx: number
  cy: number
  /** Added to `cy` when drawing the name so stacked labels stay apart. */
  labelDy: number
  /** When true, the name sits to the right of the disk instead of inside it. */
  forceLabelOutside: boolean
  /** Left edge of a stack-mode label column. Unset for other layouts. */
  labelX?: number
}

export type SizeLayoutInput = {
  bodies: readonly SizeLayoutBody[]
  width: number
  height: number
  inset: SizeLayoutInset
  mode: SizeLayoutMode
  measureLabel: (name: string) => { w: number; h: number }
}

const SLOT_GAP_PX = 18
const ROW_GAP_PX = 22
const MOON_GAP_PX = 10
/** Extra pixels to the right for each step farther from the host. */
const MOON_ORBIT_NUDGE_PX = 14

const ORBIT_KIND_RANK: Record<SizeBodyKind, number> = {
  star: 0,
  planet: 1,
  dwarf: 2,
  asteroid: 3,
  comet: 4,
  scifi: 5,
  moon: 6,
}

type LabelBox = { w: number; h: number; outside: boolean }

type LocalPoint = SizeLayoutPoint & { canvasId: string }

/**
 * Deterministic centers for the size canvas. Orbit mode orders each kind by
 * semi-major axis, Sun outward, and stacks each host's moons to its right,
 * closest orbit at the top. Farther moons keep that column and step a little
 * further right. Size mode sorts largest to smallest. Stack mode
 * shares one center and staggers labels downward.
 */
export function computeSizeLayout(
  input: SizeLayoutInput
): Map<string, SizeLayoutPoint> {
  const out = new Map<string, SizeLayoutPoint>()
  const { width, height, inset, mode, measureLabel } = input
  if (!(width > 0) || !(height > 0)) return out

  const bodies = input.bodies.map((body, inputIndex) => ({
    ...body,
    inputIndex,
  }))
  const measure = (name: string, diameterPx: number): LabelBox => {
    const box = measureLabel(name)
    const outside = !canvasLabelFitsInsideDisk(box.w, box.h, diameterPx / 2)
    return { w: box.w, h: box.h, outside }
  }

  if (mode === "stack") {
    placeStack(bodies, width, height, inset, measure, out)
    return out
  }

  const contentLeft0 = inset.left
  const contentRight = width - inset.right
  const contentTop = inset.top
  const contentBottom = height - inset.bottom
  if (contentRight <= contentLeft0 || contentBottom <= contentTop) return out

  const byId = new Map(bodies.map((body) => [body.canvasId, body]))
  const moonsByParent = new Map<string, typeof bodies>()
  for (const body of bodies) {
    if (body.kind !== "moon" || !body.parentCanvasId) continue
    if (!byId.has(body.parentCanvasId)) continue
    const list = moonsByParent.get(body.parentCanvasId) ?? []
    list.push(body)
    moonsByParent.set(body.parentCanvasId, list)
  }

  const hostedMoonIds = new Set<string>()
  if (mode === "orbit") {
    for (const list of moonsByParent.values()) {
      for (const moon of list) hostedMoonIds.add(moon.canvasId)
    }
  }

  let contentLeft = contentLeft0
  const loose: typeof bodies = []
  for (const body of bodies) {
    if (hostedMoonIds.has(body.canvasId)) continue
    if (
      body.kind === "star" &&
      shouldAnchorDiskOnLeft(body.diameterPx, width, height)
    ) {
      const anchor = leftSliverAnchorCenter(
        body.diameterPx,
        height,
        OVERSIZED_DISK_VISIBLE_ARC_PX,
        inset.left
      )
      out.set(body.canvasId, {
        cx: anchor.cx,
        cy: anchor.cy,
        labelDy: 0,
        forceLabelOutside: false,
      })
      contentLeft = Math.max(
        contentLeft,
        inset.left + OVERSIZED_DISK_VISIBLE_ARC_PX + SLOT_GAP_PX
      )
      if (mode === "orbit") {
        const moons = moonsByParent.get(body.canvasId) ?? []
        placeMoonColumn(
          moons,
          contentLeft,
          anchor.cy,
          contentTop,
          contentBottom,
          measure,
          out,
          "orbit"
        )
        contentLeft =
          columnRight(moons, contentLeft, measure, "orbit") + SLOT_GAP_PX
      }
      continue
    }
    loose.push(body)
  }

  const slots: LocalPoint[][] = []
  if (mode === "orbit") {
    const hosts = loose
      .filter((body) => body.kind !== "moon")
      .slice()
      .sort((a, b) => {
        const rank = ORBIT_KIND_RANK[a.kind] - ORBIT_KIND_RANK[b.kind]
        if (rank !== 0) return rank
        return compareByOrbitAu(a, b)
      })
    for (const host of hosts) {
      slots.push(
        hostSlot(host, moonsByParent.get(host.canvasId) ?? [], measure)
      )
    }
    const parkedMoons = loose.filter((body) => body.kind === "moon")
    for (const moon of parkedMoons) {
      slots.push(hostSlot(moon, [], measure))
    }
  } else {
    const ordered = loose.slice().sort((a, b) => {
      const bySize = b.diameterPx - a.diameterPx
      if (bySize !== 0) return bySize
      return a.inputIndex - b.inputIndex
    })
    for (const body of ordered) slots.push(hostSlot(body, [], measure))
  }

  packSlots(slots, contentLeft, contentRight, contentTop, contentBottom, out)
  return out
}

function finiteOrbitAu(value: number | null): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return null
  }
  return value
}

/** Closer orbits first. Missing distances keep input order. */
function compareByOrbitAu(
  a: { orbitAu: number | null; inputIndex: number },
  b: { orbitAu: number | null; inputIndex: number }
): number {
  const au = finiteOrbitAu(a.orbitAu)
  const bu = finiteOrbitAu(b.orbitAu)
  if (au != null && bu != null && au !== bu) return au - bu
  if (au != null && bu == null) return -1
  if (au == null && bu != null) return 1
  return a.inputIndex - b.inputIndex
}

/** Closer to the host first. Missing distances fall back to name. */
function compareMoonsByOrbit(a: SizeLayoutBody, b: SizeLayoutBody): number {
  const au = finiteOrbitAu(a.orbitAu)
  const bu = finiteOrbitAu(b.orbitAu)
  if (au != null && bu != null && au !== bu) return au - bu
  if (au != null && bu == null) return -1
  if (au == null && bu != null) return 1
  return a.name.localeCompare(b.name)
}

function compareMoonsBySize(a: SizeLayoutBody, b: SizeLayoutBody): number {
  return b.diameterPx - a.diameterPx || a.name.localeCompare(b.name)
}

function moonOrbitNudgePx(index: number, moonOrder: "orbit" | "size"): number {
  if (moonOrder !== "orbit") return 0
  return index * MOON_ORBIT_NUDGE_PX
}

function hostSlot(
  host: SizeLayoutBody,
  moons: readonly SizeLayoutBody[],
  measure: (name: string, diameterPx: number) => LabelBox
): LocalPoint[] {
  const diameter = Math.max(host.diameterPx, 1)
  const label = measure(host.name, diameter)
  const hostBlockWidth =
    diameter + (label.outside ? CANVAS_BODY_LABEL_OUTSIDE_GAP_PX + label.w : 0)
  const hostBlockHeight = Math.max(diameter, label.h)

  const moonRows = moons
    .slice()
    .sort(compareMoonsByOrbit)
    .map((moon) => {
      const moonDiameter = Math.max(moon.diameterPx, 1)
      const moonLabel = measure(moon.name, moonDiameter)
      const rowWidth =
        moonDiameter +
        (moonLabel.outside ? CANVAS_BODY_LABEL_OUTSIDE_GAP_PX + moonLabel.w : 0)
      const rowHeight = Math.max(moonDiameter, moonLabel.h)
      return { moon, moonDiameter, rowWidth, rowHeight }
    })

  let moonColWidth = 0
  let moonColHeight = 0
  for (let i = 0; i < moonRows.length; i++) {
    const row = moonRows[i]!
    moonColWidth = Math.max(
      moonColWidth,
      moonOrbitNudgePx(i, "orbit") + row.rowWidth
    )
    moonColHeight += row.rowHeight
  }
  if (moonRows.length > 1) moonColHeight += MOON_GAP_PX * (moonRows.length - 1)

  const slotWidth =
    hostBlockWidth + (moonRows.length > 0 ? MOON_GAP_PX + moonColWidth : 0)
  const slotHeight = Math.max(hostBlockHeight, moonColHeight)
  const hostCy = slotHeight / 2
  const points: LocalPoint[] = [
    {
      canvasId: host.canvasId,
      cx: diameter / 2,
      cy: hostCy,
      labelDy: 0,
      forceLabelOutside: false,
    },
  ]

  if (moonRows.length > 0) {
    let y = (slotHeight - moonColHeight) / 2
    const moonLeft = hostBlockWidth + MOON_GAP_PX
    for (let i = 0; i < moonRows.length; i++) {
      const row = moonRows[i]!
      points.push({
        canvasId: row.moon.canvasId,
        cx: moonLeft + moonOrbitNudgePx(i, "orbit") + row.moonDiameter / 2,
        cy: y + row.rowHeight / 2,
        labelDy: 0,
        forceLabelOutside: false,
      })
      y += row.rowHeight + MOON_GAP_PX
    }
  }

  attachSlotSize(points, slotWidth, slotHeight)
  return points
}

const slotSize = new WeakMap<LocalPoint[], { width: number; height: number }>()

function attachSlotSize(
  points: LocalPoint[],
  width: number,
  height: number
): void {
  slotSize.set(points, { width, height })
}

function packSlots(
  slots: LocalPoint[][],
  contentLeft: number,
  contentRight: number,
  contentTop: number,
  contentBottom: number,
  out: Map<string, SizeLayoutPoint>
): void {
  const contentWidth = Math.max(0, contentRight - contentLeft)
  const rows: { slots: LocalPoint[][]; height: number; width: number }[] = []
  let row: LocalPoint[][] = []
  let rowWidth = 0
  let rowHeight = 0

  const flush = () => {
    if (row.length === 0) return
    rows.push({ slots: row, height: rowHeight, width: rowWidth })
    row = []
    rowWidth = 0
    rowHeight = 0
  }

  for (const slot of slots) {
    const size = slotSize.get(slot) ?? { width: 1, height: 1 }
    const gap = row.length > 0 ? SLOT_GAP_PX : 0
    if (row.length > 0 && rowWidth + gap + size.width > contentWidth) flush()
    const nextGap = row.length > 0 ? SLOT_GAP_PX : 0
    row.push(slot)
    rowWidth += nextGap + size.width
    rowHeight = Math.max(rowHeight, size.height)
  }
  flush()

  const totalHeight =
    rows.reduce((sum, item) => sum + item.height, 0) +
    Math.max(0, rows.length - 1) * ROW_GAP_PX
  const available = contentBottom - contentTop
  let y = contentTop
  if (totalHeight < available) y += (available - totalHeight) / 2

  for (const item of rows) {
    let x = contentLeft
    for (const slot of item.slots) {
      const size = slotSize.get(slot) ?? { width: 1, height: 1 }
      const yShift = (item.height - size.height) / 2
      for (const point of slot) {
        out.set(point.canvasId, {
          cx: x + point.cx,
          cy: y + yShift + point.cy,
          labelDy: point.labelDy,
          forceLabelOutside: point.forceLabelOutside,
        })
      }
      x += size.width + SLOT_GAP_PX
    }
    y += item.height + ROW_GAP_PX
  }
}

function placeMoonColumn(
  moons: readonly SizeLayoutBody[],
  left: number,
  anchorCy: number,
  contentTop: number,
  contentBottom: number,
  measure: (name: string, diameterPx: number) => LabelBox,
  out: Map<string, SizeLayoutPoint>,
  moonOrder: "orbit" | "size" = "size"
): void {
  if (moons.length === 0) return
  const rows = moons
    .slice()
    .sort(moonOrder === "orbit" ? compareMoonsByOrbit : compareMoonsBySize)
    .map((moon) => {
      const diameter = Math.max(moon.diameterPx, 1)
      const label = measure(moon.name, diameter)
      return {
        moon,
        diameter,
        height: Math.max(diameter, label.h),
      }
    })
  let columnHeight = rows.reduce((sum, row) => sum + row.height, 0)
  if (rows.length > 1) columnHeight += MOON_GAP_PX * (rows.length - 1)
  let y = anchorCy - columnHeight / 2
  const maxTop = contentBottom - columnHeight
  y = Math.min(Math.max(y, contentTop), Math.max(contentTop, maxTop))
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!
    out.set(row.moon.canvasId, {
      cx: left + moonOrbitNudgePx(i, moonOrder) + row.diameter / 2,
      cy: y + row.height / 2,
      labelDy: 0,
      forceLabelOutside: false,
    })
    y += row.height + MOON_GAP_PX
  }
}

function columnRight(
  moons: readonly SizeLayoutBody[],
  left: number,
  measure: (name: string, diameterPx: number) => LabelBox,
  moonOrder: "orbit" | "size" = "size"
): number {
  const ordered = moons
    .slice()
    .sort(moonOrder === "orbit" ? compareMoonsByOrbit : compareMoonsBySize)
  let width = 0
  for (let i = 0; i < ordered.length; i++) {
    const moon = ordered[i]!
    const diameter = Math.max(moon.diameterPx, 1)
    const label = measure(moon.name, diameter)
    const rowWidth =
      diameter +
      (label.outside ? CANVAS_BODY_LABEL_OUTSIDE_GAP_PX + label.w : 0)
    width = Math.max(width, moonOrbitNudgePx(i, moonOrder) + rowWidth)
  }
  return left + width
}

function placeStack(
  bodies: readonly (SizeLayoutBody & { inputIndex: number })[],
  width: number,
  height: number,
  inset: SizeLayoutInset,
  measure: (name: string, diameterPx: number) => LabelBox,
  out: Map<string, SizeLayoutPoint>
): void {
  const contentLeft = inset.left
  const contentRight = width - inset.right
  const contentTop = inset.top
  const contentBottom = height - inset.bottom
  const cx = (contentLeft + contentRight) / 2
  const cy = (contentTop + contentBottom) / 2
  const disks = bodies.filter((body) => body.kind !== "moon")
  const moons = bodies.filter((body) => body.kind === "moon")
  const stacked = (disks.length > 0 ? disks : moons).slice().sort((a, b) => {
    const bySize = b.diameterPx - a.diameterPx
    if (bySize !== 0) return bySize
    return a.inputIndex - b.inputIndex
  })
  const sideMoons = disks.length > 0 ? moons : []
  const labelGap = 6
  const rows = stacked.map((body) => {
    const diameter = Math.max(body.diameterPx, 1)
    return { body, diameter, label: measure(body.name, diameter) }
  })
  let listHeight = rows.reduce((sum, row) => sum + row.label.h, 0)
  if (rows.length > 1) listHeight += labelGap * (rows.length - 1)
  let labelTop = cy - listHeight / 2
  const maxTop = contentBottom - listHeight
  labelTop = Math.min(
    Math.max(labelTop, contentTop),
    Math.max(contentTop, maxTop)
  )
  let maxR = 0
  let widest = 0
  for (const row of rows) {
    maxR = Math.max(maxR, row.diameter / 2)
    widest = Math.max(widest, row.label.w)
  }
  let labelX = cx + maxR + SLOT_GAP_PX
  if (labelX + widest > contentRight) labelX = contentRight - widest
  if (labelX < contentLeft) labelX = contentLeft
  let y = labelTop
  for (const row of rows) {
    const labelCy = y + row.label.h / 2
    out.set(row.body.canvasId, {
      cx,
      cy,
      labelDy: labelCy - cy,
      forceLabelOutside: true,
      labelX,
    })
    y += row.label.h + labelGap
  }
  if (sideMoons.length === 0) return
  const left = Math.min(contentRight - 8, cx + maxR + SLOT_GAP_PX)
  placeMoonColumn(sideMoons, left, cy, contentTop, contentBottom, measure, out)
}
