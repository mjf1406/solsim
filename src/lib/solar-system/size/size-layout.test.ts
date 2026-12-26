import { describe, expect, it } from "vite-plus/test"

import { OVERSIZED_DISK_VISIBLE_ARC_PX } from "@/lib/canvas/oversized-left-sliver-anchor"

import {
  computeSizeLayout,
  type SizeLayoutBody,
  type SizeLayoutInset,
} from "./size-layout"

const inset: SizeLayoutInset = { top: 10, right: 10, bottom: 10, left: 10 }

function measureLabel(name: string): { w: number; h: number } {
  return { w: name.length * 7, h: 14 }
}

function body(
  canvasId: string,
  kind: SizeLayoutBody["kind"],
  name: string,
  diameterPx: number,
  parentCanvasId: string | null = null,
  orbitAu: number | null = null
): SizeLayoutBody {
  return { canvasId, kind, name, diameterPx, parentCanvasId, orbitAu }
}

describe("computeSizeLayout", () => {
  it("places the Sun left of the planets in orbit order", () => {
    const map = computeSizeLayout({
      bodies: [
        body("star:10", "star", "Sun", 80),
        body("planet:1", "planet", "Mercury", 10),
        body("planet:2", "planet", "Venus", 16),
      ],
      width: 900,
      height: 600,
      inset,
      mode: "orbit",
      measureLabel,
    })
    expect(map.get("star:10")!.cx).toBeLessThan(map.get("planet:1")!.cx)
    expect(map.get("planet:1")!.cx).toBeLessThan(map.get("planet:2")!.cx)
    expect(map.get("star:10")!.cy).toBeCloseTo(map.get("planet:1")!.cy)
    expect(map.get("planet:1")!.cy).toBeCloseTo(map.get("planet:2")!.cy)
  })

  it("keeps a moon to the right of its planet without overlapping the disk", () => {
    const earthD = 80
    const moonD = 24
    const map = computeSizeLayout({
      bodies: [
        body("planet:399", "planet", "Earth", earthD),
        body("moon:301", "moon", "Moon", moonD, "planet:399"),
      ],
      width: 900,
      height: 600,
      inset,
      mode: "orbit",
      measureLabel,
    })
    const earth = map.get("planet:399")!
    const moon = map.get("moon:301")!
    expect(moon.cx).toBeGreaterThan(earth.cx)
    const dist = Math.hypot(moon.cx - earth.cx, moon.cy - earth.cy)
    expect(dist).toBeGreaterThanOrEqual(earthD / 2 + moonD / 2 - 0.01)
  })

  it("anchors an oversized Sun on the left sliver and starts planets after it", () => {
    const sunD = 2000
    const map = computeSizeLayout({
      bodies: [
        body("star:10", "star", "Sun", sunD),
        body("planet:1", "planet", "Mercury", 20),
      ],
      width: 800,
      height: 600,
      inset,
      mode: "orbit",
      measureLabel,
    })
    const sun = map.get("star:10")!
    expect(sun.cx + sunD / 2).toBeCloseTo(
      inset.left + OVERSIZED_DISK_VISIBLE_ARC_PX
    )
    expect(map.get("planet:1")!.cx).toBeGreaterThan(
      inset.left + OVERSIZED_DISK_VISIBLE_ARC_PX
    )
    expect(sun.cy).toBeCloseTo(map.get("planet:1")!.cy)
  })

  it("orders orbit mode by distance from the Sun, not by size", () => {
    const map = computeSizeLayout({
      bodies: [
        body("planet:599", "planet", "Jupiter", 100, null, 5.2),
        body("planet:1", "planet", "Mercury", 10, null, 0.39),
        body("planet:399", "planet", "Earth", 40, null, 1),
      ],
      width: 900,
      height: 600,
      inset,
      mode: "orbit",
      measureLabel,
    })
    expect(map.get("planet:1")!.cx).toBeLessThan(map.get("planet:399")!.cx)
    expect(map.get("planet:399")!.cx).toBeLessThan(map.get("planet:599")!.cx)
  })

  it("stacks a host's moons by orbit distance, closest at the top", () => {
    const map = computeSizeLayout({
      bodies: [
        body("planet:599", "planet", "Jupiter", 80, null, 5.2),
        body("moon:504", "moon", "Callisto", 40, "planet:599", 0.0126),
        body("moon:501", "moon", "Io", 30, "planet:599", 0.0028),
      ],
      width: 900,
      height: 600,
      inset,
      mode: "orbit",
      measureLabel,
    })
    const jupiter = map.get("planet:599")!
    const io = map.get("moon:501")!
    const callisto = map.get("moon:504")!
    expect(io.cx).toBeGreaterThan(jupiter.cx)
    expect(callisto.cx).toBeGreaterThan(io.cx)
    expect(io.cy).toBeLessThan(callisto.cy)
  })

  it("nudges farther moons right and keeps the vertical stack", () => {
    const map = computeSizeLayout({
      bodies: [
        body("planet:599", "planet", "Jupiter", 80, null, 5.2),
        body("moon:504", "moon", "Callisto", 20, "planet:599", 0.0126),
        body("moon:502", "moon", "Europa", 20, "planet:599", 0.0045),
        body("moon:501", "moon", "Io", 20, "planet:599", 0.0028),
      ],
      width: 900,
      height: 600,
      inset,
      mode: "orbit",
      measureLabel,
    })
    const io = map.get("moon:501")!
    const europa = map.get("moon:502")!
    const callisto = map.get("moon:504")!
    const step = europa.cx - io.cx
    expect(io.cy).toBeLessThan(europa.cy)
    expect(europa.cy).toBeLessThan(callisto.cy)
    expect(step).toBe(14)
    expect(callisto.cx - europa.cx).toBeCloseTo(step)
  })

  it("orders size mode from largest to smallest", () => {
    const map = computeSizeLayout({
      bodies: [
        body("planet:399", "planet", "Earth", 40, null, 1),
        body("planet:599", "planet", "Jupiter", 100, null, 5.2),
        body("moon:301", "moon", "Moon", 12, null, 0.0026),
      ],
      width: 900,
      height: 600,
      inset,
      mode: "size",
      measureLabel,
    })
    expect(map.get("planet:599")!.cx).toBeLessThan(map.get("planet:399")!.cx)
    expect(map.get("planet:399")!.cx).toBeLessThan(map.get("moon:301")!.cx)
  })

  it("stacks disks on one center and staggers labels", () => {
    const map = computeSizeLayout({
      bodies: [
        body("planet:399", "planet", "Earth", 40),
        body("planet:599", "planet", "Jupiter", 100),
      ],
      width: 800,
      height: 600,
      inset,
      mode: "stack",
      measureLabel,
    })
    const earth = map.get("planet:399")!
    const jupiter = map.get("planet:599")!
    expect(earth.cx).toBeCloseTo(jupiter.cx)
    expect(earth.cy).toBeCloseTo(jupiter.cy)
    expect(earth.labelDy).not.toBe(jupiter.labelDy)
    expect((earth.labelDy + jupiter.labelDy) / 2).toBeCloseTo(0)
    expect(earth.labelX).toBe(jupiter.labelX)
    expect(earth.forceLabelOutside).toBe(true)
    expect(jupiter.forceLabelOutside).toBe(true)
  })

  it("keeps stack labels inside the right edge when the disk is huge", () => {
    const map = computeSizeLayout({
      bodies: [
        body("star:10", "star", "Sun", 5000),
        body("planet:399", "planet", "Earth", 40),
      ],
      width: 800,
      height: 600,
      inset,
      mode: "stack",
      measureLabel,
    })
    const sun = map.get("star:10")!
    const earth = map.get("planet:399")!
    expect(sun.labelX).toBe(earth.labelX)
    const widest = "Earth".length * 7
    expect(sun.labelX! + widest).toBeLessThanOrEqual(800 - inset.right + 0.01)
    expect(sun.labelX!).toBeGreaterThanOrEqual(inset.left)
  })

  it("wraps to a second row when the line runs out of width", () => {
    const map = computeSizeLayout({
      bodies: [
        body("planet:1", "planet", "One", 100),
        body("planet:2", "planet", "Two", 100),
        body("planet:3", "planet", "Three", 100),
      ],
      width: 250,
      height: 600,
      inset,
      mode: "orbit",
      measureLabel,
    })
    expect(map.get("planet:3")!.cy).toBeGreaterThan(map.get("planet:1")!.cy)
  })

  it("returns no points for an empty viewport", () => {
    expect(
      computeSizeLayout({
        bodies: [body("planet:1", "planet", "Earth", 40)],
        width: 0,
        height: 600,
        inset,
        mode: "orbit",
        measureLabel,
      }).size
    ).toBe(0)
  })
})
