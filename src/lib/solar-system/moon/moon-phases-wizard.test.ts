import { describe, expect, it } from "vite-plus/test"

import {
  moonPhasesLessonSteps,
  MOON_PHASES_WIZARD_STEP_COUNT,
} from "@/lib/lessons/moon-phases-lesson"
import { textOf } from "@/lib/lessons/types"

import {
  MOON_PHASE_PLACE_CHOICES,
  MOON_PHASE_QUIZ_IDS,
  moonDirectionTeachCaptions,
  moonPhaseDropSlot,
  moonPhasePlaceMatches,
  moonPhasePlacementDone,
  moonPhaseQuizAnswer,
  moonPhaseQuizConfirm,
} from "./moon-phases-wizard"

describe("moon lesson helpers", () => {
  it("walks twenty steps through the eight phases", () => {
    expect(MOON_PHASES_WIZARD_STEP_COUNT).toBe(20)
    const steps = moonPhasesLessonSteps("both")
    expect(steps).toHaveLength(20)
    expect(steps[0]?.title).toBe("Moon shapes")
    expect(steps[19]?.title).toBe("Place the eight phases")
    expect(textOf(steps[1]!)).toContain("always lights half")
  })

  it("keeps Northern and Southern waxing wording", () => {
    expect(textOf(moonPhasesLessonSteps("north")[5]!)).toContain(
      "lit on the right"
    )
    expect(textOf(moonPhasesLessonSteps("south")[5]!)).toContain(
      "lit on the left"
    )
  })
})

describe("moonDirectionTeachCaptions", () => {
  it("names both skies, or the selected sky", () => {
    expect(moonDirectionTeachCaptions("both", true)).toEqual([
      "Northern Hemisphere: lit on the right",
      "Southern Hemisphere: lit on the left",
      "The lit part is growing",
    ])
    expect(moonDirectionTeachCaptions("north", true)).toEqual([
      "Lit on the right",
      "The lit part is growing",
    ])
    expect(moonDirectionTeachCaptions("south", false)).toEqual([
      "Lit on the right",
      "The lit part is shrinking",
    ])
  })
})

describe("moon phase lesson checks", () => {
  it("asks for three quiz phases and then orbit placement", () => {
    expect(MOON_PHASE_QUIZ_IDS).toHaveLength(3)
    expect(moonPhaseQuizAnswer(0)).toBe("waxing-gibbous")
    expect(moonPhaseQuizConfirm("waxing-gibbous")).toBe(
      "Yes, that is Waxing Gibbous."
    )
    expect(MOON_PHASE_PLACE_CHOICES).toHaveLength(8)
    expect(MOON_PHASE_PLACE_CHOICES[0]).not.toBe("new")
    expect(moonPhasePlaceMatches("full", "full")).toBe(true)
    expect(moonPhasePlaceMatches("full", "new")).toBe(false)
    expect(moonPhaseDropSlot("full", ["new", "full"])).toBe("full")
    expect(moonPhaseDropSlot("full", ["new"])).toBe("new")
    expect(moonPhaseDropSlot("full", [])).toBe(null)
    expect(moonPhasePlacementDone(["new", "full"])).toBe(false)
    expect(
      moonPhasePlacementDone([
        "new",
        "waxing-crescent",
        "first-quarter",
        "waxing-gibbous",
        "full",
        "waning-gibbous",
        "third-quarter",
        "waning-crescent",
      ])
    ).toBe(true)
  })
})
