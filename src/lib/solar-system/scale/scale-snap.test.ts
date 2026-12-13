import { describe, expect, it } from "vite-plus/test"

import {
  computeMoonPowerOfTwoSnapStops,
  computeSliderRange,
  computeSliderSnapStops,
  CSS_PX_PER_MM,
  nearestSnapStopIndex,
  pxPerKmForMode,
  pxPerKmToSliderValue,
  samePxPerKm,
  sliderValueAfterRangeChange,
  sliderValueForPinchFactor,
  sliderValueForPinchFactorMoonLadder,
  sliderValueToPxPerKm,
  sliderValueToPxPerKmMoonLadder,
  snapStopSliderValueForPinchFactor,
  stepSnapStopSliderValue,
  type SliderRange,
} from "./scale-presets"

describe("scale snap stops for gesture zoom", () => {
  const stops = computeMoonPowerOfTwoSnapStops()

  it("nearestSnapStopIndex picks closest tick", () => {
    const mid = (stops[3]!.sliderValue + stops[4]!.sliderValue) / 2
    expect(nearestSnapStopIndex(mid, stops)).toBe(3)
  })

  it("stepSnapStopSliderValue moves one stop", () => {
    const start = stops[5]!.sliderValue
    expect(stepSnapStopSliderValue(start, stops, 1)).toBe(stops[6]!.sliderValue)
    expect(stepSnapStopSliderValue(start, stops, -1)).toBe(
      stops[4]!.sliderValue
    )
  })

  it("stepSnapStopSliderValue clamps at ends", () => {
    expect(stepSnapStopSliderValue(stops[0]!.sliderValue, stops, -1)).toBe(
      stops[0]!.sliderValue
    )
    const last = stops.length - 1
    expect(stepSnapStopSliderValue(stops[last]!.sliderValue, stops, 1)).toBe(
      stops[last]!.sliderValue
    )
  })

  it("snapStopSliderValueForPinchFactor stays on stops", () => {
    const start = stops[4]!.sliderValue
    const pxFn = sliderValueToPxPerKmMoonLadder
    const zoomedIn = snapStopSliderValueForPinchFactor(start, 2, stops, pxFn)
    const zoomedOut = snapStopSliderValueForPinchFactor(start, 0.5, stops, pxFn)
    const allValues = new Set(stops.map((s) => s.sliderValue))
    expect(allValues.has(zoomedIn)).toBe(true)
    expect(allValues.has(zoomedOut)).toBe(true)
    expect(zoomedIn).toBeGreaterThan(start)
    expect(zoomedOut).toBeLessThan(start)
  })

  it("snapStopSliderValueForPinchFactor returns start at factor 1", () => {
    const start = stops[3]!.sliderValue
    expect(
      snapStopSliderValueForPinchFactor(
        start,
        1,
        stops,
        sliderValueToPxPerKmMoonLadder
      )
    ).toBe(start)
  })
})

function fitRange(fitMarsPxPerKm: number): SliderRange {
  return computeSliderRange(CSS_PX_PER_MM, [
    { key: "fit_anchor", label: "Fit anchor", pxPerKm: 1e-12 },
    { key: "fit_mars", label: "Fit Mars", pxPerKm: fitMarsPxPerKm },
  ])
}

function sliderAwayFromStops(range: SliderRange): number {
  const stops = computeSliderSnapStops(range, true, true)
    .slice()
    .sort((a, b) => a.sliderValue - b.sliderValue)
  const edges = [0, ...stops.map((stop) => stop.sliderValue), 1]
  let best = 0.5
  let bestClearance = -1
  for (let i = 0; i < edges.length - 1; i++) {
    const mid = (edges[i]! + edges[i + 1]!) / 2
    let clearance = Infinity
    for (const stop of stops) {
      clearance = Math.min(clearance, Math.abs(stop.sliderValue - mid))
    }
    if (clearance > bestClearance) {
      bestClearance = clearance
      best = mid
    }
  }
  return best
}

describe("sliderValueForPinchFactor", () => {
  const range = computeSliderRange(CSS_PX_PER_MM)

  it("scales px per km by the gesture factor", () => {
    const startPx = sliderValueToPxPerKm(0.4, range)
    const next = sliderValueForPinchFactor(startPx, 2, range)
    expect(sliderValueToPxPerKm(next, range)).toBeCloseTo(startPx * 2, 6)
    expect(sliderValueForPinchFactor(startPx, 1, range)).toBeCloseTo(
      pxPerKmToSliderValue(startPx, range),
      8
    )
  })

  it("clamps to the log range", () => {
    const hi = sliderValueForPinchFactor(range.maxPxPerKm, 50, range)
    const lo = sliderValueForPinchFactor(range.minPxPerKm, 0.01, range)
    expect(sliderValueToPxPerKm(hi, range)).toBeCloseTo(range.maxPxPerKm, 8)
    expect(sliderValueToPxPerKm(lo, range)).toBeCloseTo(range.minPxPerKm, 8)
  })

  it("keeps a bad factor at the start scale", () => {
    const startPx = sliderValueToPxPerKm(0.3, range)
    expect(
      sliderValueToPxPerKm(sliderValueForPinchFactor(startPx, 0, range), range)
    ).toBeCloseTo(startPx, 6)
  })
})

