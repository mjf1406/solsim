import { describe, expect, it } from "vite-plus/test"

import { applySatellitePreset } from "@/lib/solar-system/systems/satellite-filter"

import {
  parseSystemsRouteSearch,
  serializeSystemsPageSearch,
  systemsSearchToFilter,
} from "./-url-search"

describe("systems URL search", () => {
  it("round-trips a custom filter, scales, barycenter, and comparisons", () => {
    const filter = applySatellitePreset("major")
    filter.kindVisibility.artificial = "visible"
    filter.kindVisibility.orbitalBand = "hidden"

    const partial = serializeSystemsPageSearch({
      selectedBodyId: "earth:craft:iss",
      filter,
      debouncedPxPerKmSize: 0.00123456789,
      debouncedPxPerKmDistance: 0.00042,
      linked: false,
      barycenter: true,
      orbitModel: "kepler",
      compareSlugs: ["mars", "jupiter"],
      compareMode: "concentric",
      rotationEnabled: false,
      revolutionEnabled: true,
    })

    const parsed = parseSystemsRouteSearch(partial)
    expect(parsed.body).toBe("earth:craft:iss")
    expect(parsed.linked).toBe(false)
    expect(parsed.barycenter).toBe(true)
    expect(parsed.orbit_model).toBe("kepler")
    expect(parsed.compare).toBe("mars,jupiter")
    expect(parsed.compare_mode).toBe("concentric")
    expect(parsed.spin).toBe(false)
    expect(parsed.revolve).toBeUndefined()
    expect(parsed.preset).toBeUndefined()
    expect(parsed.topic).toBeUndefined()
    expect(systemsSearchToFilter(parsed)).toEqual(filter)
    expect(parsed.zoom_size).toBeCloseTo(0.00123456789, 8)
    expect(parsed.zoom_dist).toBeCloseTo(0.00042, 8)
  })

  it("drops unknown comparison slugs and omits default controls", () => {
    const parsed = parseSystemsRouteSearch({
      compare: "mars,not-a-planet,pluto,mars",
      linked: true,
      barycenter: false,
      orbit_model: "circle",
      preset: "major",
      k: "hhhhh",
    })
    expect(parsed.compare).toBe("mars,pluto")
    expect(parsed.linked).toBeUndefined()
    expect(parsed.barycenter).toBeUndefined()
    expect(parsed.orbit_model).toBeUndefined()
    expect(parsed.k).toBeUndefined()
    expect(parsed.preset).toBe("major")

    const defaults = serializeSystemsPageSearch({
      selectedBodyId: null,
      filter: applySatellitePreset("major"),
      debouncedPxPerKmSize: 0.01,
      debouncedPxPerKmDistance: 0.01,
      linked: true,
      barycenter: false,
      orbitModel: "circle",
      compareSlugs: [],
      compareMode: "sideBySide",
      rotationEnabled: true,
      revolutionEnabled: true,
    })
    expect(defaults.preset).toBeUndefined()
    expect(defaults.linked).toBeUndefined()
    expect(defaults.barycenter).toBeUndefined()
    expect(defaults.compare).toBeUndefined()
    expect(defaults.spin).toBeUndefined()
    expect(defaults.topic).toBeUndefined()
  })

  it("keeps a known topic and drops an unknown one", () => {
    const parsed = parseSystemsRouteSearch({ topic: "barycenters" })
    expect(parsed.topic).toBe("barycenters")
    expect(
      parseSystemsRouteSearch({ topic: "not-a-topic" }).topic
    ).toBeUndefined()

    const partial = serializeSystemsPageSearch({
      selectedBodyId: null,
      filter: applySatellitePreset("major"),
      debouncedPxPerKmSize: 0.01,
      debouncedPxPerKmDistance: 0.01,
      linked: true,
      barycenter: false,
      orbitModel: "circle",
      compareSlugs: [],
      compareMode: "sideBySide",
      rotationEnabled: true,
      revolutionEnabled: true,
      topicId: "tidal-locking",
    })
    expect(partial.topic).toBe("tidal-locking")
    expect(parseSystemsRouteSearch(partial).topic).toBe("tidal-locking")
  })
})
