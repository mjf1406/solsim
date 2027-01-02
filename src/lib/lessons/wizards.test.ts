import { describe, expect, it } from "vite-plus/test"

import {
  AXIAL_TILT_STEPS,
  AXIAL_TILT_WIZARD_STEP_COUNT,
} from "./axial-tilt-wizard"
import {
  DAY_AND_NIGHT_STEPS,
  DAY_AND_NIGHT_WIZARD_STEP_COUNT,
} from "./day-and-night-wizard"
import { ECLIPSES_STEPS, ECLIPSES_WIZARD_STEP_COUNT } from "./eclipses-wizard"
import { glossaryDiagram } from "./glossary-diagrams"
import { LESSON_GLOSSARY, type LessonGlossaryWord } from "./glossary"
import {
  moonPhasesLessonSteps,
  MOON_PHASES_WIZARD_STEP_COUNT,
  withMoonSuccess,
} from "./moon-phases-lesson"
import { SEASONS_STEPS, SEASONS_WIZARD_STEP_COUNT } from "./seasons-wizard"
import { isTaskStep, textOf, type LessonStep } from "./types"

function idsAreContiguous(steps: LessonStep[], count: number) {
  expect(steps.map((step) => step.id)).toEqual(
    Array.from({ length: count }, (_, index) => index + 1)
  )
}

function everyTaskHasHint(steps: LessonStep[]) {
  for (const step of steps) {
    if (!isTaskStep(step)) continue
    expect(step.hints?.length ?? 0).toBeGreaterThan(0)
  }
}

function correctChoiceIsNotFirst(steps: LessonStep[]) {
  for (const step of steps) {
    if (step.task.type !== "choice") continue
    expect(step.task.options[0]).not.toBe(step.task.answer)
    expect(step.task.options).toContain(step.task.answer)
  }
}

function noRevealTasks(steps: LessonStep[]) {
  for (const step of steps) {
    expect(step.task.type).not.toBe("reveal")
    expect(step.screen.length).toBeGreaterThan(0)
    const text = textOf(step)
    expect(text).not.toContain("Think first")
    expect(text).not.toContain("Show the answer")
  }
}

function successStartsWithYes(steps: LessonStep[]) {
  for (const step of steps) {
    if (!isTaskStep(step)) continue
    const success = step.paragraphs.find(
      (paragraph) => paragraph.reveal === "on-success"
    )
    expect(success).toBeDefined()
    const text = success!.pieces
      .map((piece) => (piece.kind === "text" ? piece.text : piece.word))
      .join("")
    expect(text.startsWith("Yes.")).toBe(true)
  }
}

function keywordsHaveArt(steps: LessonStep[]) {
  for (const step of steps) {
    for (const paragraph of step.paragraphs) {
      for (const piece of paragraph.pieces) {
        if (piece.kind !== "keyword") continue
        expect(LESSON_GLOSSARY[piece.word]).toBeDefined()
        expect(glossaryDiagram(piece.word)).toBeDefined()
      }
    }
  }
}

function lessonText(steps: LessonStep[]): string {
  return steps.map((step) => textOf(step)).join("\n")
}

const MOON_STEPS = withMoonSuccess(moonPhasesLessonSteps("both"))

describe("day and night wizard", () => {
  it("has nineteen contiguous steps with a screen on each", () => {
    expect(DAY_AND_NIGHT_WIZARD_STEP_COUNT).toBe(19)
    idsAreContiguous(DAY_AND_NIGHT_STEPS, 19)
  })

  it("teaches first, then asks, with hints and Yes answers", () => {
    everyTaskHasHint(DAY_AND_NIGHT_STEPS)
    correctChoiceIsNotFirst(DAY_AND_NIGHT_STEPS)
    noRevealTasks(DAY_AND_NIGHT_STEPS)
    successStartsWithYes(DAY_AND_NIGHT_STEPS)
    keywordsHaveArt(DAY_AND_NIGHT_STEPS)
  })

  it("stays on day and night", () => {
    const text = lessonText(DAY_AND_NIGHT_STEPS).toLowerCase()
    expect(text).not.toContain("tilt")
    expect(text).not.toContain("season")
    expect(text).not.toContain("sidereal")
    expect(text).not.toContain("solar day")
  })

  it("teaches west to east before asking which way Earth spins", () => {
    expect(textOf(DAY_AND_NIGHT_STEPS[9]!).toLowerCase()).toContain(
      "west to east"
    )
    expect(DAY_AND_NIGHT_STEPS[10]?.task).toMatchObject({
      type: "choice",
      answer: "West to east",
    })
  })
})