describe("sliderValueForPinchFactorMoonLadder", () => {
  it("doubles px per km without snapping to a ladder tick", () => {
    const startPx = sliderValueToPxPerKmMoonLadder(0.37)
    const next = sliderValueForPinchFactorMoonLadder(startPx, 2)
    expect(sliderValueToPxPerKmMoonLadder(next)).toBeCloseTo(startPx * 2, 6)
  })

  it("clamps to the ladder ends", () => {
    const minPx = sliderValueToPxPerKmMoonLadder(0)
    const maxPx = sliderValueToPxPerKmMoonLadder(1)
    expect(sliderValueForPinchFactorMoonLadder(minPx, 0.01)).toBeCloseTo(0, 8)
    expect(sliderValueForPinchFactorMoonLadder(maxPx, 40)).toBeCloseTo(1, 8)
  })
})

describe("sliderValueAfterRangeChange", () => {
  const narrow = fitRange(1e-9)
  const wide = fitRange(2e-9)
  const fitMarsNarrow = narrow.extraSnapStops.find(
    (stop) => stop.key === "fit_mars"
  )!.sliderValue

  it("keeps a fit tick and applies it to the new window", () => {
    const next = sliderValueAfterRangeChange({
      sliderValue: fitMarsNarrow,
      prevRange: narrow,
      nextRange: wide,
      pxPerMmChanged: false,
      isCalibrated: true,
    })
    const fitMarsWide = wide.extraSnapStops.find(
      (stop) => stop.key === "fit_mars"
    )!.sliderValue
    expect(next).toBe(fitMarsWide)
    expect(sliderValueToPxPerKm(next, wide)).toBeCloseTo(2e-9, 12)
  })

  it("keeps a named preset's px/km when only the window changes", () => {
    const basketball = narrow.presetSliderValueByMode.basketball_sun
    const next = sliderValueAfterRangeChange({
      sliderValue: basketball,
      prevRange: narrow,
      nextRange: wide,
      pxPerMmChanged: false,
      isCalibrated: true,
    })
    expect(next).toBe(wide.presetSliderValueByMode.basketball_sun)
    expect(sliderValueToPxPerKm(next, wide)).toBeCloseTo(
      pxPerKmForMode("basketball_sun", CSS_PX_PER_MM),
      8
    )
  })

  it("keeps a custom px/km when the slider is between ticks", () => {
    const sliderValue = sliderAwayFromStops(narrow)
    const previousPx = sliderValueToPxPerKm(sliderValue, narrow)
    const next = sliderValueAfterRangeChange({
      sliderValue,
      prevRange: narrow,
      nextRange: wide,
      pxPerMmChanged: false,
      isCalibrated: true,
    })
    expect(sliderValueToPxPerKm(next, wide)).toBeCloseTo(previousPx, 8)
  })

  it("keeps px/km when calibration changes, even on a fit tick", () => {
    const next = sliderValueAfterRangeChange({
      sliderValue: fitMarsNarrow,
      prevRange: narrow,
      nextRange: wide,
      pxPerMmChanged: true,
      isCalibrated: true,
    })
    expect(sliderValueToPxPerKm(next, wide)).toBeCloseTo(1e-9, 12)
  })

  it("keeps an uncalibrated fit tick when the window changes", () => {
    const next = sliderValueAfterRangeChange({
      sliderValue: fitMarsNarrow,
      prevRange: narrow,
      nextRange: wide,
      pxPerMmChanged: false,
      isCalibrated: false,
      alwaysUseLogRange: true,
    })
    expect(next).toBe(
      wide.extraSnapStops.find((stop) => stop.key === "fit_mars")!.sliderValue
    )
  })
})

describe("samePxPerKm", () => {
  it("treats URL-rounded zoom as the same scale", () => {
    const px = 1.23456789123e-7
    expect(samePxPerKm(px, Number(px.toPrecision(9)))).toBe(true)
    expect(samePxPerKm(px, px * 1.01)).toBe(false)
  })
})
