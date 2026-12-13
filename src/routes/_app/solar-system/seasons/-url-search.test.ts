import { describe, expect, it } from "vite-plus/test"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import { parseTiltOverrides } from "@/lib/solar-system/tilt/tilt-model"

import {
  parseSeasonsRouteSearch,
  seasonsDayFromSearch,
  serializeSeasonsPageSearch,
} from "./-url-search"

describe("parseSeasonsRouteSearch", () => {
  it("starts on the June solstice with Earth and real tilts", () => {
    const search = parseSeasonsRouteSearch({})
    expect(search).toEqual({})
    expect(seasonsDayFromSearch(search)).toBe(170)
  })

  it("round-trips a custom day and tilt", () => {
    const parsed = parseSeasonsRouteSearch({
      day: 4,
      body: 499,
      tilts: "499:90,399:0,199:200",
    })
    expect(parsed).toEqual({
      day: 4,
      body: "499",
      tilts: "399:0,499:90",
    })
    expect(
      serializeSeasonsPageSearch({
        day: 4,
        selectedBodyId: "499",
        overrides: parseTiltOverrides(parsed.tilts ?? ""),
      })
    ).toEqual(parsed)
  })

  it("drops Earth, the June day, and empty overrides from the URL", () => {
    expect(
      serializeSeasonsPageSearch({
        day: 170,
        selectedBodyId: EARTH_CATALOG_ID,
        overrides: {},
      })
    ).toEqual({})
  })
})
