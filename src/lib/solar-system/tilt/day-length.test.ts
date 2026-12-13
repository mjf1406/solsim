import { describe, expect, it } from "vite-plus/test"

import {
  SAMPLE_LATITUDE_DEG,
  dailySolarEnergyFactor,
  dayLengthScene,
  daylightHoursFor,
} from "./day-length"

describe("daylightHoursFor", () => {
  it("gives 12 hours everywhere when declination is 0", () => {
    expect(daylightHoursFor(0, 0)).toBeCloseTo(12, 5)
    expect(daylightHoursFor(45, 0)).toBeCloseTo(12, 5)
    expect(daylightHoursFor(-45, 0)).toBeCloseTo(12, 5)
  })

  it("gives longer days in summer and shorter days in winter at 45°", () => {
    const summer = daylightHoursFor(SAMPLE_LATITUDE_DEG, 23.4)
    const winter = daylightHoursFor(SAMPLE_LATITUDE_DEG, -23.4)
    expect(summer).toBeGreaterThan(15)
    expect(summer).toBeLessThan(16)
    expect(winter).toBeGreaterThan(8)
    expect(winter).toBeLessThan(9)
    expect(summer + winter).toBeCloseTo(24, 5)
  })
})

describe("dayLengthScene", () => {
  it("pairs June northern summer with longer days and much more heat absorbed", () => {
    const june = dayLengthScene("june")
    expect(june.north.seasonLabel).toBe("Summer")
    expect(june.north.sunlightLabel).toBe("Direct")
    expect(june.south.seasonLabel).toBe("Winter")
    expect(june.south.sunlightLabel).toBe("Indirect")
    expect(june.north.daylightHours).toBeGreaterThan(june.south.daylightHours)
    expect(june.north.heatAbsorbed).toBe(100)
    expect(june.south.heatAbsorbed).toBeLessThan(35)
    expect(june.north.litChordFraction).toBeGreaterThan(0.5)
    expect(june.south.litChordFraction).toBeLessThan(0.5)
  })

  it("flips north and south in December", () => {
    const december = dayLengthScene("december")
    expect(december.south.seasonLabel).toBe("Summer")
    expect(december.north.seasonLabel).toBe("Winter")
    expect(december.south.daylightHours).toBeGreaterThan(
      december.north.daylightHours
    )
    expect(december.south.heatAbsorbed).toBe(100)
    expect(december.north.heatAbsorbed).toBeLessThan(35)
  })

  it("gives equal 12-hour days and equal heat absorbed at 0° tilt", () => {
    const flat = dayLengthScene("flat")
    expect(flat.tiltDeg).toBe(0)
    expect(flat.north.daylightHours).toBeCloseTo(12, 5)
    expect(flat.south.daylightHours).toBeCloseTo(12, 5)
    expect(flat.north.heatAbsorbed).toBe(flat.south.heatAbsorbed)
    expect(flat.north.seasonLabel).toBe("No seasons")
    expect(dailySolarEnergyFactor(45, 0)).toBeCloseTo(
      dailySolarEnergyFactor(-45, 0),
      5
    )
  })
})
