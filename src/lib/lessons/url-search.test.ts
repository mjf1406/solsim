import { describe, expect, it } from "vite-plus/test"

import { lessonStepFromSearch, parseLessonRouteSearch } from "./url-search"

describe("parseLessonRouteSearch", () => {
  it("starts on step 1 when the step is missing", () => {
    const search = parseLessonRouteSearch({}, 9)
    expect(search).toEqual({})
    expect(lessonStepFromSearch(search)).toBe(1)
  })

  it("keeps steps 2 through the last step", () => {
    expect(parseLessonRouteSearch({ step: 2 }, 9)).toEqual({ step: 2 })
    expect(parseLessonRouteSearch({ step: "8" }, 9)).toEqual({ step: 8 })
    expect(parseLessonRouteSearch({ step: 9 }, 9)).toEqual({ step: 9 })
  })

  it("drops step 1 and steps outside the lesson", () => {
    expect(parseLessonRouteSearch({ step: 1 }, 9)).toEqual({})
    expect(parseLessonRouteSearch({ step: 0 }, 9)).toEqual({})
    expect(parseLessonRouteSearch({ step: 10 }, 9)).toEqual({})
    expect(parseLessonRouteSearch({ step: "nope" }, 9)).toEqual({})
  })
})
