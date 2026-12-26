import {
  MOON_PHASES,
  moonPhaseById,
  type MoonPhaseId,
  type MoonSkyView,
} from "./moon-phase-model"

export const MOON_PHASE_WIZARD_STEP_COUNT = 11

export const MOON_PHASE_TRY_AGAIN = "Try again."

export const MOON_PHASE_PLACE_TRY_AGAIN =
  "Try again. That picture does not go in that place."

export function moonPhaseQuizConfirm(id: MoonPhaseId): string {
  return `Yes, that is ${moonPhaseById(id).name}.`
}

export type MoonWizardPiece = { kind: "text"; text: string }

export type MoonWizardParagraph = {
  pieces: MoonWizardPiece[]
  reveal?: "on-answer" | "compare-found" | "order-done"
  hide?: "on-answer" | "compare-found" | "quiz-found" | "order-done"
}

export type MoonWizardStep = {
  id: number
  title: string
  paragraphs: MoonWizardParagraph[]
  hints?: string[]
}

export type MoonLessonBeat = {
  day: number
  caption: string
  text?: string
}

function waxingLitSideCopy(view: MoonSkyView): {
  waxing: string
  waning: string
} {
  if (view === "south") return { waxing: "left", waning: "right" }
  return { waxing: "right", waning: "left" }
}

function step4Prompt(view: MoonSkyView): string {
  if (view === "both") {
    return "Watch these Moons from the Northern Hemisphere and the Southern Hemisphere. What do you think waxing and waning mean?"
  }
  const sides = waxingLitSideCopy(view)
  return `Watch these two Moons. A waxing Moon is lit on the ${sides.waxing}. A waning Moon is lit on the ${sides.waning}. What do you think waxing and waning mean?`
}

function step4Answer(view: MoonSkyView): string {
  const growing =
    "Waxing means the lit part is growing. Waning means the lit part is shrinking."
  if (view === "south") {
    return `${growing} In the Southern Hemisphere, waxing lights the left side and waning lights the right side. In the Northern Hemisphere, it is the opposite.`
  }
  return `${growing} In the Northern Hemisphere, waxing lights the right side and waning lights the left side. In the Southern Hemisphere, it is the opposite.`
}

function step10Hint(view: MoonSkyView): string {
  if (view === "both") {
    return "Waxing lights the right side in the Northern Hemisphere and the left side in the Southern Hemisphere. Waning is the opposite."
  }
  const sides = waxingLitSideCopy(view)
  return `Waxing lights the ${sides.waxing} side. Waning lights the ${sides.waning} side.`
}

