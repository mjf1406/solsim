import { describe, expect, it } from "vite-plus/test"

import {
  focusBeamPatchLength,
  focusSunLayout,
  focusWideRay,
  visibleWideRayHit,
  wideRayOffsetIsDirect,
  type FocusBeam,
} from "./focus-sun-beams"

const EARTH_TILT = 23.4
const AXIS_OVER_DISK = 1.35 / 0.62

function layout(sunOnRight: boolean) {
  return focusSunLayout({
    frameWidth: 960,
    frameHeight: 620,
    tiltDeg: EARTH_TILT,
    graphicHalfPerRadius: AXIS_OVER_DISK,
    sunOnRight,
  })
}

function byId(beams: FocusBeam[]) {
  return Object.fromEntries(beams.map((beam) => [beam.id, beam])) as Record<
    FocusBeam["id"],
    FocusBeam
  >
}

describe("focusBeamPatchLength", () => {
  it("keeps June order: north shortest, equator in the middle, south longest", () => {
    const width = 20
    const north = focusBeamPatchLength(width, 10)
    const equator = focusBeamPatchLength(width, EARTH_TILT)
    const south = focusBeamPatchLength(width, 40 + EARTH_TILT)
    expect(north).toBeGreaterThan(width)
    expect(north).toBeLessThan(width * 1.25)
    expect(equator).toBeGreaterThan(width * 1.4)
    expect(equator).toBeLessThan(width * 1.8)
    expect(south).toBeGreaterThan(width * 1.9)
    expect(south).toBeLessThanOrEqual(width * 2)
    expect(north).toBeLessThan(equator)
    expect(equator).toBeLessThan(south)
  })
})

describe("focusSunLayout", () => {
  it("uses one beam width and a sun sliver, with a large Earth", () => {
    const june = layout(true)
    const widths = june.beams.map((beam) => beam.width)
    expect(widths[0]).toBeGreaterThan(8)
    expect(new Set(widths).size).toBe(1)
    expect(june.earthRadius).toBeGreaterThan(100)
    expect(june.sunClipWidth).toBeLessThan(june.earthRadius / 2)
    expect(june.sunClipX + june.sunClipWidth).toBeCloseTo(960, 0)
    expect(june.sunX).toBeGreaterThan(960)
  })

  it("spreads June light least in the north and most in the south", () => {
    const beams = byId(layout(true).beams)
    expect(beams.north.patchLength).toBeLessThan(beams.equator.patchLength)
    expect(beams.equator.patchLength).toBeLessThan(beams.south.patchLength)
    expect(beams.north.y1).toBeLessThan(beams.equator.y1)
    expect(beams.equator.y1).toBeLessThan(beams.south.y1)
  })

  it("lifts Earth above a bottom inset and keeps the Sun beside it", () => {
    const full = layout(true)
    const lifted = focusSunLayout({
      frameWidth: 960,
      frameHeight: 620,
      tiltDeg: EARTH_TILT,
      graphicHalfPerRadius: AXIS_OVER_DISK,
      sunOnRight: true,
      bottomInset: 160,
    })
    expect(lifted.earthRadius).toBeLessThan(full.earthRadius)
    expect(lifted.earthY).toBeLessThan(full.earthY)
    expect(lifted.sunY).toBeCloseTo(lifted.earthY, 5)
    expect(lifted.earthY + lifted.earthRadius * AXIS_OVER_DISK).toBeLessThan(
      620 - 160
    )
  })

  it("shifts June Earth right of a left inset so side cards stay clear", () => {
    const full = layout(true)
    const shifted = focusSunLayout({
      frameWidth: 960,
      frameHeight: 620,
      tiltDeg: EARTH_TILT,
      graphicHalfPerRadius: AXIS_OVER_DISK,
      sunOnRight: true,
      leftInset: 280,
    })
    expect(shifted.earthX).toBeGreaterThan(full.earthX)
    expect(shifted.earthX - shifted.earthRadius).toBeGreaterThan(280)
  })

  it("puts each June beam on the sun and under the Earth", () => {
    const june = layout(true)
    for (const beam of june.beams) {
      const fromSun = Math.hypot(beam.x1 - june.sunX, beam.y1 - june.sunY)
      expect(fromSun).toBeLessThan(june.sunRadius)
      expect(beam.x1).toBeLessThan(june.sunX)
      expect(beam.x2).toBeCloseTo(june.earthX, 5)
      expect(beam.y2).toBeCloseTo(beam.y1, 5)
      expect(beam.x1).toBeGreaterThan(june.earthX)
    }
  })

  it("makes December's south patch the short one", () => {
    const december = layout(false)
    const beams = byId(december.beams)
    expect(beams.south.patchLength).toBeLessThan(beams.equator.patchLength)
    expect(beams.equator.patchLength).toBeLessThan(beams.north.patchLength)
    expect(december.sunX).toBeLessThan(0)
    expect(december.sunClipX).toBeCloseTo(0, 0)
  })
})

