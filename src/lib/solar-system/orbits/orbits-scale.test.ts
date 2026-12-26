import { describe, expect, it } from "vite-plus/test"

import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"

import {
  DEFAULT_ORBITS_SCALE_PRESET_KEY,
  MARS_APHELION_AU,
  NEPTUNE_APHELION_AU,
  ORBITS_SCALE_PRESETS,
  defaultOrbitsDistancePxPerKm,
  orbitsScaleExtraStops,
  pxPerKmForFitPolarRadius,
} from "./orbits-scale"

describe("orbits scale presets", () => {
  it("lists the five region fits", () => {
    expect(ORBITS_SCALE_PRESETS.map((preset) => preset.label)).toEqual([
      "Fit inner solar system",
      "Fit asteroid belt",
      "Fit outer solar system",
      "Fit Kuiper belt",
      "Fit Oort cloud",
    ])
    expect(ORBITS_SCALE_PRESETS[0]?.outerAu).toBe(MARS_APHELION_AU)
    expect(ORBITS_SCALE_PRESETS[1]?.outerAu).toBe(3.27)
    expect(ORBITS_SCALE_PRESETS[2]?.outerAu).toBe(NEPTUNE_APHELION_AU)
    expect(ORBITS_SCALE_PRESETS[3]?.outerAu).toBe(50)
    expect(ORBITS_SCALE_PRESETS[4]?.outerAu).toBe(2000)
  })

  it("fits the full polar diameter", () => {
    const viewportPx = 800
    const radiusKm = 10 * KM_PER_AU
    const polar = pxPerKmForFitPolarRadius(radiusKm, viewportPx)
    expect(polar * radiusKm * 2).toBeLessThanOrEqual(viewportPx)
    expect(polar * radiusKm * 2).toBeGreaterThan(viewportPx * 0.7)
  })

  it("defaults to the outer solar system", () => {
    expect(DEFAULT_ORBITS_SCALE_PRESET_KEY).toBe("fit_outer")
    const stops = orbitsScaleExtraStops(900)
    const outer = stops.find((stop) => stop.key === "fit_outer")
    expect(defaultOrbitsDistancePxPerKm(900)).toBe(outer?.pxPerKm)
  })
})
