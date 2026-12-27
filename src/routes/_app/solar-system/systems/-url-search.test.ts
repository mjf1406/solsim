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
      barycenterDefault: false,
      orbitModel: "circle",
      compareSlugs: ["mars", "jupiter"],
      compareMode: "concentric",
      rotationEnabled: false,
      revolutionEnabled: true,
    })

    const parsed = parseSystemsRouteSearch(partial)
    expect(parsed.body).toBe("earth:craft:iss")
    expect(parsed.linked).toBe(false)
    expect(parsed.barycenter).toBe(true)
    expect(parsed.orbit_model).toBe("circle")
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
      orbit_model: "kepler",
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
      barycenterDefault: false,
      orbitModel: "kepler",
      compareSlugs: [],
      compareMode: "sideBySide",
      rotationEnabled: true,
      revolutionEnabled: true,
    })
    expect(defaults.preset).toBeUndefined()
    expect(defaults.linked).toBeUndefined()
    expect(defaults.barycenter).toBeUndefined()
    expect(defaults.orbit_model).toBeUndefined()
    expect(defaults.compare).toBeUndefined()
    expect(defaults.spin).toBeUndefined()
    expect(defaults.topic).toBeUndefined()
  })

  it("omits barycenter when it matches a system that defaults it on", () => {
    const defaults = serializeSystemsPageSearch({
      selectedBodyId: null,
      filter: applySatellitePreset("major"),
      debouncedPxPerKmSize: 0.01,
      debouncedPxPerKmDistance: 0.01,
      linked: true,
      barycenter: true,
      barycenterDefault: true,
      orbitModel: "kepler",
      compareSlugs: [],
      compareMode: "sideBySide",
      rotationEnabled: true,
      revolutionEnabled: true,
    })
    expect(defaults.barycenter).toBeUndefined()
    expect(parseSystemsRouteSearch({}).barycenter).toBeUndefined()
  })

  it("keeps an explicit barycenter off so a default-on system can hide it", () => {
    const partial = serializeSystemsPageSearch({
      selectedBodyId: null,
      filter: applySatellitePreset("major"),
      debouncedPxPerKmSize: 0.01,
      debouncedPxPerKmDistance: 0.01,
      linked: true,
      barycenter: false,
      barycenterDefault: true,
      orbitModel: "kepler",
      compareSlugs: [],
      compareMode: "sideBySide",
      rotationEnabled: true,
      revolutionEnabled: true,
    })
    expect(partial.barycenter).toBe(false)
    expect(parseSystemsRouteSearch(partial).barycenter).toBe(false)
    expect(parseSystemsRouteSearch({ barycenter: false }).barycenter).toBe(
      false
    )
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
      barycenterDefault: false,
      orbitModel: "kepler",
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
