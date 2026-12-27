import { describe, expect, it } from "vite-plus/test"

import { DAY_LENGTH_VISIBILITY_DEFAULT } from "@/lib/solar-system/day-length/day-length-model"
import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"

import {
  cycleDayLengthVisibility,
  dayLengthPresetLabel,
  dayLengthSortFromSearch,
  parseDayLengthRouteSearch,
  serializeDayLengthPageSearch,
  visibilityFromSearch,
} from "./-url-search"

const planets = DAY_LENGTH_VISIBILITY_DEFAULT

describe("parseDayLengthRouteSearch", () => {
  it("defaults to planets on and Earth selected", () => {
    const parsed = parseDayLengthRouteSearch({})
    expect(parsed).toEqual({})
    expect(visibilityFromSearch(parsed)).toEqual(planets)
    expect(dayLengthSortFromSearch(parsed)).toBe("sun")
    expect(
      serializeDayLengthPageSearch({
        selectedBodyId: EARTH_CATALOG_ID,
        visibility: visibilityFromSearch(parsed),
        sort: "sun",
      })
    ).toEqual({})
  })

  it("round-trips a moon selection with kinds", () => {
    const state = {
      selectedBodyId: "301",
      visibility: {
        ...planets,
        planets: false,
        dwarfs: true,
        earthMoon: true,
        majorMoons: true,
        innerMoons: true,
        outerMoons: true,
        dwarfMoons: true,
      },
      sort: "sun" as const,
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
        sort: "fast",
        extra: "nope",
      })
    ).toEqual({ moons: "on" })
  })

  it("keeps moons=on as every moon group", () => {
    expect(
      visibilityFromSearch(parseDayLengthRouteSearch({ moons: "on" }))
    ).toEqual({
      ...planets,
      earthMoon: true,
      majorMoons: true,
      innerMoons: true,
      outerMoons: true,
      dwarfMoons: true,
    })
  })

  it("round-trips inner moons of the planets", () => {
    const state = {
      selectedBodyId: EARTH_CATALOG_ID,
      visibility: { ...planets, innerMoons: true },
      sort: "sun" as const,
    }
    const serialized = serializeDayLengthPageSearch(state)
    expect(serialized).toEqual({ inner: "on" })
    expect(visibilityFromSearch(parseDayLengthRouteSearch(serialized))).toEqual(
      state.visibility
    )
  })

  it("keeps a rotation sort and drops the sun default", () => {
    const state = {
      selectedBodyId: EARTH_CATALOG_ID,
      visibility: planets,
      sort: "rotation" as const,
    }
    const serialized = serializeDayLengthPageSearch(state)
    expect(serialized).toEqual({ sort: "rotation" })
    expect(parseDayLengthRouteSearch(serialized)).toEqual(serialized)
    expect(dayLengthSortFromSearch(parseDayLengthRouteSearch(serialized))).toBe(
      "rotation"
    )
  })

  it("cycles planet moon presets and skips dwarf moons while planets are alone", () => {
    expect(dayLengthPresetLabel(planets)).toBe("Planets")
    const moon = cycleDayLengthVisibility(planets)
    expect(dayLengthPresetLabel(moon)).toBe("Moon")
    expect(moon.earthMoon).toBe(true)
    expect(moon.dwarfMoons).toBe(false)
    const major = cycleDayLengthVisibility(moon)
    expect(dayLengthPresetLabel(major)).toBe("Major")
    expect(major.majorMoons).toBe(true)
    const inner = cycleDayLengthVisibility(major)
    expect(dayLengthPresetLabel(inner)).toBe("Inner")
    expect(inner).toEqual({ ...planets, innerMoons: true })
    const outer = cycleDayLengthVisibility(inner)
    expect(dayLengthPresetLabel(outer)).toBe("Outer")
    expect(outer).toEqual({ ...planets, outerMoons: true })
    const planetMoons = cycleDayLengthVisibility(outer)
    expect(dayLengthPresetLabel(planetMoons)).toBe("Planet moons")
    expect(planetMoons.dwarfMoons).toBe(false)
    expect(planetMoons.outerMoons).toBe(true)
    const dwarfs = cycleDayLengthVisibility(planetMoons)
    expect(dwarfs).toEqual({ ...planets, planets: false, dwarfs: true })
    expect(dayLengthPresetLabel(dwarfs)).toBe("Dwarfs")
    const dwarfMoons = cycleDayLengthVisibility(dwarfs)
    expect(dayLengthPresetLabel(dwarfMoons)).toBe("Dwarf moons")
    expect(dwarfMoons.dwarfMoons).toBe(true)
    expect(dwarfMoons.planets).toBe(false)
    const custom = { ...planets, dwarfs: true }
    expect(dayLengthPresetLabel(custom)).toBe("Hosts")
    expect(cycleDayLengthVisibility(planets)).toEqual(moon)
    expect(
      cycleDayLengthVisibility({
        ...planets,
        planets: true,
        innerMoons: true,
        outerMoons: true,
      })
    ).toEqual(planets)
  })
})
