import { describe, expect, it } from "vite-plus/test"

import {
  moonPhasesDayFromSearch,
  moonPhasesOrbitFromSearch,
  moonPhasesViewFromSearch,
  parseMoonPhasesRouteSearch,
  serializeMoonPhasesPageSearch,
} from "./-url-search"

describe("parseMoonPhasesRouteSearch", () => {
  it("starts on the eight-phase view at new moon", () => {
    const search = parseMoonPhasesRouteSearch({})
    expect(search).toEqual({})
    expect(moonPhasesOrbitFromSearch(search)).toBe(false)
    expect(moonPhasesDayFromSearch(search)).toBe(0)
  })

  it("round-trips orbit mode and a custom day", () => {
    const parsed = parseMoonPhasesRouteSearch({
      orbit: true,
      day: 15,
    })
    expect(parsed).toEqual({ orbit: true, day: 15 })
    expect(
      serializeMoonPhasesPageSearch({
        orbit: true,
        day: 15,
      })
    ).toEqual(parsed)
  })

  it("drops the eight-phase default and the new-moon day", () => {
    expect(
      serializeMoonPhasesPageSearch({
        orbit: false,
        day: 0,
      })
    ).toEqual({})
    expect(parseMoonPhasesRouteSearch({ orbit: true, day: 0 })).toEqual({
      orbit: true,
    })
  })

  it("keeps a Northern or Southern view and drops Both", () => {
    expect(parseMoonPhasesRouteSearch({ view: "south" })).toEqual({
      view: "south",
    })
    expect(moonPhasesViewFromSearch({ view: "north" })).toBe("north")
    expect(parseMoonPhasesRouteSearch({ view: "both" })).toEqual({})
    expect(parseMoonPhasesRouteSearch({ view: "west" })).toEqual({})
    expect(
      serializeMoonPhasesPageSearch({
        orbit: true,
        day: 15,
        view: "south",
      })
    ).toEqual({ orbit: true, day: 15, view: "south" })
    expect(
      serializeMoonPhasesPageSearch({
        orbit: false,
        day: 0,
        view: "both",
      })
    ).toEqual({})
  })
})
