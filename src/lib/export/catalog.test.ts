import { describe, expect, it } from "vite-plus/test"

import { EXPORT_CATALOG, catalogMatchesQuery } from "./catalog"

describe("EXPORT_CATALOG", () => {
  it("gives every item a unique id", () => {
    const ids = EXPORT_CATALOG.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("lists the core lesson stills and animations", () => {
    const ids = new Set(EXPORT_CATALOG.map((item) => item.id))
    for (const id of [
      "size-default",
      "distance-default",
      "orbits-default",
      "tilt-default",
      "seasons-earth",
      "seasons-zero-tilt",
      "seasons-june-january-pair",
      "seasons-equinox-pair",
      "seasons-sunlight-compare",
      "moon-overview",
      "moon-phase-full",
      "moon-shape-teach",
      "day-length-default",
      "system-earth",
      "art-diameter",
      "art-volume",
      "art-circumference",
      "art-semi-major-axis",
      "art-perihelion",
      "art-aphelion",
      "art-periapsis",
      "art-apoapsis",
      "art-symbol-earth",
      "moon-month",
      "seasons-year",
      "orbits-motion",
      "day-length-spin",
      "distance-travel",
      "system-jupiter-motion",
    ]) {
      expect(ids.has(id)).toBe(true)
    }
  })

  it("replaces the four season dates and drops the equinox globe", () => {
    const ids = new Set(EXPORT_CATALOG.map((item) => item.id))
    expect(ids.has("seasons-earth")).toBe(true)
    expect(ids.has("seasons-march")).toBe(false)
    expect(ids.has("seasons-june")).toBe(false)
    expect(ids.has("seasons-september")).toBe(false)
    expect(ids.has("seasons-december")).toBe(false)
    expect(ids.has("seasons-equinox-globe")).toBe(false)
    expect(ids.has("seasons-june-closeup")).toBe(true)
    expect(ids.has("seasons-december-closeup")).toBe(true)
    expect(ids.has("seasons-equinox-pair")).toBe(true)
  })

  it("keeps planet symbols on the BY-SA license", () => {
    const symbol = EXPORT_CATALOG.find((item) => item.id === "art-symbol-earth")
    expect(symbol?.license).toBe("by-sa-4.0")
    expect(
      EXPORT_CATALOG.find((item) => item.id === "size-default")?.license
    ).toBe("by-nc-4.0")
  })

  it("matches search text against titles and keywords", () => {
    const fullMoon = EXPORT_CATALOG.find(
      (item) => item.id === "moon-phase-full"
    )
    expect(fullMoon).toBeDefined()
    expect(catalogMatchesQuery(fullMoon!, "full")).toBe(true)
    expect(catalogMatchesQuery(fullMoon!, "jupiter")).toBe(false)
  })
})
