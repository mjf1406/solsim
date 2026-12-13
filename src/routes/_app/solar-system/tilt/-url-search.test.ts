import { describe, expect, it } from "vite-plus/test"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import { parseTiltOverrides } from "@/lib/solar-system/tilt/tilt-model"

import {
  parseTiltRouteSearch,
  serializeTiltPageSearch,
  tiltSortFromSearch,
} from "./-url-search"

describe("parseTiltRouteSearch", () => {
  it("starts from the Sun with Earth and real tilts", () => {
    const search = parseTiltRouteSearch({})
    expect(search).toEqual({})
    expect(tiltSortFromSearch(search)).toBe("sun")
  })

  it("keeps an explicit angle sort", () => {
    const search = parseTiltRouteSearch({ sort: "tilt" })
    expect(search).toEqual({ sort: "tilt" })
    expect(tiltSortFromSearch(search)).toBe("tilt")
  })

  it("drops the from-the-Sun sort, Earth, and empty overrides", () => {
    expect(
      serializeTiltPageSearch({
        selectedBodyId: EARTH_CATALOG_ID,
        sort: "sun",
        overrides: {},
      })
    ).toEqual({})
  })

  it("round-trips a custom tilt link", () => {
    const parsed = parseTiltRouteSearch({
      body: 499,
      sort: "tilt",
      tilts: "499:90,399:0,199:200",
    })
    expect(parsed).toEqual({
      body: "499",
      sort: "tilt",
      tilts: "399:0,499:90",
    })
    expect(
      serializeTiltPageSearch({
        selectedBodyId: "499",
        sort: "tilt",
        overrides: parseTiltOverrides(parsed.tilts ?? ""),
      })
    ).toEqual(parsed)
  })

  it("keeps a seasons link long enough to redirect", () => {
    expect(
      parseTiltRouteSearch({
        view: "seasons",
        day: "4",
        body: "499",
        sort: "tilt",
        tilts: "499:90",
      })
    ).toEqual({
      view: "seasons",
      day: 4,
      body: "499",
      tilts: "499:90",
    })
  })
})
