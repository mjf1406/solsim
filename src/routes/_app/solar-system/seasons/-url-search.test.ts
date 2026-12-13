import { describe, expect, it } from "vite-plus/test"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import { parseTiltOverrides } from "@/lib/solar-system/tilt/tilt-model"

import {
  parseSeasonsRouteSearch,
  seasonsDayFromSearch,
  seasonsModeFromSearch,
  seasonsStepFromSearch,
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
      mode: "sandbox",
    })
    expect(
      serializeSeasonsPageSearch({
        day: 4,
        selectedBodyId: "499",
        overrides: parseTiltOverrides(parsed.tilts ?? ""),
        mode: "sandbox",
      })
    ).toEqual(parsed)
  })

  it("keeps a day-only link on step 1 of the guided lesson", () => {
    const search = parseSeasonsRouteSearch({ day: 4 })
    expect(search).toEqual({ day: 4 })
    expect(seasonsModeFromSearch(search)).toBe("wizard")
    expect(seasonsStepFromSearch(search)).toBe(1)
  })

  it("opens the sandbox for a world or tilt link that is not a lesson step", () => {
    expect(parseSeasonsRouteSearch({ body: "499" }).mode).toBe("sandbox")
    expect(parseSeasonsRouteSearch({ tilts: "399:0" }).mode).toBe("sandbox")
    expect(parseSeasonsRouteSearch({ mode: "wizard", body: "499" }).mode).toBe(
      undefined
    )
    expect(parseSeasonsRouteSearch({ body: "499", step: 3 })).toEqual({
      body: "499",
      step: 3,
    })
  })

  it("round-trips a lesson step and drops that step in the sandbox", () => {
    expect(
      serializeSeasonsPageSearch({
        day: 170,
        selectedBodyId: EARTH_CATALOG_ID,
        overrides: {},
        mode: "wizard",
        step: 4,
      })
    ).toEqual({ step: 4 })
    expect(parseSeasonsRouteSearch({ step: "4" })).toEqual({ step: 4 })
    expect(
      serializeSeasonsPageSearch({
        day: 170,
        selectedBodyId: EARTH_CATALOG_ID,
        overrides: {},
        mode: "sandbox",
        step: 4,
      })
    ).toEqual({ mode: "sandbox" })
    expect(parseSeasonsRouteSearch({ mode: "sandbox", step: 4 })).toEqual({
      mode: "sandbox",
    })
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
