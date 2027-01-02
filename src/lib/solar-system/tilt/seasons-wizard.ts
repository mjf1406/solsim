import type { FocusBeamId } from "./focus-sun-beams"
import {
  northSeasonFromDay,
  seasonBandCenterDay,
  seasonState,
  type SeasonName,
} from "./tilt-model"

export const SEASON_WIZARD_STEP_COUNT = 19

export const SEASON_PART_TRY_AGAIN = "Try again. There are only two choices."

export const SEASON_COLOR_TRY_AGAIN = "Try again."

/**
 * June close-up, top to bottom.
 * A is north, the only direct ray. C is south, the long indirect patch.
 */
export function juneRayLetter(id: FocusBeamId): "A" | "B" | "C" {
  if (id === "north") return "A"
  if (id === "equator") return "B"
  return "C"
}

/** June only. The longest patch, the indirect ray students click. */
export const JUNE_INDIRECT_RAY_ID: FocusBeamId = "south"

export type SeasonSunlightPart = "upper" | "lower"

/** June click, then the December click, then the short confirmation. */
export type SeasonPartPhase = "june" | "december" | "done"

export const SEASON_WORDS = ["spring", "summer", "fall", "winter"] as const

export type SeasonWord = (typeof SEASON_WORDS)[number]

export type SeasonWizardPiece =
  | { kind: "text"; text: string }
  | { kind: "keyword"; word: "axial tilt" }

export type SeasonWizardParagraph = {
  pieces: SeasonWizardPiece[]
  /**
   * on-answer: steps 1, 3, and 4, after the answer button.
   * ray-found: step 6, after the indirect ray is clicked.
   * june-part / december-part / parts-done: step 7, one line at a time.
   * color-found: step 8, after the direct color is clicked.
   */
  reveal?:
    | "on-answer"
    | "ray-found"
    | "june-part"
    | "december-part"
    | "parts-done"
    | "color-found"
}

export type SeasonWizardStep = {
  id: number
  title: string
  paragraphs: SeasonWizardParagraph[]
  /** Shown one at a time when the student asks. */
  hints?: string[]
}

