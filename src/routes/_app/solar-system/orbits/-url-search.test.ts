import { describe, expect, it } from "vite-plus/test"

import { applyBodyTypePreset } from "@/lib/solar-system/body-type-display"

import {
  defaultOrbitsBodyDisplayFilter,
  orbitsSearchToBodyDisplayFilter,
  parseOrbitsRouteSearch,
  serializeOrbitsPageSearch,
} from "./-url-search"

describe("orbits URL search", () => {
  it("defaults to Keplerian paths and the planets-dwarfs-asteroids filter", () => {
    const parsed = parseOrbitsRouteSearch({})
    expect(parsed.orbit_model).toBeUndefined()
    expect(orbitsSearchToBodyDisplayFilter(parsed)).toEqual(
      defaultOrbitsBodyDisplayFilter()
    )
  })

  it("round-trips circular mode and a planets preset", () => {
    const partial = serializeOrbitsPageSearch({
      selectedBodyId: "planet:299",
      bodyDisplayFilter: applyBodyTypePreset("planets"),
      debouncedPxPerKmSize: 0.001,
      debouncedPxPerKmDistance: 0.0002,
      orbitModel: "circle",
    })
    const parsed = parseOrbitsRouteSearch(partial)
    expect(parsed.body).toBe("planet:299")
    expect(parsed.preset).toBe("planets")
    expect(parsed.orbit_model).toBe("circle")
  })

  it("omits the default Keplerian model from the URL", () => {
    const partial = serializeOrbitsPageSearch({
      selectedBodyId: null,
      bodyDisplayFilter: defaultOrbitsBodyDisplayFilter(),
      debouncedPxPerKmSize: 0.001,
      debouncedPxPerKmDistance: 0.0002,
      orbitModel: "kepler",
    })
    expect(partial.orbit_model).toBeUndefined()
    expect(partial.preset).toBeUndefined()
    expect(partial.k).toBeUndefined()
  })
})
