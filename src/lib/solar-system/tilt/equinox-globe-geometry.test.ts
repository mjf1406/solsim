import { describe, expect, it } from "vite-plus/test"

import {
  EQUINOX_ART_ROLL_COMPENSATION_DEG,
  MARCH_PITCH_DEG,
  SEPTEMBER_PITCH_DEG,
  equinoxGlobeGeometry,
  equinoxPitchDeg,
} from "./equinox-globe-geometry"

const RADIUS = 100
const AXIS_OVER_DISK = 1.35 / 0.62

function geometry(tip: "toward" | "away") {
  return equinoxGlobeGeometry({
    tip,
    earthRadius: RADIUS,
    axisHalfPerRadius: AXIS_OVER_DISK,
  })
}

describe("equinoxPitchDeg", () => {
  it("uses the March and September painting pitches", () => {
    expect(EQUINOX_ART_ROLL_COMPENSATION_DEG).toBe(9)
    expect(equinoxPitchDeg("toward")).toBe(MARCH_PITCH_DEG)
    expect(equinoxPitchDeg("away")).toBe(SEPTEMBER_PITCH_DEG)
  })
})

describe("equinoxGlobeGeometry poles", () => {
  it("puts the March north pole on the front face and the south pole behind", () => {
    const march = geometry("toward")
    const cosPitch = Math.cos((MARCH_PITCH_DEG * Math.PI) / 180)
    expect(march.northPole.front).toBe(true)
    expect(march.southPole.front).toBe(false)
    expect(march.northPole.x).toBe(0)
    expect(march.southPole.x).toBe(0)
    expect(march.northPole.y).toBeCloseTo(-RADIUS * cosPitch, 5)
    expect(march.southPole.y).toBeCloseTo(RADIUS * cosPitch, 5)
    expect(march.northPole.y).toBeCloseTo(-80.45, 1)
  })

  it("puts the September south pole on the front face and the north pole behind", () => {
    const september = geometry("away")
    const cosPitch = Math.cos((SEPTEMBER_PITCH_DEG * Math.PI) / 180)
    expect(september.northPole.front).toBe(false)
    expect(september.southPole.front).toBe(true)
    expect(september.northPole.y).toBeCloseTo(-RADIUS * cosPitch, 5)
    expect(september.southPole.y).toBeCloseTo(RADIUS * cosPitch, 5)
    expect(september.southPole.y).toBeCloseTo(98.34, 1)
  })
})

describe("equinoxGlobeGeometry equator", () => {
  it("bows the March front arc downward through the southern half", () => {
    const march = geometry("toward")
    const ry = RADIUS * Math.abs(Math.sin((MARCH_PITCH_DEG * Math.PI) / 180))
    expect(march.equator.sweep).toBe(0)
    expect(march.equator.rx).toBe(RADIUS)
    expect(march.equator.ry).toBeCloseTo(ry, 5)
    expect(march.equator.ry).toBeCloseTo(59.4, 1)
    expect(march.equator.leftX).toBe(-RADIUS)
    expect(march.equator.rightX).toBe(RADIUS)
    expect(march.equator.y).toBe(0)
    expect(march.equator.path).toContain(" 0 0 0 ")
  })

  it("bows the September front arc upward through the northern half", () => {
    const september = geometry("away")
    const ry =
      RADIUS * Math.abs(Math.sin((SEPTEMBER_PITCH_DEG * Math.PI) / 180))
    expect(september.equator.sweep).toBe(1)
    expect(september.equator.ry).toBeCloseTo(ry, 5)
    expect(september.equator.ry).toBeCloseTo(18.1, 1)
    expect(september.equator.path).toContain(" 0 0 1 ")
  })
})

describe("equinoxGlobeGeometry axis", () => {
  it("starts the near rod at the visible pole and the far rod at the center", () => {
    const march = geometry("toward")
    expect(march.nearAxis.pole).toBe("north")
    expect(march.farAxis.pole).toBe("south")
    expect(march.nearAxis.startY).toBeCloseTo(march.northPole.y, 5)
    expect(march.farAxis.startY).toBe(0)
    expect(march.nearAxis.tipY).toBeLessThan(march.northPole.y)
    expect(march.farAxis.tipY).toBeGreaterThan(RADIUS)

    const september = geometry("away")
    expect(september.nearAxis.pole).toBe("south")
    expect(september.farAxis.pole).toBe("north")
    expect(september.nearAxis.startY).toBeCloseTo(september.southPole.y, 5)
    expect(september.farAxis.startY).toBe(0)
    expect(september.nearAxis.tipY).toBeGreaterThan(september.southPole.y)
    expect(september.farAxis.tipY).toBeLessThan(-RADIUS)
  })

  it("keeps both tips inside the reserved axis reach", () => {
    for (const tip of ["toward", "away"] as const) {
      const globe = geometry(tip)
      expect(Math.abs(globe.nearAxis.tipY)).toBeLessThanOrEqual(
        globe.axisHalfPx + 1e-9
      )
      expect(Math.abs(globe.farAxis.tipY)).toBeLessThanOrEqual(
        globe.axisHalfPx + 1e-9
      )
      expect(Math.abs(globe.nearAxis.tipY)).toBeCloseTo(
        Math.abs(globe.farAxis.tipY),
        5
      )
    }
    expect(Math.abs(geometry("toward").nearAxis.tipY)).toBeCloseTo(175.2, 1)
    expect(Math.abs(geometry("away").nearAxis.tipY)).toBeCloseTo(214.1, 1)
  })

  it("makes the near pole larger and the near tip wider than the far tip", () => {
    const march = geometry("toward")
    const september = geometry("away")
    const radius = RADIUS * 2
    const northDot = Math.max(12, radius * 0.055)
    const southDot = northDot * 0.85

    expect(march.nearAxis.poleDotRadius).toBeGreaterThan(
      march.farAxis.poleDotRadius
    )
    expect(march.nearAxis.poleDotRadius).toBeGreaterThan(northDot / 2)
    expect(march.farAxis.poleDotRadius).toBeLessThan(southDot / 2)
    expect(september.nearAxis.poleDotRadius).toBeGreaterThan(southDot / 2)
    expect(september.farAxis.poleDotRadius).toBeLessThan(northDot / 2)
    expect(september.farAxis.poleDotRadius).toBeGreaterThan(
      september.nearAxis.poleDotRadius
    )

    for (const globe of [march, september]) {
      expect(globe.nearAxis.widthAtTip).toBeGreaterThan(
        globe.farAxis.widthAtTip
      )
      expect(globe.nearAxis.widthAtTip).toBeGreaterThan(
        globe.nearAxis.widthAtStart
      )
      expect(globe.farAxis.widthAtTip).toBeLessThan(globe.farAxis.widthAtStart)
      expect(globe.nearAxis.collarRadius).toBeGreaterThan(0)
      expect(globe.farAxis.collarRadius).toBe(0)
      expect(globe.farAxis.opacity).toBeLessThan(globe.nearAxis.opacity)
    }
  })

  it("uses a stronger perspective cue on March than on September", () => {
    const march = geometry("toward")
    const september = geometry("away")
    const marchTaper = march.nearAxis.widthAtTip / march.nearAxis.widthAtStart
    const septemberTaper =
      september.nearAxis.widthAtTip / september.nearAxis.widthAtStart
    expect(marchTaper).toBeGreaterThan(septemberTaper)
  })
})
