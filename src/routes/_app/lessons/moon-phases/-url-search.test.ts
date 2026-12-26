import { describe, expect, it } from "vite-plus/test"

import {
  moonPhasesLessonStepFromSearch,
  moonPhasesLessonViewFromSearch,
  parseMoonPhasesLessonRouteSearch,
  serializeMoonPhasesLessonSearch,
} from "./-url-search"

describe("parseMoonPhasesLessonRouteSearch", () => {
  it("starts on step 1 when the step is missing", () => {
    const search = parseMoonPhasesLessonRouteSearch({})
    expect(search).toEqual({})
    expect(moonPhasesLessonStepFromSearch(search)).toBe(1)
  })

  it("keeps steps 2 through 11", () => {
    expect(parseMoonPhasesLessonRouteSearch({ step: 2 })).toEqual({ step: 2 })
    expect(parseMoonPhasesLessonRouteSearch({ step: "10" })).toEqual({
      step: 10,
    })
    expect(parseMoonPhasesLessonRouteSearch({ step: 11 })).toEqual({ step: 11 })
  })

  it("drops step 1 and steps outside the lesson", () => {
    expect(parseMoonPhasesLessonRouteSearch({ step: 1 })).toEqual({})
    expect(parseMoonPhasesLessonRouteSearch({ step: 0 })).toEqual({})
    expect(parseMoonPhasesLessonRouteSearch({ step: 12 })).toEqual({})
    expect(parseMoonPhasesLessonRouteSearch({ step: 13 })).toEqual({})
    expect(parseMoonPhasesLessonRouteSearch({ step: "nope" })).toEqual({})
    expect(moonPhasesLessonStepFromSearch({ step: 13 })).toBe(11)
  })

  it("keeps a Northern or Southern view beside the step", () => {
    expect(
      parseMoonPhasesLessonRouteSearch({ step: 4, view: "south" })
    ).toEqual({ step: 4, view: "south" })
    expect(parseMoonPhasesLessonRouteSearch({ view: "north" })).toEqual({
      view: "north",
    })
    expect(moonPhasesLessonViewFromSearch({ view: "south" })).toBe("south")
    expect(parseMoonPhasesLessonRouteSearch({ view: "both" })).toEqual({})
    expect(
      parseMoonPhasesLessonRouteSearch({ step: 12, view: "south" })
    ).toEqual({ view: "south" })
    expect(serializeMoonPhasesLessonSearch({ step: 4, view: "north" })).toEqual(
      { step: 4, view: "north" }
    )
    expect(serializeMoonPhasesLessonSearch({ step: 1, view: "both" })).toEqual(
      {}
    )
  })
})
