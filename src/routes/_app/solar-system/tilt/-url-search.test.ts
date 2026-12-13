import { describe, expect, it } from "vite-plus/test"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import { parseTiltOverrides } from "@/lib/solar-system/tilt/tilt-model"

import {
  parseTiltRouteSearch,
  serializeTiltPageSearch,
  tiltDayFromSearch,
} from "./-url-search"

describe("parseTiltRouteSearch", () => {
  it("starts on the seasons view with Earth and real tilts", () => {
    const search = parseTiltRouteSearch({})
    expect(search).toEqual({})
    expect(tiltDayFromSearch(search)).toBe(170)
  })

  it("round-trips a compare link with custom tilts", () => {
    const parsed = parseTiltRouteSearch({
      view: "compare",
      day: "4",
      body: "499",
      sort: "sun",
      tilts: "499:90,399:0,199:200",
    })
    expect(parsed).toEqual({
      view: "compare",
      day: 4,
      body: "499",
      sort: "sun",
      tilts: "399:0,499:90",
    })
    expect(
      serializeTiltPageSearch({
        view: "compare",
        day: 4,
        selectedBodyId: "499",
        sort: "sun",
        overrides: parseTiltOverrides(parsed.tilts ?? ""),
      })
    ).toEqual(parsed)
  })

  it("drops Earth, the June day, and empty overrides from the URL", () => {
    expect(
      serializeTiltPageSearch({
        view: "seasons",
        day: 170,
        selectedBodyId: EARTH_CATALOG_ID,
        sort: "tilt",
        overrides: {},
      })
    ).toEqual({})
  })
})
