import { describe, expect, it } from "vite-plus/test"

import { KM_PER_AU } from "./distance-units"
import {
  buildDistanceRuler,
  chooseRulerMajorStepKm,
  niceDecimalStep,
} from "./distance-ruler"

describe("distance ruler", () => {
  it("picks a 1, 2, or 5 step", () => {
    expect(niceDecimalStep(0.013)).toBe(0.01)
    expect(niceDecimalStep(3.2)).toBe(2)
    expect(niceDecimalStep(8)).toBe(10)
  })

  it("spaces AU ticks near the target pixel gap", () => {
    const pxPerKm = 800 / (30 * KM_PER_AU)
    const stepKm = chooseRulerMajorStepKm(pxPerKm, "au")
    const stepPx = stepKm * pxPerKm
    expect(stepPx).toBeGreaterThan(70)
    expect(stepPx).toBeLessThan(500)
    expect(stepKm % KM_PER_AU).toBeCloseTo(0, 4)
  })

  it("builds labeled major ticks inside the viewport", () => {
    const pxPerKm = 1 / 1000
    const ticks = buildDistanceRuler({
      minKm: 0,
      maxKm: 800_000,
      pxPerKmDistance: pxPerKm,
      cameraCenterKm: 400_000,
      gutterCenterX: 400,
      unit: "km",
      viewportW: 800,
    })
    const majors = ticks.filter((tick) => tick.major && tick.label)
    expect(majors.length).toBeGreaterThan(0)
    for (const tick of ticks) {
      expect(tick.screenX).toBeGreaterThan(-41)
      expect(tick.screenX).toBeLessThan(841)
    }
  })

  it("keeps short kilometer labels on the smaller step", () => {
    const pxPerKm = 0.00000579101963
    const stepKm = chooseRulerMajorStepKm(pxPerKm, "km", 250_000_000)
    expect(stepKm).toBe(20_000_000)
  })

  it("widens kilometer ticks when the labels are long", () => {
    const pxPerKm = 0.00000579101963
    const stepKm = chooseRulerMajorStepKm(pxPerKm, "km", 15_109_385_000_000)
    expect(stepKm * pxPerKm).toBeGreaterThan(160)
  })

  it("marks Earth's distance when the ruler uses astronomical units", () => {
    const pxPerKm = 800 / (3 * KM_PER_AU)
    const ticks = buildDistanceRuler({
      minKm: 0,
      maxKm: 3 * KM_PER_AU,
      pxPerKmDistance: pxPerKm,
      cameraCenterKm: 1.5 * KM_PER_AU,
      gutterCenterX: 400,
      unit: "au",
      viewportW: 800,
    })
    const earth = ticks.filter((tick) => tick.emphasis)
    expect(earth).toHaveLength(1)
    expect(earth[0]?.label).toBe("1 AU")
    expect(earth[0]?.km).toBeCloseTo(KM_PER_AU, 0)
  })

  it("uses a light-time step when the unit is light time", () => {
    const stepKm = chooseRulerMajorStepKm(1 / 299_792.458, "ltime")
    expect(stepKm).toBeGreaterThan(0)
    const ticks = buildDistanceRuler({
      minKm: 0,
      maxKm: 299_792.458 * 120,
      pxPerKmDistance: 800 / (299_792.458 * 120),
      cameraCenterKm: 0,
      gutterCenterX: 40,
      unit: "ltime",
      viewportW: 800,
    })
    expect(ticks.some((tick) => tick.major)).toBe(true)
  })
})