describe("axial tilt wizard", () => {
  it("has sixteen contiguous steps with a screen on each", () => {
    expect(AXIAL_TILT_WIZARD_STEP_COUNT).toBe(16)
    idsAreContiguous(AXIAL_TILT_STEPS, 16)
  })

  it("teaches first, then asks, with hints and Yes answers", () => {
    everyTaskHasHint(AXIAL_TILT_STEPS)
    correctChoiceIsNotFirst(AXIAL_TILT_STEPS)
    noRevealTasks(AXIAL_TILT_STEPS)
    successStartsWithYes(AXIAL_TILT_STEPS)
    keywordsHaveArt(AXIAL_TILT_STEPS)
  })

  it("leaves sunlight angle and the seasons for later", () => {
    const text = lessonText(AXIAL_TILT_STEPS).toLowerCase()
    expect(text).not.toContain("sunlight angle")
    expect(text).not.toContain("summer")
    expect(text).not.toContain("winter")
  })
})

describe("eclipses wizard", () => {
  it("has fifteen contiguous steps with a screen on each", () => {
    expect(ECLIPSES_WIZARD_STEP_COUNT).toBe(15)
    idsAreContiguous(ECLIPSES_STEPS, 15)
  })

  it("teaches first, then asks, with hints and Yes answers", () => {
    everyTaskHasHint(ECLIPSES_STEPS)
    correctChoiceIsNotFirst(ECLIPSES_STEPS)
    noRevealTasks(ECLIPSES_STEPS)
    successStartsWithYes(ECLIPSES_STEPS)
    keywordsHaveArt(ECLIPSES_STEPS)
  })

  it("does not reteach the eight phases", () => {
    const text = lessonText(ECLIPSES_STEPS).toLowerCase()
    expect(text).not.toContain("waxing")
    expect(text).not.toContain("waning")
    expect(text).not.toContain("crescent")
    expect(text).not.toContain("gibbous")
    expect(text).not.toContain("quarter")
  })

  it("asks students to tell a lunar eclipse from a solar eclipse", () => {
    expect(ECLIPSES_STEPS[6]?.task).toMatchObject({
      type: "choice",
      answer: "A solar eclipse",
    })
    expect(ECLIPSES_STEPS[14]?.task).toMatchObject({
      type: "choice",
      answer: "A lunar eclipse",
    })
  })
})

describe("seasons wizard", () => {
  it("has twenty-two contiguous steps with a screen on each", () => {
    expect(SEASONS_WIZARD_STEP_COUNT).toBe(22)
    idsAreContiguous(SEASONS_STEPS, 22)
  })

  it("teaches first, then asks, with hints and Yes answers", () => {
    everyTaskHasHint(SEASONS_STEPS)
    correctChoiceIsNotFirst(SEASONS_STEPS)
    noRevealTasks(SEASONS_STEPS)
    successStartsWithYes(SEASONS_STEPS)
    keywordsHaveArt(SEASONS_STEPS)
  })

  it("names March seasons before asking about the Northern Hemisphere", () => {
    expect(textOf(SEASONS_STEPS[20]!)).toContain(
      "Northern Hemisphere has spring"
    )
    expect(SEASONS_STEPS[21]?.task).toMatchObject({
      type: "choice",
      answer: "Spring",
    })
  })

  it("explains January before showing June and January with no tilt", () => {
    const notDistance = SEASONS_STEPS.findIndex(
      (step) => step.screen === "not-distance"
    )
    const noTilt = SEASONS_STEPS.findIndex((step) => step.screen === "no-tilt")
    expect(notDistance).toBeGreaterThan(-1)
    expect(noTilt).toBeGreaterThan(notDistance)
    expect(textOf(SEASONS_STEPS[notDistance]!)).toContain("early January")
  })
})

describe("moon phases wizard", () => {
  it("has twenty contiguous steps with a screen on each", () => {
    expect(MOON_PHASES_WIZARD_STEP_COUNT).toBe(20)
    idsAreContiguous(MOON_STEPS, 20)
  })

  it("teaches first, then asks, with hints and Yes answers", () => {
    everyTaskHasHint(MOON_STEPS)
    correctChoiceIsNotFirst(MOON_STEPS)
    noRevealTasks(MOON_STEPS)
    successStartsWithYes(MOON_STEPS)
    keywordsHaveArt(MOON_STEPS)
  })

  it("closes the cycle once on the last phase step", () => {
    const lastPhase = textOf(MOON_STEPS[15]!)
    expect(lastPhase).toContain("29.5 days")
    expect(lastPhase.match(/starts again/g)?.length).toBe(1)
  })
})

describe("glossary diagrams", () => {
  it("draws art for every lesson keyword", () => {
    for (const word of Object.keys(LESSON_GLOSSARY) as LessonGlossaryWord[]) {
      expect(glossaryDiagram(word)).toBeDefined()
    }
  })
})
