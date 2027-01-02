import type { FocusBeamId } from "./focus-sun-beams"
import {
  northSeasonFromDay,
  seasonBandCenterDay,
  seasonState,
  type SeasonName,
} from "./tilt-model"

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

export const SEASON_WORDS = ["spring", "summer", "fall", "winter"] as const

export type SeasonWord = (typeof SEASON_WORDS)[number]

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
