/**
 * Classroom scale for Walk the Solar System.
 *
 * The walking space is the distance from the Sun to the last stop. Distances
 * are mean distances (semi-major axis). Body sizes use that same scale unless
 * the teacher picks a separate Sun size.
 */

import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import { PAPER_FORMATS } from "@/lib/solar-system/scale/paper-formats"
import { formatScaleRatio } from "@/lib/solar-system/scale/scale-presets"
import {
  formatScaledDiameter,
  type ScaledDiameterUnitSystem,
} from "@/lib/solar-system/scale/scaled-diameter-format"
import type { SizeBodyKind } from "@/routes/_app/concepts/size/-data"

import {
  REAL_WORLD_SUN_PRESETS,
  sunDiameterMmForScaleMode,
} from "./-scale-math"
import type { ScaleWorksheetBody } from "../worksheets/-scale-math"

export type WalkUnitSystem = ScaledDiameterUnitSystem
export type WalkArtMode = "outline" | "full"
export type WalkPaperId = "letter" | "a4"
export type WalkSizeMode = "match" | "separate"

export type WalkSpaceId =
  | "classroom"
  | "basketball"
  | "football"
  | "soccer"
  | "track"
  | "kilometer"
  | "custom"

export type WalkLastStop =
  | "Mercury"
  | "Venus"
  | "Earth"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Uranus"
  | "Neptune"
  | "Pluto"

export type WalkSpacePreset = {
  id: WalkSpaceId
  label: string
  lengthM: number | null
}

export const WALK_SPACE_PRESETS: readonly WalkSpacePreset[] = [
  { id: "classroom", label: "Classroom", lengthM: 9 },
  { id: "basketball", label: "Basketball court", lengthM: 28 },
  { id: "football", label: "American football field", lengthM: 91.44 },
  { id: "soccer", label: "Soccer field", lengthM: 105 },
  { id: "track", label: "Track lap", lengthM: 400 },
  { id: "kilometer", label: "1 km walk", lengthM: 1000 },
  { id: "custom", label: "Custom", lengthM: null },
]

export const WALK_LAST_STOPS: readonly WalkLastStop[] = [
  "Mercury",
  "Venus",
  "Earth",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
]

export const DEFAULT_WALK_SPACE_ID: WalkSpaceId = "soccer"
export const DEFAULT_WALK_LAST_STOP: WalkLastStop = "Neptune"
export const DEFAULT_WALK_LENGTH_M = 105
export const DEFAULT_STEP_LENGTH_M = 0.6
export const SCALE_MATCH_TOLERANCE = 0.005
export const MIN_DISK_MM = 3
export const MIN_DOT_MM = 0.2

export const WALK_SUN_PRESETS = REAL_WORLD_SUN_PRESETS.filter(
  (preset) => preset.id !== "moon_one_px"
)

export type WalkBody = {
  name: string
  kind: SizeBodyKind
  diameterKm: number
  distanceKm: number
  dwarf: boolean
}

export type WalkStop = {
  name: string
  kind: SizeBodyKind
  dwarf: boolean
  stopNumber: number
  diameterKm: number
  distanceKm: number
  walkFromSunM: number
  walkFromPreviousM: number
  stepsFromPrevious: number
  sizeMm: number
}

export type WalkScaleNote = {
  matches: boolean
  distanceRatio: number
  sizeRatio: number
  sizeOverDistance: number
  text: string
  compact: string
}

export type WalkModel = {
  spaceLabel: string
  walkLengthM: number
  lastStop: WalkLastStop
  stepLengthM: number
  distanceMmPerKm: number
  sizeMmPerKm: number
  sunMm: number
  stops: WalkStop[]
  scale: WalkScaleNote
  sunReachesPastMercury: boolean
}

export function walkPaperSize(paperId: WalkPaperId): {
  widthMm: number
  heightMm: number
} {
  const format = PAPER_FORMATS[paperId]
  return { widthMm: format.widthMm, heightMm: format.heightMm }
}

export function walkBodiesFromScale(
  bodies: readonly ScaleWorksheetBody[]
): WalkBody[] {
  return bodies.flatMap((body) => {
    if (body.semiMajorAxisAu == null) return []
    return [
      {
        name: body.name,
        kind: bodyKind(body),
        diameterKm: body.diameterKm,
        distanceKm: body.semiMajorAxisAu * KM_PER_AU,
        dwarf: body.dwarf,
      },
    ]
  })
}

