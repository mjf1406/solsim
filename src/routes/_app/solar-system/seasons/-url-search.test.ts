import { describe, expect, it } from "vite-plus/test"

import {
  parseSeasonsRouteSearch,
  seasonsDayFromSearch,
  seasonsTiltFromSearch,
  seasonsViewFromSearch,
  serializeSeasonsPageSearch,
} from "./-url-search"

describe("parseSeasonsRouteSearch", () => {
  it("starts on the June solstice with Earth's tilt and the orbit view", () => {
    const search = parseSeasonsRouteSearch({})
    expect(search).toEqual({})
    expect(seasonsDayFromSearch(search)).toBe(170)
    expect(seasonsTiltFromSearch(search)).toBe(23.4)
    expect(seasonsViewFromSearch(search)).toBe("orbit")
  })

  it("round-trips a custom day, tilt, and close-up", () => {
    const parsed = parseSeasonsRouteSearch({
      day: 4,
      tilt: "45",
      view: "earth",
    })
    expect(parsed).toEqual({ day: 4, tilt: 45, view: "earth" })
    expect(
      serializeSeasonsPageSearch({
        day: 4,
        tilt: 45,
        view: "earth",
      })
    ).toEqual(parsed)
  })

  it("drops the June day, Earth's tilt, and the orbit view", () => {
    expect(
      serializeSeasonsPageSearch({
        day: 170,
        tilt: 23.4,
        view: "orbit",
      })
    ).toEqual({})
    expect(
      parseSeasonsRouteSearch({ day: 170, tilt: 23.4, view: "orbit" })
    ).toEqual({})
  })

  it("keeps one decimal of tilt and ignores old lesson fields", () => {
    expect(
      parseSeasonsRouteSearch({ tilt: 23.44, step: 4, mode: "wizard" })
    ).toEqual({})
    expect(parseSeasonsRouteSearch({ tilt: 0, view: "pole" })).toEqual({
      tilt: 0,
      view: "pole",
    })
  })
})
