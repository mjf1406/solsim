import { describe, expect, it } from "vite-plus/test"

import {
  formatSigFigsGrouped,
  formatStoredKm,
  massKgFromPhysical,
  pxPerKmToFitBody,
  sizeMeasurementRows,
  sphereCircumferenceKm,
  sphereSizeFromPhysical,
  sphereVolumeKm3,
} from "./body-size-math"

describe("sphereSizeFromPhysical", () => {
  it("uses mean radius when both radius and diameter are set", () => {
    expect(
      sphereSizeFromPhysical({
        mean_radius_km: 1737.4,
        diameter_km: 3474.8,
      })
    ).toEqual({ radiusKm: 1737.4, diameterKm: 3474.8 })
  })

  it("derives radius from diameter when mean radius is missing", () => {
    expect(
      sphereSizeFromPhysical({
        diameter_km: 1230,
        mean_radius_km: null,
      })
    ).toEqual({ radiusKm: 615, diameterKm: 1230 })
  })

  it("derives diameter from mean radius when diameter is missing", () => {
    expect(
      sphereSizeFromPhysical({
        mean_radius_km: 798,
        diameter_km: null,
      })
    ).toEqual({ radiusKm: 798, diameterKm: 1596 })
  })

  it("returns null when neither size is set", () => {
    expect(
      sphereSizeFromPhysical({ diameter_km: null, mean_radius_km: null })
    ).toBeNull()
    expect(sphereSizeFromPhysical(null)).toBeNull()
  })
})

describe("sphere volume and circumference", () => {
  it("uses a sphere from the radius", () => {
    const radiusKm = 2
    expect(sphereVolumeKm3(radiusKm)).toBeCloseTo((4 / 3) * Math.PI * 8, 8)
    expect(sphereCircumferenceKm(10)).toBeCloseTo(Math.PI * 10, 8)
  })
})

describe("measurement formatting", () => {
  it("keeps stored kilometer decimals and adds separators", () => {
    expect(formatStoredKm(3474.8)).toBe("3,474.8")
    expect(formatStoredKm(1_391_400)).toBe("1,391,400")
    expect(formatStoredKm(0.034)).toBe("0.034")
  })

  it("writes large values in full, without e notation", () => {
    const sunMass = formatSigFigsGrouped(1.9884098713160048e30)
    expect(sunMass.startsWith("1,988")).toBe(true)
    expect(sunMass.includes("e")).toBe(false)
    expect(sunMass.includes("E")).toBe(false)
  })

  it("omits mass when it is missing and includes it when it is set", () => {
    const without = sizeMeasurementRows({
      diameterKm: 2376.6,
      radiusKm: 1188.3,
      massKg: null,
    })
    expect(without.map((row) => row.label)).toEqual([
      "Diameter",
      "Radius",
      "Circumference",
      "Volume",
    ])

    const withMass = sizeMeasurementRows({
      diameterKm: 12756,
      radiusKm: 6378,
      massKg: 5.972168398723462e24,
    })
    expect(withMass.map((row) => row.label)).toContain("Mass")
    const mass = withMass.find((row) => row.label === "Mass")
    expect(mass?.value).toBe("5.97 × 10²⁴ kg")
    expect(mass?.spoken).toBe("5.97 times 10 to the 24 kilograms")
    expect(mass?.power).toEqual({ mantissa: "5.97", exponent: 24 })
    expect(mass?.value.includes("e")).toBe(false)
  })

  it("keeps the Sun diameter exact and writes mass in scientific notation", () => {
    const rows = sizeMeasurementRows({
      diameterKm: 1_391_400,
      radiusKm: 695_700,
      massKg: 1.9884098713160048e30,
    })
    expect(rows.find((row) => row.label === "Diameter")?.value).toBe(
      "1,391,400 km"
    )
    expect(rows.find((row) => row.label === "Radius")?.value).toBe("695,700 km")
    const circumference = rows.find((row) => row.label === "Circumference")
    expect(circumference?.value.endsWith(" km")).toBe(true)
    expect(circumference?.value.includes("×")).toBe(false)
    expect(circumference?.value.length).toBeLessThan(20)

    const volume = rows.find((row) => row.label === "Volume")
    expect(volume?.value).toBe("1.41 × 10¹⁸ km³")
    expect(volume?.spoken).toContain("cubic kilometers")
    expect(volume?.expanded).toBe(`1,410${",000".repeat(5)} km³`)
    expect(volume?.expandedSpoken).toBe(
      "One quintillion four hundred ten quadrillion cubic kilometers"
    )

    const mass = rows.find((row) => row.label === "Mass")
    expect(mass?.value).toBe("1.99 × 10³⁰ kg")
    expect(mass?.spoken).toBe("1.99 times 10 to the 30 kilograms")
    expect(mass?.expanded).toBe(`1,990${",000".repeat(9)} kg`)
    expect(mass?.expandedSpoken).toBe(
      "One nonillion nine hundred ninety octillion kilograms"
    )
    expect(rows.find((row) => row.label === "Diameter")?.expanded).toBeNull()
  })

  it("uses scientific notation for a very small volume", () => {
    const rows = sizeMeasurementRows({
      diameterKm: 0.034,
      radiusKm: 0.017,
      massKg: null,
    })
    const volume = rows.find((row) => row.label === "Volume")
    expect(volume?.value).toBe("2.06 × 10⁻⁵ km³")
    expect(volume?.power).toEqual({ mantissa: "2.06", exponent: -5 })
    expect(volume?.spoken).toContain("minus 5")
    expect(volume?.expanded).toBe("0.0000206 km³")
    expect(volume?.expandedSpoken).toBe(
      "Zero point zero zero zero zero two zero six cubic kilometers"
    )
  })
})

describe("pxPerKmToFitBody", () => {
  it("sizes the body to a fraction of the shorter viewport side", () => {
    expect(pxPerKmToFitBody(1000, 200, 0.45)).toBeCloseTo(0.09)
    expect(pxPerKmToFitBody(0, 200)).toBe(0)
  })
})

describe("massKgFromPhysical", () => {
  it("drops missing mass", () => {
    expect(massKgFromPhysical({ mass_kg: null })).toBeNull()
    expect(massKgFromPhysical(undefined)).toBeNull()
    expect(massKgFromPhysical({ mass_kg: 5.97e24 })).toBe(5.97e24)
  })
})