function bodyKind(body: ScaleWorksheetBody): SizeBodyKind {
  if (body.name === "Sun") return "star"
  if (body.dwarf) return "dwarf"
  return "planet"
}

export function resolveWalkLengthM(
  spaceId: WalkSpaceId,
  customLengthM: number
): number {
  if (spaceId === "custom") {
    return customLengthM > 0 ? customLengthM : DEFAULT_WALK_LENGTH_M
  }
  const preset = WALK_SPACE_PRESETS.find((entry) => entry.id === spaceId)
  return preset?.lengthM ?? DEFAULT_WALK_LENGTH_M
}

export function walkSpaceLabel(
  spaceId: WalkSpaceId,
  walkLengthM: number,
  system: WalkUnitSystem
): string {
  const preset = WALK_SPACE_PRESETS.find((entry) => entry.id === spaceId)
  const length = formatWalkLength(walkLengthM, system)
  if (!preset || preset.id === "custom") return `Custom space, ${length}`
  return `${preset.label}, ${length}`
}

export function sunMmForWalkPreset(mode: string): number {
  return sunDiameterMmForScaleMode(
    mode as Parameters<typeof sunDiameterMmForScaleMode>[0],
    1
  )
}

export function buildWalkModel(input: {
  bodies: readonly WalkBody[]
  spaceId: WalkSpaceId
  customLengthM: number
  lastStop: WalkLastStop
  sizeMode: WalkSizeMode
  separateSunMm: number
  stepLengthM: number
  system: WalkUnitSystem
}): WalkModel | null {
  const sun = input.bodies.find((body) => body.name === "Sun")
  const last = input.bodies.find((body) => body.name === input.lastStop)
  if (!sun || !last || !(last.distanceKm > 0) || !(sun.diameterKm > 0)) {
    return null
  }

  const walkLengthM = resolveWalkLengthM(input.spaceId, input.customLengthM)
  const walkLengthMm = walkLengthM * 1000
  const distanceMmPerKm = walkLengthMm / last.distanceKm
  const matchedSunMm = sun.diameterKm * distanceMmPerKm
  const sunMm =
    input.sizeMode === "match"
      ? matchedSunMm
      : input.separateSunMm > 0
        ? input.separateSunMm
        : matchedSunMm
  const sizeMmPerKm = sunMm / sun.diameterKm
  const stepLengthM =
    input.stepLengthM > 0 ? input.stepLengthM : DEFAULT_STEP_LENGTH_M

  const lastIndex = WALK_LAST_STOPS.indexOf(input.lastStop)
  const stopNames = ["Sun", ...WALK_LAST_STOPS.slice(0, lastIndex + 1)]
  const stops: WalkStop[] = []
  let previousWalkM = 0

  for (const name of stopNames) {
    const body = input.bodies.find((entry) => entry.name === name)
    if (!body) continue
    const walkFromSunM = (body.distanceKm / last.distanceKm) * walkLengthM
    const walkFromPreviousM = walkFromSunM - previousWalkM
    stops.push({
      name: body.name,
      kind: body.kind,
      dwarf: body.dwarf,
      stopNumber: stops.length,
      diameterKm: body.diameterKm,
      distanceKm: body.distanceKm,
      walkFromSunM,
      walkFromPreviousM,
      stepsFromPrevious: walkFromPreviousM / stepLengthM,
      sizeMm: body.diameterKm * sizeMmPerKm,
    })
    previousWalkM = walkFromSunM
  }

  const mercury = stops.find((stop) => stop.name === "Mercury")
  const sunReachesPastMercury =
    mercury != null && sunMm / 2 > mercury.walkFromSunM * 1000

  return {
    spaceLabel: walkSpaceLabel(input.spaceId, walkLengthM, input.system),
    walkLengthM,
    lastStop: input.lastStop,
    stepLengthM,
    distanceMmPerKm,
    sizeMmPerKm,
    sunMm,
    stops,
    scale: walkScaleNote(distanceMmPerKm, sizeMmPerKm),
    sunReachesPastMercury,
  }
}

export function scalesMatch(
  distanceMmPerKm: number,
  sizeMmPerKm: number
): boolean {
  if (!(distanceMmPerKm > 0) || !(sizeMmPerKm > 0)) return false
  return (
    Math.abs(sizeMmPerKm - distanceMmPerKm) / distanceMmPerKm <
    SCALE_MATCH_TOLERANCE
  )
}

