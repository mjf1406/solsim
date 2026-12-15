import { seasonState } from "./tilt-model"

export const SEASON_WIZARD_STEP_COUNT = 8

export const SEASON_PART_TRY_AGAIN = "Try again. There are only two choices."

export type SeasonSunlightPart = "upper" | "lower"

/** June click, then the December click, then the short confirmation. */
export type SeasonPartPhase = "june" | "december" | "done"

export type SeasonWizardPiece =
  | { kind: "text"; text: string }
  | { kind: "keyword"; word: "axial tilt" }

export type SeasonWizardParagraph = {
  pieces: SeasonWizardPiece[]
  /**
   * on-answer: step 1, after Reveal the answer.
   * june-part / december-part / parts-done: step 7, one line at a time.
   */
  reveal?: "on-answer" | "june-part" | "december-part" | "parts-done"
}

export type SeasonWizardStep = {
  id: number
  title: string
  paragraphs: SeasonWizardParagraph[]
  /** Shown one at a time when the student asks. Step 6 only. */
  hints?: string[]
}

const STEPS: SeasonWizardStep[] = [
  {
    id: 1,
    title: "Something is wrong",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "This is Earth, but something is wrong. What do you think is wrong?",
          },
        ],
      },
      {
        reveal: "on-answer",
        pieces: [
          {
            kind: "text",
            text: "In this diagram, Earth has no tilt, but Earth actually does have some tilt! Click next to see what that means.",
          },
        ],
      },
    ],
  },
  {
    id: 2,
    title: "Axial tilt",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "There is only one cause of Earth's seasons and it is its ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ". Earth is tilted about 23.4 degrees. The thin white line that goes from left to right across Earth is the equator and the other white line that goes through Earth is the axis.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "While the ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " is the only reason we have seasons, there is another thing that causes the seasons. It's important to know that the next thing is a fact of physics and would still be true even if Earth had no ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ". Click next to see what it is!",
          },
        ],
      },
    ],
  },
  {
    id: 3,
    title: "Different colors",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Why do you think there are different colors in the ray of light that hits Earth?",
          },
        ],
      },
      {
        reveal: "on-answer",
        pieces: [
          {
            kind: "text",
            text: "It's because there are two different types of sunlight that Earth gets! Click next to learn about that!",
          },
        ],
      },
    ],
  },
  {
    id: 4,
    title: "Direct and indirect sunlight",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Look at the two pictures. The big number is how much ground the same sunlight covers. Direct is straight down. Indirect is at a slant. The indirect number is bigger.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Do you think you can make direct sunlight with a flashlight? What about indirect sunlight? Grab a flashlight and give it a try!",
          },
        ],
      },
    ],
  },
  {
    id: 5,
    title: "Change the angle",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Move the slider. The lit ground number is computed from the angle. Watch it get bigger as the light tilts. The light itself does not change.",
          },
        ],
      },
    ],
  },
  {
    id: 6,
    title: "Sunlight and the tilt",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Look at Earth in June and at the two small pictures. Direct light hits straight on. Indirect light hits at a slant.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "What connection do you see between those pictures and the tilt of Earth in this image? Go on when you think you know.",
          },
        ],
      },
    ],
    hints: [
      "Think about the seasons.",
      "Which type of sunlight does summer get? What about winter?",
      "Remember that summer is hotter than winter, so do you think summer should get direct sunlight or indirect sunlight?",
    ],
  },
  {
    id: 7,
    title: "Which hemisphere",
    paragraphs: [
      {
        reveal: "june-part",
        pieces: [
          {
            kind: "text",
            text: "Which hemisphere gets direct sunlight in this diagram? Click it!",
          },
        ],
      },
      {
        reveal: "december-part",
        pieces: [
          {
            kind: "text",
            text: "Which hemisphere gets direct sunlight in this diagram? Click it!",
          },
        ],
      },
      {
        reveal: "parts-done",
        pieces: [
          {
            kind: "text",
            text: "The hemisphere that leans toward the Sun gets the direct sunlight.",
          },
        ],
      },
    ],
  },
  {
    id: 8,
    title: "Change the tilt",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Move the slider to change Earth's ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ". Watch how the sunlight on Earth changes. When the tilt is zero, every part gets the same kind of light.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Open the sandbox to try different worlds and tilts on your own.",
          },
        ],
      },
    ],
  },
]

export function seasonWizardStep(step: number): SeasonWizardStep {
  const index = Math.min(
    SEASON_WIZARD_STEP_COUNT,
    Math.max(1, Math.round(step))
  )
  return STEPS[index - 1]!
}

/**
 * North of the equator faces the Sun in June. South of it faces the Sun in December.
 * Upper is the Northern Hemisphere. Lower is the Southern Hemisphere.
 */
export function directSunlightPart(
  dayOfYear: number,
  obliquityDeg: number
): SeasonSunlightPart {
  const state = seasonState({ dayOfYear, obliquityDeg })
  return state.poleTowardSun === "south" ? "lower" : "upper"
}

/**
 * Which side of the equator a point on the disk is on.
 * dx and dy are from the center. y grows downward.
 * Upper is the Northern Hemisphere (toward the north pole).
 */
export function sunlightPartFromDiskOffset(
  dx: number,
  dy: number,
  tiltDeg: number
): SeasonSunlightPart {
  const theta = (tiltDeg * Math.PI) / 180
  const towardNorth = dx * Math.sin(theta) - dy * Math.cos(theta)
  return towardNorth >= 0 ? "upper" : "lower"
}

function pieceText(piece: SeasonWizardPiece): string {
  if (piece.kind === "text") return piece.text
  return piece.word
}

/** Joined step text, for tests that check the words students read. */
export function seasonWizardText(step: SeasonWizardStep): string {
  return step.paragraphs
    .map((paragraph) => paragraph.pieces.map(pieceText).join(""))
    .join(" ")
}