describe("focusWideRay", () => {
  it("spans Earth's diameter and runs from the globe into the Sun", () => {
    const june = layout(true)
    const ray = focusWideRay({
      earthX: june.earthX,
      earthY: june.earthY,
      earthRadius: june.earthRadius,
      sunX: june.sunX,
    })
    expect(ray.height).toBeCloseTo(june.earthRadius * 2)
    expect(ray.y).toBeCloseTo(june.earthY - june.earthRadius)
    expect(ray.x).toBeCloseTo(june.earthX)
    expect(ray.x + ray.width).toBeCloseTo(june.sunX)
    expect(ray.stops[0]?.offset).toBe(0)
    expect(ray.stops.at(-1)?.offset).toBe(1)
  })

  it("stays straight-on in the middle and glancing at both edges", () => {
    const ray = focusWideRay({
      earthX: 200,
      earthY: 200,
      earthRadius: 80,
      sunX: 900,
    })
    const mid = ray.stops[Math.floor(ray.stops.length / 2)]!
    const top = ray.stops[0]!
    const bottom = ray.stops.at(-1)!
    expect(mid.incidenceDeg).toBeCloseTo(0)
    expect(top.incidenceDeg).toBeCloseTo(90)
    expect(bottom.incidenceDeg).toBeCloseTo(90)
    expect(top.incidenceDeg).toBeCloseTo(bottom.incidenceDeg)
  })

  it("calls the warm middle direct and the blue edges indirect", () => {
    expect(wideRayOffsetIsDirect(0.5)).toBe(true)
    expect(wideRayOffsetIsDirect(0)).toBe(false)
    expect(wideRayOffsetIsDirect(1)).toBe(false)
    const inside = Math.sin((25 * Math.PI) / 180)
    expect(wideRayOffsetIsDirect((1 - inside) / 2)).toBe(true)
    expect(wideRayOffsetIsDirect((1 + inside) / 2)).toBe(true)
    const past = Math.sin((27 * Math.PI) / 180)
    expect(wideRayOffsetIsDirect((1 - past) / 2)).toBe(false)
    expect(wideRayOffsetIsDirect((1 + past) / 2)).toBe(false)
  })

  it("covers the ray from Earth's edge to the Sun", () => {
    const june = layout(true)
    const ray = focusWideRay({
      earthX: june.earthX,
      earthY: june.earthY,
      earthRadius: june.earthRadius,
      sunX: june.sunX,
    })
    const hit = visibleWideRayHit({
      earthX: june.earthX,
      earthRadius: june.earthRadius,
      sunClipX: june.sunClipX,
      sunClipWidth: june.sunClipWidth,
      sunOnRight: true,
      rayY: ray.y,
      rayHeight: ray.height,
    })
    expect(hit).not.toBeNull()
    if (!hit) return
    expect(hit.left).toBeCloseTo(june.earthX + june.earthRadius)
    expect(hit.left + hit.width).toBeCloseTo(june.sunClipX)
    expect(hit.top).toBeCloseTo(ray.y)
    expect(hit.height).toBeCloseTo(ray.height)
  })
})
