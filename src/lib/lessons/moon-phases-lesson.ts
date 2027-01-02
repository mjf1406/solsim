import {
  moonPhaseById,
  type MoonPhaseId,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"

import { lessonSuccess, lessonText, type LessonStep } from "./types"

export const MOON_PHASES_WIZARD_STEP_COUNT = 20

export type MoonPhasesScreen =
  | "shape-teach"
  | "space"
  | "compare-shadow"
  | "direction-teach"
  | "orbit-move"
  | "phase"
  | "quiz"
  | "place"

function waxingSide(view: MoonSkyView): "left" | "right" {
  return view === "south" ? "left" : "right"
}

function waningSide(view: MoonSkyView): "left" | "right" {
  return view === "south" ? "right" : "left"
}

function phaseTeach(
  id: number,
  phaseId: MoonPhaseId,
  view: MoonSkyView
): LessonStep {
  const phase = moonPhaseById(phaseId)
  const waxing = waxingSide(view)
  const waning = waningSide(view)
  const both = view === "both"
  const lines: Record<MoonPhaseId, string[]> = {
    new: [
      "At New Moon, the Moon is between Earth and the Sun.",
      "The lit half faces away from Earth.",
    ],
    "waxing-crescent": both
      ? [
          "A thin lit strip shows on the right in the north and on the left in the south.",
          "The lit part is growing.",
        ]
      : [
          `A thin lit strip shows on the ${waxing}.`,
          "The lit part is growing.",
        ],
    "first-quarter": both
      ? [
          "Half of the Moon is lit on the right in the north and on the left in the south.",
          "That is First Quarter.",
        ]
      : [`Half of the Moon is lit on the ${waxing}.`, "That is First Quarter."],
    "waxing-gibbous": [
      "The lit part grows past half.",
      "That is Waxing Gibbous.",
    ],
    full: [
      "Earth is between the Sun and the Moon.",
      "The whole side facing Earth is lit.",
    ],
    "waning-gibbous": both
      ? [
          "The lit part starts to shrink.",
          "Most of the left stays lit in the north, and most of the right in the south.",
          "That is Waning Gibbous.",
        ]
      : [
          "The lit part starts to shrink.",
          `Most of the ${waning} side stays lit.`,
          "That is Waning Gibbous.",
        ],
    "third-quarter": both
      ? [
          "Half of the Moon is lit on the left in the north and on the right in the south.",
          "That is Third Quarter.",
        ]
      : [`Half of the Moon is lit on the ${waning}.`, "That is Third Quarter."],
    "waning-crescent": both
      ? [
          "A thin strip remains on the left in the north and on the right in the south.",
          "Then the cycle starts again.",
        ]
      : [
          `A thin strip remains on the ${waning}.`,
          "Then the cycle starts again.",
        ],
  }
  return {
    id,
    title: phase.name,
    screen: `phase:${phaseId}`,
    paragraphs: lines[phaseId].map((text) => lessonText(text)),
    task: { type: "none" },
  }
}

export function moonPhasesLessonSteps(
  view: MoonSkyView = "both"
): LessonStep[] {
  const waxing = waxingSide(view)
  const both = view === "both"
  return [
    {
      id: 1,
      title: "Moon shapes",
      screen: "shape-teach",
      paragraphs: [
        lessonText("Look at these Moons."),
        {
          pieces: [
            { kind: "text", text: "A " },
            { kind: "keyword", word: "crescent" },
            { kind: "text", text: " Moon is less than half lit." },
          ],
        },
        {
          pieces: [
            { kind: "text", text: "A " },
            { kind: "keyword", word: "gibbous" },
            { kind: "text", text: " Moon is more than half lit." },
          ],
        },
      ],
      task: { type: "none" },
    },
    {
      id: 2,
      title: "Half is always lit",
      screen: "space",
      paragraphs: [
        lessonText("The Moon does not change shape."),
        lessonText("The Sun always lights half of the Moon."),
      ],
      task: { type: "none" },
    },
    {
      id: 3,
      title: "Pick the real phase",
      screen: "compare-shadow",
      paragraphs: [
        lessonText(
          "Some people think Earth's shadow makes Moon phases. It does not."
        ),
        {
          pieces: [
            { kind: "text", text: "Click the real " },
            { kind: "keyword", word: "phase" },
            { kind: "text", text: "." },
          ],
        },
      ],
      hints: ["The real phase has a smooth curve between light and dark."],
      task: { type: "click", target: "phase" },
    },
    {
      id: 4,
      title: "View from above",
      screen: "space",
      paragraphs: [
        lessonText("This is the Sun, Earth, and Moon from above."),
        lessonText("Every Moon has its left half lit."),
      ],
      task: { type: "none" },
    },
    {
      id: 5,
      title: "Which half is lit",
      screen: "space",
      paragraphs: [lessonText("Which half of each Moon is lit?")],
      hints: ["The Sun is on the left."],
      task: {
        type: "choice",
        answer: "The half facing the Sun",
        options: [
          "The half facing Earth",
          "The half facing the Sun",
          "The whole Moon",
        ],
      },
    },
    {
      id: 6,
      title: "Waxing and waning",
      screen: "direction-teach",
      paragraphs: [
        {
          pieces: [
            { kind: "keyword", word: "waxing" },
            { kind: "text", text: " means the lit part is growing." },
          ],
        },
        {
          pieces: [
            { kind: "keyword", word: "waning" },
            { kind: "text", text: " means the lit part is shrinking." },
          ],
        },
        lessonText(
          both
            ? `Waxing lights the right in the north and the left in the south.`
            : `A waxing Moon is lit on the ${waxing}.`
        ),
      ],
      task: { type: "none" },
    },
    {
      id: 7,
      title: "What waxing means",
      screen: "direction-teach",
      paragraphs: [lessonText("What does waxing mean?")],
      hints: ["Watch the lit part grow."],
      task: {
        type: "choice",
        answer: "The lit part is growing",
        options: [
          "The lit part is shrinking",
          "The lit part is growing",
          "The Moon is getting closer",
        ],
      },
    },
    {
      id: 8,
      title: "Move the Moon",
      screen: "orbit-move",
      paragraphs: [
        lessonText("Drag the Moon around Earth."),
        lessonText("The picture from Earth changes."),
        lessonText(
          "One full cycle of Moon phases takes about 29.5 days. That is about a month."
        ),
      ],
      task: { type: "none" },
    },
    phaseTeach(9, "new", view),
    phaseTeach(10, "waxing-crescent", view),
    phaseTeach(11, "first-quarter", view),
    phaseTeach(12, "waxing-gibbous", view),
    phaseTeach(13, "full", view),
    phaseTeach(14, "waning-gibbous", view),
    phaseTeach(15, "third-quarter", view),
    {
      ...phaseTeach(16, "waning-crescent", view),
      paragraphs: [
        ...phaseTeach(16, "waning-crescent", view).paragraphs,
        lessonText(
          "The whole cycle takes about 29.5 days. Then it starts again."
        ),
      ],
    },
    quizStep(17, "waxing-gibbous", view),
    quizStep(18, "waning-crescent", view),
    quizStep(19, "first-quarter", view),
    {
      id: 20,
      title: "Place the eight phases",
      screen: "place",
      paragraphs: [
        {
          pieces: [
            {
              kind: "text",
              text: "Drag each Moon picture to its place in the ",
            },
            { kind: "keyword", word: "orbit" },
            { kind: "text", text: "." },
          ],
        },
      ],
      hints: ["New Moon is between Earth and the Sun."],
      task: { type: "reach", target: "placed" },
    },
  ]
}

const QUIZ_OPTIONS: Record<
  "waxing-gibbous" | "waning-crescent" | "first-quarter",
  string[]
> = {
  "waxing-gibbous": ["Waning Gibbous", "Waxing Gibbous", "Waxing Crescent"],
  "waning-crescent": ["Waxing Crescent", "Waning Crescent", "Waning Gibbous"],
  "first-quarter": ["Third Quarter", "First Quarter", "Waxing Gibbous"],
}

function quizStep(
  id: number,
  phaseId: "waxing-gibbous" | "waning-crescent" | "first-quarter",
  view: MoonSkyView
): LessonStep {
  const phase = moonPhaseById(phaseId)
  const waxing = waxingSide(view)
  const waning = waningSide(view)
  return {
    id,
    title: "Which phase is this?",
    screen: `quiz:${phaseId}`,
    paragraphs: [lessonText("Look at the Moon. Which phase is this?")],
    hints: [
      "New Moon is between Earth and the Sun. Full Moon is on the far side.",
      view === "both"
        ? "Waxing lights the right in the north and the left in the south."
        : `Waxing lights the ${waxing} side. Waning lights the ${waning} side.`,
    ],
    task: {
      type: "choice",
      answer: phase.name,
      options: QUIZ_OPTIONS[phaseId],
    },
  }
}

export function moonPhaseDayForScreen(screen: string): number | null {
  if (screen.startsWith("phase:")) {
    return moonPhaseById(screen.slice(6) as MoonPhaseId).day
  }
  if (screen.startsWith("quiz:")) {
    return moonPhaseById(screen.slice(5) as MoonPhaseId).day
  }
  return null
}

export function withMoonSuccess(steps: LessonStep[]): LessonStep[] {
  return steps.map((step) => {
    if (step.task.type === "none") return step
    const success =
      step.task.type === "choice"
        ? `Yes. ${step.task.answer}.`
        : step.task.type === "click"
          ? "Yes. That is the real phase. Earth's shadow only covers the Moon during a lunar eclipse."
          : "Yes. That is the cycle of Moon phases."
    return {
      ...step,
      paragraphs: [...step.paragraphs, lessonSuccess(success)],
    }
  })
}
