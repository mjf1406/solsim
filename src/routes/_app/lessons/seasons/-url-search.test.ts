import { describe, expect, it } from "vite-plus/test"

import {
  parseSeasonsLessonRouteSearch,
  seasonsLessonStepFromSearch,
} from "./-url-search"

describe("parseSeasonsLessonRouteSearch", () => {
  it("starts on step 1 when the step is missing", () => {
    const search = parseSeasonsLessonRouteSearch({})
    expect(search).toEqual({})
    expect(seasonsLessonStepFromSearch(search)).toBe(1)
  })

  it("keeps steps 2 through 11", () => {
    expect(parseSeasonsLessonRouteSearch({ step: 2 })).toEqual({ step: 2 })
    expect(parseSeasonsLessonRouteSearch({ step: "10" })).toEqual({ step: 10 })
    expect(parseSeasonsLessonRouteSearch({ step: 11 })).toEqual({ step: 11 })
  })

  it("drops step 1 and steps outside the lesson", () => {
    expect(parseSeasonsLessonRouteSearch({ step: 1 })).toEqual({})
    expect(parseSeasonsLessonRouteSearch({ step: 0 })).toEqual({})
    expect(parseSeasonsLessonRouteSearch({ step: 12 })).toEqual({})
    expect(parseSeasonsLessonRouteSearch({ step: "nope" })).toEqual({})
    expect(seasonsLessonStepFromSearch({ step: 12 })).toBe(11)
  })
})
