import { seasonState } from "./tilt-model"

export const SEASON_WIZARD_STEP_COUNT = 8

/** Step 1 keeps the answer hidden until this many orbits have finished. */
export const SEASON_AXIS_ORBITS_BEFORE_ANSWER = 3

export const SEASON_PART_TRY_AGAIN = "Try again. There are only two choices."

export type SeasonSunlightPart = "upper" | "lower"

/** June click, then the December click, then the short confirmation. */
export type SeasonPartPhase = "june" | "december" | "done"

export type SeasonWizardPiece =
  | { kind: "text"; text: string }
  | { kind: "keyword"; word: "axial tilt" }

export type SeasonWizardParagraph = {
  pieces: SeasonWizardPiece[]
  /** Step 1 pairs this paragraph with a play button as tall as the text. */
  play?: boolean
  /**
   * orbit: hidden until enough orbits finish, or the student asks to see it.
   * june-part / december-part / parts-done: step 5, one line at a time.
   */
  reveal?: "orbit" | "june-part" | "december-part" | "parts-done"
}

export type SeasonWizardStep = {
  id: number
  title: string
  paragraphs: SeasonWizardParagraph[]
  /** Shown one at a time when the student asks. Step 4 only. */
  hints?: string[]
}

const STEPS: SeasonWizardStep[] = [
  {
    id: 1,
    title: "The axis stays put",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Earth is tilted by about 23 degrees. This is called the ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ". The white line you see is called the axis.",
          },
        ],
      },
      {
        play: true,
        pieces: [
          {
            kind: "text",
            text: "Click the play button to watch Earth orbit the sun one time. As Earth travels around the sun, does the axis (white line) change at all?",
          },
        ],
      },
      {
        reveal: "orbit",
        pieces: [
          {
            kind: "text",
            text: "No, it doesn't! It points in the same direction for the entire year. Keep this in mind because it's really important.",
          },
        ],
      },
    ],
  },
  {
    id: 2,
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
            text: "A flashlight at the same height does this. Straight down is a small bright spot. Tilt it and the spot gets bigger and dimmer. An electric heater at the same distance does it too. A flat palm feels hotter than a tilted hand. Do not step closer or farther.",
          },
        ],
      },
    ],
  },
  {
    id: 3,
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
    id: 4,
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
    id: 5,
    title: "Which part",
    paragraphs: [
      {
        reveal: "june-part",
        pieces: [
          {
            kind: "text",
            text: "Click the upper part or the lower part that gets direct sunlight.",
          },
        ],
      },
      {
        reveal: "december-part",
        pieces: [
          {
            kind: "text",
            text: "Now click the other part that gets direct sunlight.",
          },
        ],
      },
      {
        reveal: "parts-done",
        pieces: [
          {
            kind: "text",
            text: "The part that leans toward the Sun gets the direct sunlight.",
          },
        ],
      },
    ],
  },
  {
    id: 6,
    title: "Longer days, more heat",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Earth's ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " does two things at once. The half leaning toward the Sun gets more direct sunlight, and it also stays in the sunlight for more hours each day.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Longer days give the ground more time to absorb heat from the Sun. Direct sunlight and longer days together make summer. The other half gets indirect sunlight and shorter days, so it absorbs less heat and has winter.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Switch between June, December, and no tilt to watch how daylight hours and heat absorbed change.",
          },
        ],
      },
    ],
  },
  {
    id: 7,
    title: "Distance is not the cause",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "The pink dot is early January. That is when Earth is closest to the Sun.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Early January is winter in the north. If closer meant hotter, the north would be in summer. It is not. The tilt causes the angle of the sunlight to be direct or indirect, which causes the seasons. If Earth had no ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ", then Earth would have no seasons.",
          },
        ],
      },
    ],
  },
  {
    id: 8,
    title: "Try the sandbox",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "The axis keeps pointing the same way. ",
          },
          {
            kind: "text",
            text: "Earth's ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " causes direct sunlight and longer days in summer, and indirect sunlight and shorter days in winter. Distance from the Sun does not make Earth's seasons.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Open the sandbox to try different axial tilts and see how sunlight would affect Earth. Try Earth with no tilt and watch the seasons go away.",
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
 * The lesson calls these the upper part and the lower part, and does not name the line.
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
 * Upper is the side toward the north pole. The lesson does not name this line.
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
