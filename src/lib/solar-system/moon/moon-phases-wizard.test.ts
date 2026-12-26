import { describe, expect, it } from "vite-plus/test"

import {
  MOON_PHASE_PLACE_CHOICES,
  MOON_PHASE_QUIZ_IDS,
  MOON_PHASE_WIZARD_STEP_COUNT,
  moonDirectionTeachCaptions,
  moonLessonBeats,
  moonPhaseDropSlot,
  moonPhasePlaceMatches,
  moonPhasePlacementDone,
  moonPhaseQuizAnswer,
  moonPhaseQuizConfirm,
  moonWizardStep,
  moonWizardText,
  moonWizardVisibleText,
} from "./moon-phases-wizard"

describe("moonWizardStep", () => {
  it("walks eleven steps through the eight phases", () => {
    expect(MOON_PHASE_WIZARD_STEP_COUNT).toBe(11)
    expect(moonWizardStep(1).title).toBe("Why does the Moon change shape?")
    expect(moonWizardStep(2).title).toBe("Which Moon shows a real phase?")
    expect(moonWizardStep(3).title).toBe("Look from above")
    expect(moonWizardStep(4).title).toBe("Waxing and waning")
    expect(moonWizardStep(5).title).toBe("Move the Moon")
    expect(moonWizardStep(6).title).toBe("New Moon")
    expect(moonWizardStep(11).title).toBe("Place the eight phases")
    expect(moonWizardStep(12).title).toBe("Place the eight phases")
  })

  it("says the Moon does not change shape", () => {
    const text = moonWizardText(moonWizardStep(1))
    expect(text).toContain("The Moon does not change shape")
    expect(
      moonWizardStep(1).paragraphs.some(
        (paragraph) => paragraph.reveal === "on-answer"
      )
    ).toBe(true)
  })

  it("keeps answers out of the prompts students see first", () => {
    const step1 = moonWizardVisibleText(moonWizardStep(1))
    expect(step1).toContain("A crescent Moon is less than half lit")
    expect(step1).toContain("A gibbous Moon is more than half lit")
    expect(step1).toContain("What do you think makes the Moon change shape?")
    expect(step1).toContain("Think first. Then click Show the answer.")
    expect(step1).not.toContain("does not change shape")
    expect(
      moonWizardStep(1).paragraphs.some(
        (paragraph) => paragraph.reveal === "on-answer"
      )
    ).toBe(true)

    const step2 = moonWizardVisibleText(moonWizardStep(2))
    expect(step2).toContain("Click the real phase.")
    expect(step2).not.toContain("A is the real crescent")
    expect(
      moonWizardStep(2).paragraphs.some(
        (paragraph) => paragraph.reveal === "compare-found"
      )
    ).toBe(true)

    const step3 = moonWizardVisibleText(moonWizardStep(3))
    expect(step3).toContain("Which half is lit?")
    expect(step3).toContain("Think first. Then click Show the answer.")
    expect(step3).not.toContain("always lights half")
    expect(step3).not.toContain("left half lit")
    expect(
      moonWizardStep(3).paragraphs.some(
        (paragraph) => paragraph.reveal === "on-answer"
      )
    ).toBe(true)

    const step4 = moonWizardVisibleText(moonWizardStep(4))
    expect(step4).toContain("Northern Hemisphere")
    expect(step4).toContain("Southern Hemisphere")
    expect(step4).toContain("What do you think waxing and waning mean?")
    expect(step4).toContain("Think first. Then click Show the answer.")
    expect(step4).not.toContain("the lit part is growing")
    expect(step4).not.toContain("the lit part is shrinking")
    expect(step4).not.toContain("lit on the right")
    expect(step4).not.toContain("lit on the left")
    expect(moonWizardText(moonWizardStep(4))).toContain(
      "In the Northern Hemisphere, waxing lights the right side and waning lights the left side. In the Southern Hemisphere, it is the opposite."
    )
    expect(
      moonWizardStep(4).paragraphs.some(
        (paragraph) => paragraph.reveal === "on-answer"
      )
    ).toBe(true)

    const step11 = moonWizardVisibleText(moonWizardStep(11))
    expect(step11).toContain("Drag each Moon picture")
    expect(step11).not.toContain("That is the cycle")
    expect(
      moonWizardStep(11).paragraphs.some(
        (paragraph) => paragraph.reveal === "order-done"
      )
    ).toBe(true)
  })

  it("names all eight phases across the lesson", () => {
    const all = Array.from({ length: MOON_PHASE_WIZARD_STEP_COUNT }, (_, i) =>
      moonWizardText(moonWizardStep(i + 1))
    ).join(" ")
    for (const name of [
      "New Moon",
      "Waxing Crescent",
      "First Quarter",
      "Waxing Gibbous",
      "Full Moon",
      "Waning Gibbous",
      "Third Quarter",
      "Waning Crescent",
    ]) {
      expect(all).toContain(name)
    }
  })

  it("keeps Northern left and right wording when that sky is selected", () => {
    const step4 = moonWizardVisibleText(moonWizardStep(4, "north"))
    expect(step4).toContain("A waxing Moon is lit on the right")
    expect(step4).toContain("A waning Moon is lit on the left")
    expect(moonLessonBeats(7, "north")[0]?.text).toContain(
      "thin lit strip shows on the right"
    )
    expect(moonWizardStep(10, "north").hints?.[1]).toBe(
      "Waxing lights the right side. Waning lights the left side."
    )
  })

  it("flips left and right wording for the Southern Hemisphere", () => {
    const step4 = moonWizardVisibleText(moonWizardStep(4, "south"))
    expect(step4).toContain("A waxing Moon is lit on the left")
    expect(step4).toContain("A waning Moon is lit on the right")
    expect(moonWizardText(moonWizardStep(4, "south"))).toContain(
      "In the Southern Hemisphere, waxing lights the left side and waning lights the right side. In the Northern Hemisphere, it is the opposite."
    )
    expect(moonLessonBeats(7, "south")[0]?.text).toContain(
      "thin lit strip shows on the left"
    )
    expect(moonLessonBeats(9, "south")[1]?.text).toContain(
      "lit on the right. That is Third Quarter."
    )
    expect(moonWizardStep(10, "south").hints?.[1]).toBe(
      "Waxing lights the left side. Waning lights the right side."
    )
  })
})