export function walkScaleNote(
  distanceMmPerKm: number,
  sizeMmPerKm: number
): WalkScaleNote {
  const distanceRatio = ratioFromMmPerKm(distanceMmPerKm)
  const sizeRatio = ratioFromMmPerKm(sizeMmPerKm)
  const sizeOverDistance =
    distanceMmPerKm > 0 ? sizeMmPerKm / distanceMmPerKm : Number.NaN
  const matches = scalesMatch(distanceMmPerKm, sizeMmPerKm)
  const distanceText = formatScaleRatio(distanceRatio)
  const sizeText = formatScaleRatio(sizeRatio)

  if (matches) {
    return {
      matches,
      distanceRatio,
      sizeRatio,
      sizeOverDistance,
      text: `Sizes and distances use the same scale: ${distanceText}.`,
      compact: `Same scale ${distanceText}`,
    }
  }

  const factor = formatFactor(sizeOverDistance)
  const comparison =
    sizeOverDistance > 1
      ? `Bodies are drawn ${factor} times larger than the walking scale.`
      : `Bodies are drawn ${factor} times smaller than the walking scale.`

  return {
    matches,
    distanceRatio,
    sizeRatio,
    sizeOverDistance,
    text: `Sizes and distances are NOT at the same scale. Distances: ${distanceText}. Sizes: ${sizeText}. ${comparison}`,
    compact: `NOT same scale. Dist. ${distanceText}. Size ${sizeText}.`,
  }
}

function ratioFromMmPerKm(mmPerKm: number): number {
  if (!(mmPerKm > 0)) return Number.NaN
  return 1_000_000 / mmPerKm
}

function formatFactor(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "—"
  const shown = value >= 1 ? value : 1 / value
  const digits = shown >= 10 ? 0 : shown >= 2 ? 1 : 2
  return shown.toLocaleString("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  })
}

export function formatWalkLength(
  meters: number,
  system: WalkUnitSystem
): string {
  if (!Number.isFinite(meters) || meters < 0) return "—"
  if (system === "metric") {
    if (meters >= 1000) {
      return `${formatNumber(meters / 1000, meters % 1000 === 0 ? 0 : 2)} km`
    }
    if (meters >= 10) return `${formatNumber(meters, meters >= 100 ? 1 : 2)} m`
    if (meters >= 1) return `${formatNumber(meters, 2)} m`
    return `${formatNumber(meters * 100, 1)} cm`
  }
  const feet = meters / 0.3048
  if (feet >= 5280) return `${formatNumber(feet / 5280, 2)} mi`
  if (feet >= 30) return `${formatNumber(feet / 3, 1)} yd`
  if (feet >= 1) return `${formatNumber(feet, 1)} ft`
  return `${formatNumber(feet * 12, 1)} in`
}

export function formatWalkSize(mm: number, system: WalkUnitSystem): string {
  const formatted = formatScaledDiameter(mm, system)
  if (formatted.display === "—") return "—"
  return `${formatted.display} ${formatted.unit}`
}

export function formatRealDistance(km: number, system: WalkUnitSystem): string {
  if (!Number.isFinite(km) || km < 0) return "—"
  if (km === 0) return system === "metric" ? "0 km" : "0 mi"
  if (system === "metric") {
    if (km >= 1_000_000) {
      return `${formatNumber(km / 1_000_000, 2)} million km`
    }
    return `${formatNumber(km, 0)} km`
  }
  const miles = km / 1.609344
  if (miles >= 1_000_000) {
    return `${formatNumber(miles / 1_000_000, 2)} million mi`
  }
  return `${formatNumber(miles, 0)} mi`
}

export function formatRealDiameter(km: number, system: WalkUnitSystem): string {
  if (!Number.isFinite(km) || km < 0) return "—"
  if (system === "metric") return `${formatNumber(km, 0)} km`
  return `${formatNumber(km / 1.609344, 0)} mi`
}

export function formatSteps(steps: number): string {
  if (!Number.isFinite(steps) || steps < 0) return "—"
  if (steps === 0) return "0"
  if (steps < 10) return formatNumber(steps, 1)
  return formatNumber(Math.round(steps), 0)
}

export function formatNumber(value: number, digits: number): string {
  return value.toLocaleString("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  })
}

export function metersFromInput(value: number, system: WalkUnitSystem): number {
  if (!(value > 0)) return Number.NaN
  return system === "metric" ? value : value * 0.3048
}

export function inputFromMeters(
  meters: number,
  system: WalkUnitSystem
): number {
  return system === "metric" ? meters : meters / 0.3048
}

export const WALK_LENGTH_UNIT: Record<WalkUnitSystem, string> = {
  metric: "m",
  imperial: "ft",
}