const STEPS: SeasonWizardStep[] = [
  {
    id: 1,
    title: "There's something not right about the Earth above",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Look at Earth. What is not right? Think first. Then click Show the answer.",
          },
        ],
      },
      {
        reveal: "on-answer",
        pieces: [
          {
            kind: "text",
            text: "This diagram shows Earth with no tilt. Earth is actually tilted. Click Next to see what that means.",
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
            text: "Earth's ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " is about 23.4 degrees. That tilt is why Earth has seasons.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "The white line across Earth is the equator. The white line through Earth is the axis.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Sunlight can hit Earth straight on or at a slant. That is true even with no tilt. Click Next to see it.",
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
            text: "Why are there different colors in the ray of light? Think first. Then click Show the answer.",
          },
        ],
      },
      {
        reveal: "on-answer",
        pieces: [
          {
            kind: "text",
            text: "Earth gets two kinds of sunlight. Click Next to learn about them.",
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
            text: "Earth gets direct sunlight and indirect sunlight. What do you notice about the two numbers? Think first. Then click Show the answer.",
          },
        ],
      },
      {
        reveal: "on-answer",
        pieces: [
          {
            kind: "text",
            text: "The indirect sunlight number is bigger. The same light is spread over a bigger area because it hits the ground at a slant. Click Next to change the angle.",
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
            text: "Drag the light. Watch how the angle changes the size of the lit area.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "The Sun's light brings heat. What happens to that heat if the light spreads over a bigger area?",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Try this with a flashlight. Shine it straight down, then tilt it.",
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
            text: "This is Earth in June. Three rays hit Earth. Only one is indirect sunlight. Click that ray.",
          },
        ],
      },
      {
        reveal: "ray-found",
        pieces: [
          {
            kind: "text",
            text: "Ray C is indirect sunlight. It spreads over a bigger area than rays A and B.",
          },
        ],
      },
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
            text: "Which hemisphere gets direct sunlight? Click it.",
          },
        ],
      },
      {
        reveal: "december-part",
        pieces: [
          {
            kind: "text",
            text: "Which hemisphere gets direct sunlight? Click it.",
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
    title: "Which color",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Which color is the direct sunlight? Click it.",
          },
        ],
      },
      {
        reveal: "color-found",
        pieces: [
          {
            kind: "text",
            text: "Orange is direct sunlight. Blue is indirect sunlight.",
          },
        ],
      },
      {
        reveal: "color-found",
        pieces: [
          {
            kind: "text",
            text: "The ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " and these two kinds of sunlight work together. Click Next to see how.",
          },
        ],
      },
    ],
  },
  {
    id: 9,
    title: "June and January",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "This is June and January if Earth had no ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ".",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Each place would get the same sunlight all year. There would be no seasons. That is true at the equator, at the poles, and everywhere in between.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Click Next to compare a tilt of 0 degrees with 23.4 degrees.",
          },
        ],
      },
    ],
  },
  {
    id: 10,
    title: "Why we have seasons",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Watch the orange and blue sunlight shift as Earth's ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " grows from 0 degrees to 23.4 degrees.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "In June, the Northern Hemisphere leans toward the Sun. It gets direct sunlight and has summer. The Southern Hemisphere gets indirect sunlight and has winter. In January, they switch.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Direct sunlight puts more heat in one spot. Indirect sunlight spreads that heat over a bigger area, so each spot gets less heat. Earth's ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " makes each hemisphere switch between them during the year.",
          },
        ],
      },
    ],
  },
  {
    id: 11,
    title: "March and September",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Earth is still tilted. In March the north pole tips toward you. In September it tips away from you.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Neither pole leans toward the Sun. The strongest sunlight hits the equator. Both halves of Earth get the same sunlight.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "In March, the Northern Hemisphere has spring and the Southern Hemisphere has fall. In September, they switch.",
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

/** Student-facing season word. The model stores autumn; the lesson says fall. */
export function seasonWord(name: SeasonName): SeasonWord {
  return name === "autumn" ? "fall" : name
}

export function northSeasonWord(
  dayOfYear: number,
  obliquityDeg: number
): SeasonWord | null {
  const state = seasonState({ dayOfYear, obliquityDeg })
  return state.northSeason ? seasonWord(state.northSeason) : null
}

export function southSeasonWord(
  dayOfYear: number,
  obliquityDeg: number
): SeasonWord | null {
  const state = seasonState({ dayOfYear, obliquityDeg })
  return state.southSeason ? seasonWord(state.southSeason) : null
}

export type HemisphereSunlightLabel =
  | "direct sunlight"
  | "indirect sunlight"
  | "same sunlight"

/** Direct when that hemisphere leans toward the Sun; same sunlight at the equinoxes. */
export function hemisphereSunlightLabel(
  dayOfYear: number,
  obliquityDeg: number,
  hemisphere: "north" | "south"
): HemisphereSunlightLabel {
  const state = seasonState({ dayOfYear, obliquityDeg })
  if (!state.northSeason || state.poleTowardSun === "neither") {
    return "same sunlight"
  }
  return state.poleTowardSun === hemisphere
    ? "direct sunlight"
    : "indirect sunlight"
}

export type HemisphereSeasonLines = {
  hemisphere: "Northern Hemisphere" | "Southern Hemisphere"
  sunlight: HemisphereSunlightLabel
  season: string
}

/** Student-facing season name with a capital letter. */
export function capitalizeSeasonWord(word: SeasonWord): string {
  return `${word.slice(0, 1).toUpperCase()}${word.slice(1)}`
}

/** Three-line label for one hemisphere on a given teaching-year day. */
export function hemisphereSeasonLines(
  dayOfYear: number,
  obliquityDeg: number,
  hemisphere: "north" | "south"
): HemisphereSeasonLines | null {
  const season =
    hemisphere === "north"
      ? northSeasonWord(dayOfYear, obliquityDeg)
      : southSeasonWord(dayOfYear, obliquityDeg)
  if (!season) return null
  return {
    hemisphere:
      hemisphere === "north" ? "Northern Hemisphere" : "Southern Hemisphere",
    sunlight: hemisphereSunlightLabel(dayOfYear, obliquityDeg, hemisphere),
    season: capitalizeSeasonWord(season),
  }
}

/**
 * Orbit labels stay constant through a season band and match the quarter
 * day at the center of that band.
 */
export function orbitHemisphereSeasonLines(
  dayOfYear: number,
  obliquityDeg: number,
  hemisphere: "north" | "south"
): HemisphereSeasonLines | null {
  return hemisphereSeasonLines(
    seasonBandCenterDay(northSeasonFromDay(dayOfYear)),
    obliquityDeg,
    hemisphere
  )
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