function stepsForView(view: MoonSkyView): MoonWizardStep[] {
  return [
    {
      id: 1,
      title: "Why does the Moon change shape?",
      paragraphs: [
        {
          pieces: [
            {
              kind: "text",
              text:
                view === "both"
                  ? "Look at these Moons. A crescent Moon is less than half lit. A gibbous Moon is more than half lit. What do you think makes the Moon change shape?"
                  : "Look at these two Moons. A crescent Moon is less than half lit. A gibbous Moon is more than half lit. What do you think makes the Moon change shape?",
            },
          ],
        },
        {
          hide: "on-answer",
          pieces: [
            {
              kind: "text",
              text: "Think first. Then click Show the answer.",
            },
          ],
        },
        {
          reveal: "on-answer",
          pieces: [
            {
              kind: "text",
              text: "The Moon does not change shape. It is always a sphere. We see more or less of the half lit by the Sun. Click Next to check an idea many people get wrong.",
            },
          ],
        },
      ],
    },
    {
      id: 2,
      title: "Which Moon shows a real phase?",
      paragraphs: [
        {
          pieces: [
            {
              kind: "text",
              text: "Some people think Earth's shadow covers the Moon and makes the phases. One picture is a real crescent Moon. The other has a round chunk missing, as if a shadow covered it.",
            },
          ],
        },
        {
          hide: "compare-found",
          pieces: [
            {
              kind: "text",
              text: "Click the real phase.",
            },
          ],
        },
        {
          reveal: "compare-found",
          pieces: [
            {
              kind: "text",
              text: "A is the real crescent. The line between light and dark is a smooth curve. Earth's shadow covers the Moon only during a lunar eclipse. That is rare. Phases happen every month.",
            },
          ],
        },
      ],
    },
    {
      id: 3,
      title: "Look from above",
      paragraphs: [
        {
          pieces: [
            {
              kind: "text",
              text: "This is the Sun, Earth, and the Moon from above. The Moon is shown in eight places. Look at each Moon. Which half is lit? Does that change from one Moon to the next?",
            },
          ],
        },
        {
          hide: "on-answer",
          pieces: [
            {
              kind: "text",
              text: "Think first. Then click Show the answer.",
            },
          ],
        },
        {
          reveal: "on-answer",
          pieces: [
            {
              kind: "text",
              text: "Every Moon in this picture has its left half lit, because the Sun is on the left. The Moon is not making more light. A phase is how much of the lit half we can see from Earth.",
            },
          ],
        },
      ],
    },
    {
      id: 4,
      title: "Waxing and waning",
      paragraphs: [
        {
          pieces: [
            {
              kind: "text",
              text: step4Prompt(view),
            },
          ],
        },
        {
          hide: "on-answer",
          pieces: [
            {
              kind: "text",
              text: "Think first. Then click Show the answer.",
            },
          ],
        },
        {
          reveal: "on-answer",
          pieces: [
            {
              kind: "text",
              text: step4Answer(view),
            },
          ],
        },
      ],
    },
    {
      id: 5,
      title: "Move the Moon",
      paragraphs: [
        {
          pieces: [
            {
              kind: "text",
              text: "Drag the Moon around Earth, or wait and watch it orbit. Look at the picture of the Moon from Earth. As the Moon moves, that picture changes. We call that changing view a phase. Watch whether the Moon is waxing or waning.",
            },
          ],
        },
      ],
    },
    {
      id: 6,
      title: "New Moon",
      paragraphs: [
        {
          pieces: [
            {
              kind: "text",
              text: "At New Moon, the Moon is between Earth and the Sun. The lit half faces away from Earth, so the Moon looks dark. You usually cannot see a New Moon in the sky.",
            },
          ],
        },
      ],
    },
    {
      id: 7,
      title: "Waxing Crescent and First Quarter",
      paragraphs: [],
    },
    {
      id: 8,
      title: "Waxing Gibbous and Full Moon",
      paragraphs: [],
    },
    {
      id: 9,
      title: "Waning Gibbous, Third Quarter, and Waning Crescent",
      paragraphs: [],
    },
    {
      id: 10,
      title: "Which phase is this?",
      paragraphs: [
        {
          pieces: [
            {
              kind: "text",
              text: "Look at where the Moon is. Then look at the picture of the Moon from Earth.",
            },
          ],
        },
        {
          hide: "quiz-found",
          pieces: [
            {
              kind: "text",
              text: "Click the matching phase.",
            },
          ],
        },
      ],
      hints: [
        "New Moon is between Earth and the Sun. Full Moon is on the far side of Earth.",
        step10Hint(view),
      ],
    },
    {
      id: 11,
      title: "Place the eight phases",
      paragraphs: [
        {
          hide: "order-done",
          pieces: [
            {
              kind: "text",
              text: "Drag each Moon picture to its place in the orbit. You can also click a picture, then click a place.",
            },
          ],
        },
        {
          reveal: "order-done",
          pieces: [
            {
              kind: "text",
              text: "That is the cycle: New Moon, Waxing Crescent, First Quarter, Waxing Gibbous, Full Moon, Waning Gibbous, Third Quarter, Waning Crescent, and back to New Moon.",
            },
          ],
        },
      ],
    },
  ]
}

export function moonWizardStep(
  step: number,
  view: MoonSkyView = "both"
): MoonWizardStep {
  const index = Math.min(
    MOON_PHASE_WIZARD_STEP_COUNT,
    Math.max(1, Math.round(step))
  )
  return stepsForView(view)[index - 1]!
}

function pieceText(piece: MoonWizardPiece): string {
  return piece.text
}

function paragraphText(paragraph: MoonWizardParagraph): string {
  return paragraph.pieces.map(pieceText).join("")
}

/** Joined step text, for tests that check the words students read. */
export function moonWizardText(
  step: MoonWizardStep,
  view: MoonSkyView = "both"
): string {
  const fromParagraphs = step.paragraphs.map(paragraphText).join(" ")
  const fromBeats = moonLessonBeats(step.id, view)
    .map((beat) => beat.text)
    .filter((text): text is string => Boolean(text))
    .join(" ")
  return [fromParagraphs, fromBeats].filter(Boolean).join(" ")
}

/** Prompt text shown before any answer, click, or completed order. */
export function moonWizardVisibleText(step: MoonWizardStep): string {
  return step.paragraphs
    .filter((paragraph) => paragraph.reveal == null)
    .map(paragraphText)
    .join(" ")
}

function waxingCrescentBeat(view: MoonSkyView): string {
  if (view === "both") {
    return "After New Moon, a thin lit strip shows on the right in the Northern Hemisphere and on the left in the Southern Hemisphere. That is Waxing Crescent. Waxing means the lit part is growing."
  }
  const side = waxingLitSideCopy(view).waxing
  return `After New Moon, a thin lit strip shows on the ${side}. That is Waxing Crescent. Waxing means the lit part is growing.`
}

function firstQuarterBeat(view: MoonSkyView): string {
  if (view === "both") {
    return "The lit part keeps growing. Now half of the Moon is lit on the right in the Northern Hemisphere and on the left in the Southern Hemisphere. That is First Quarter."
  }
  const side = waxingLitSideCopy(view).waxing
  return `The lit part keeps growing. Now half of the Moon is lit on the ${side}. That is First Quarter.`
}

