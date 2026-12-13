import { describe, expect, it } from "vite-plus/test"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"

import {
  cycleDayLengthVisibility,
  dayLengthPresetLabel,
  parseDayLengthRouteSearch,
  serializeDayLengthPageSearch,
  visibilityFromSearch,
} from "./-url-search"

describe("parseDayLengthRouteSearch", () => {
  it("defaults to planets on and Earth selected", () => {
    const parsed = parseDayLengthRouteSearch({})
    expect(parsed).toEqual({})
    expect(visibilityFromSearch(parsed)).toEqual({
      planets: true,
      dwarfs: false,
      moons: false,
    })
    expect(
      serializeDayLengthPageSearch({
        selectedBodyId: EARTH_CATALOG_ID,
        visibility: visibilityFromSearch(parsed),
      })
    ).toEqual({})
  })

  it("round-trips a moon selection with kinds", () => {
    const state = {
      selectedBodyId: "301",
      visibility: { planets: false, dwarfs: true, moons: true },
    }
    const serialized = serializeDayLengthPageSearch(state)
    expect(serialized).toEqual({
      body: "301",
      planets: "off",
      dwarfs: "on",
      moons: "on",
    })
    expect(parseDayLengthRouteSearch(serialized)).toEqual(serialized)
    expect(visibilityFromSearch(parseDayLengthRouteSearch(serialized))).toEqual(
      state.visibility
    )
  })

  it("drops junk and the Earth id", () => {
    expect(
      parseDayLengthRouteSearch({
        body: EARTH_CATALOG_ID,
        planets: "yes",
        dwarfs: "off",
        moons: "on",
        extra: "nope",
      })
    ).toEqual({ moons: "on" })
  })

  it("cycles kind presets from the planets default", () => {
    const planets = { planets: true, dwarfs: false, moons: false }
    expect(dayLengthPresetLabel(planets)).toBe("Planets")
    const dwarfs = cycleDayLengthVisibility(planets)
    expect(dwarfs).toEqual({ planets: false, dwarfs: true, moons: false })
    expect(dayLengthPresetLabel(dwarfs)).toBe("Dwarfs")
    const custom = { planets: true, dwarfs: true, moons: false }
    expect(dayLengthPresetLabel(custom)).toBe("Custom")
    expect(cycleDayLengthVisibility(custom)).toEqual(planets)
  })
})