describe("moonLessonBeats", () => {
  it("walks the named phases on steps 6 through 9", () => {
    expect(moonLessonBeats(5)).toEqual([])
    expect(moonLessonBeats(6).map((beat) => beat.caption)).toEqual(["New Moon"])
    expect(moonLessonBeats(7).map((beat) => beat.caption)).toEqual([
      "Waxing Crescent",
      "First Quarter",
    ])
    expect(moonLessonBeats(8).map((beat) => beat.caption)).toEqual([
      "Waxing Gibbous",
      "Full Moon",
    ])
    expect(moonLessonBeats(9).map((beat) => beat.caption)).toEqual([
      "Waning Gibbous",
      "Third Quarter",
      "Waning Crescent",
    ])
  })

  it("matches each named-phase card to the Moon on screen", () => {
    expect(moonLessonBeats(7).map((beat) => beat.text)).toEqual([
      "After New Moon, a thin lit strip shows on the right in the Northern Hemisphere and on the left in the Southern Hemisphere. That is Waxing Crescent. Waxing means the lit part is growing.",
      "The lit part keeps growing. Now half of the Moon is lit on the right in the Northern Hemisphere and on the left in the Southern Hemisphere. That is First Quarter.",
    ])
    expect(moonLessonBeats(8).map((beat) => beat.text)).toEqual([
      "The lit part grows past half. That is Waxing Gibbous.",
      "Earth is between the Sun and the Moon. The whole side facing Earth is lit. That is Full Moon.",
    ])
    expect(moonLessonBeats(9).map((beat) => beat.text)).toEqual([
      "After Full Moon, the lit part starts to shrink. The left side stays mostly lit in the Northern Hemisphere, and the right side stays mostly lit in the Southern Hemisphere. That is Waning Gibbous. Waning means the lit part is shrinking.",
      "Now half of the Moon is lit on the left in the Northern Hemisphere and on the right in the Southern Hemisphere. That is Third Quarter.",
      "Only a thin strip remains on the left in the Northern Hemisphere and on the right in the Southern Hemisphere. That is Waning Crescent. After that, the cycle starts again at New Moon.",
    ])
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
