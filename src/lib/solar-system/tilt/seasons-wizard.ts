import type { FocusBeamId } from "./focus-sun-beams"
import {
  northSeasonFromDay,
  seasonBandCenterDay,
  seasonState,
  type SeasonName,
} from "./tilt-model"

export const SEASON_WIZARD_STEP_COUNT = 11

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
            text: "This is Earth, but something is wrong. Look at Earth and think about what is wrong. Then click Show the answer.",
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
        pieces: [
          {
            kind: "text",
            text: "Think first, then click Show the answer.",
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
            text: "Earth gets two types of sunlight: direct and indirect. What do you notice about the numbers between direct and indirect sunlight?",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Think first, then click Show the answer.",
          },
        ],
      },
      {
        reveal: "on-answer",
        pieces: [
          {
            kind: "text",
            text: "The numbers are bigger in the indirect sunlight diagram! The 174 for indirect sunlight means that the same amount of light is hitting a bigger area in contrast to the 100 for direct sunlight. The reason the area is bigger for indirect sunlight is because the light is hitting the ground at a slant.",
          },
        ],
      },
      {
        reveal: "on-answer",
        pieces: [
          {
            kind: "text",
            text: "On the next page, you can play with the angle to see how it affects the area the light hits! Click next to become the SUUUUUUUUN!",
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
            text: "You are the sun now! Drag the light to see how the angle affects the area's size. While doing that, think about this: the sun's light gives heat to Earth, right? So how does that heat change if the area the light hits is bigger?",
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
    id: 6,
    title: "Sunlight and the tilt",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "This is Earth in June. Take a look at the three rays of light coming from the sun and hitting Earth. Only one of the rays is indirect sunlight, so which one is it? Click the indirect sunlight ray in the diagram.",
          },
        ],
      },
      {
        reveal: "ray-found",
        pieces: [
          {
            kind: "text",
            text: "It's ray C! Do you see how ray C is spread out over a bigger area than rays A and B? That's why it's indirect sunlight!",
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
    title: "Which color",
    paragraphs: [
      {
        pieces: [
          {
            kind: "text",
            text: "Take a look at the colors in the ray of light again. Which color is the direct sunlight? Click it!",
          },
        ],
      },
      {
        reveal: "color-found",
        pieces: [
          {
            kind: "text",
            text: "It's the orange! Orange is direct sunlight and blue is indirect sunlight.",
          },
        ],
      },
      {
        reveal: "color-found",
        pieces: [
          {
            kind: "text",
            text: "But why is direct vs. indirect sunlight also a reason we have seasons when we also have ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: "? Let's learn all about that in the next step!",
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
            text: "This is what June and January would look like if Earth had no ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ". With no ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ", each place would keep the same sunlight all year. There would be no seasons. That is true at the equator, at the poles, and everywhere in between.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Are you starting to get why the ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " causes seasons now? If not, let's head to the next step to compare an ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: " of 0 degrees to 23.4 degrees",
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
            text: " goes from 0 degrees to 23.4 degrees! In June, the Northern Hemisphere leans toward the Sun and gets direct sunlight (more heat in one spot = summer), while the Southern Hemisphere gets indirect sunlight (spread-out heat = winter). In January, they trade places!",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "That's how both pieces work together: direct vs. indirect sunlight makes places warmer or cooler, and ",
          },
          { kind: "keyword", word: "axial tilt" },
          {
            kind: "text",
            text: ' makes each hemisphere switch between them over the year. In June, the Northern Hemisphere has summer and the Southern Hemisphere has winter. In January, they switch. Click next to see spring and fall! Click "Watch again" if you want to see the tilt change one more time.',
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
            text: "In June the north has summer and the south has winter. In January they switch. In March the north has spring and the south has fall. In September they switch. Earth is still tilted. In March the north pole tips toward you. In September the north pole tips away from you.",
          },
        ],
      },
      {
        pieces: [
          {
            kind: "text",
            text: "Neither pole leans toward the Sun, so the strongest orange sunlight hits the equator. Both halves of Earth get the same sunlight. In March, the Northern Hemisphere has spring and the Southern Hemisphere has fall. In September, they switch: the north has fall and the south has spring.",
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
