import { describe, expect, it } from "vite-plus/test"

import {
  parseSeasonsRouteSearch,
  seasonsDayFromSearch,
  seasonsOrbitFromSearch,
  serializeSeasonsPageSearch,
} from "./-url-search"

describe("parseSeasonsRouteSearch", () => {
  it("starts on the four-season view at the March equinox", () => {
    const search = parseSeasonsRouteSearch({})
    expect(search).toEqual({})
    expect(seasonsOrbitFromSearch(search)).toBe(false)
    expect(seasonsDayFromSearch(search)).toBe(79)
  })

  it("round-trips orbit mode and a custom day", () => {
    const parsed = parseSeasonsRouteSearch({
      orbit: true,
      day: 170,
    })
    expect(parsed).toEqual({ orbit: true, day: 170 })
    expect(
      serializeSeasonsPageSearch({
        orbit: true,
        day: 170,
      })
    ).toEqual(parsed)
  })

  it("drops the four-season default and the March day", () => {
    expect(
      serializeSeasonsPageSearch({
        orbit: false,
        day: 79,
      })
    ).toEqual({})
    expect(parseSeasonsRouteSearch({ orbit: true, day: 79 })).toEqual({
      orbit: true,
    })
  })

  it("ignores old 3D and lesson fields", () => {
    expect(
      parseSeasonsRouteSearch({
        tilt: 45,
        view: "earth",
        step: 4,
        mode: "wizard",
      })
    ).toEqual({})
  })
})