function waningGibbousBeat(view: MoonSkyView): string {
  if (view === "both") {
    return "After Full Moon, the lit part starts to shrink. The left side stays mostly lit in the Northern Hemisphere, and the right side stays mostly lit in the Southern Hemisphere. That is Waning Gibbous. Waning means the lit part is shrinking."
  }
  const side = waxingLitSideCopy(view).waning
  return `After Full Moon, the lit part starts to shrink. The ${side} side stays mostly lit. That is Waning Gibbous. Waning means the lit part is shrinking.`
}

function thirdQuarterBeat(view: MoonSkyView): string {
  if (view === "both") {
    return "Now half of the Moon is lit on the left in the Northern Hemisphere and on the right in the Southern Hemisphere. That is Third Quarter."
  }
  const side = waxingLitSideCopy(view).waning
  return `Now half of the Moon is lit on the ${side}. That is Third Quarter.`
}

function waningCrescentBeat(view: MoonSkyView): string {
  if (view === "both") {
    return "Only a thin strip remains on the left in the Northern Hemisphere and on the right in the Southern Hemisphere. That is Waning Crescent. After that, the cycle starts again at New Moon."
  }
  const side = waxingLitSideCopy(view).waning
  return `Only a thin strip remains on the ${side}. That is Waning Crescent. After that, the cycle starts again at New Moon.`
}

/** Lesson days for steps that walk through named phases. */
export function moonLessonBeats(
  step: number,
  view: MoonSkyView = "both"
): MoonLessonBeat[] {
  if (step === 6) {
    return [{ day: moonPhaseById("new").day, caption: "New Moon" }]
  }
  if (step === 7) {
    return [
      {
        day: moonPhaseById("waxing-crescent").day,
        caption: "Waxing Crescent",
        text: waxingCrescentBeat(view),
      },
      {
        day: moonPhaseById("first-quarter").day,
        caption: "First Quarter",
        text: firstQuarterBeat(view),
      },
    ]
  }
  if (step === 8) {
    return [
      {
        day: moonPhaseById("waxing-gibbous").day,
        caption: "Waxing Gibbous",
        text: "The lit part grows past half. That is Waxing Gibbous.",
      },
      {
        day: moonPhaseById("full").day,
        caption: "Full Moon",
        text: "Earth is between the Sun and the Moon. The whole side facing Earth is lit. That is Full Moon.",
      },
    ]
  }
  if (step === 9) {
    return [
      {
        day: moonPhaseById("waning-gibbous").day,
        caption: "Waning Gibbous",
        text: waningGibbousBeat(view),
      },
      {
        day: moonPhaseById("third-quarter").day,
        caption: "Third Quarter",
        text: thirdQuarterBeat(view),
      },
      {
        day: moonPhaseById("waning-crescent").day,
        caption: "Waning Crescent",
        text: waningCrescentBeat(view),
      },
    ]
  }
  return []
}

/** Fixed quiz positions for step 10, covering more than one part of the cycle. */
export const MOON_PHASE_QUIZ_IDS: readonly MoonPhaseId[] = [
  "waxing-gibbous",
  "waning-crescent",
  "first-quarter",
]

export function moonPhaseQuizAnswer(round: number): MoonPhaseId {
  return MOON_PHASE_QUIZ_IDS[round] ?? MOON_PHASE_QUIZ_IDS[0]!
}

/** Shuffled phase pictures for the orbit placement challenge. New Moon is not first. */
export const MOON_PHASE_PLACE_CHOICES: readonly MoonPhaseId[] = [
  "full",
  "waxing-crescent",
  "third-quarter",
  "new",
  "waning-gibbous",
  "first-quarter",
  "waning-crescent",
  "waxing-gibbous",
]

export function moonPhasePlaceMatches(
  phaseId: MoonPhaseId,
  slotId: MoonPhaseId
): boolean {
  return phaseId === slotId
}

/** Prefer the matching slot when the pointer or a moon disk overlaps it. */
export function moonPhaseDropSlot(
  draggedId: MoonPhaseId,
  overlapped: readonly MoonPhaseId[]
): MoonPhaseId | null {
  if (overlapped.includes(draggedId)) return draggedId
  return overlapped[0] ?? null
}

export function moonPhasePlacementDone(
  placed: readonly MoonPhaseId[]
): boolean {
  return MOON_PHASES.every((phase) => placed.includes(phase.id))
}

export function moonDirectionTeachCaptions(
  view: MoonSkyView,
  waxing: boolean
): string[] {
  const growing = waxing
    ? "The lit part is growing"
    : "The lit part is shrinking"
  if (view === "both") {
    return waxing
      ? [
          "Northern Hemisphere: lit on the right",
          "Southern Hemisphere: lit on the left",
          growing,
        ]
      : [
          "Northern Hemisphere: lit on the left",
          "Southern Hemisphere: lit on the right",
          growing,
        ]
  }
  const sides = waxingLitSideCopy(view)
  const side = waxing ? sides.waxing : sides.waning
  return [`Lit on the ${side}`, growing]
}
