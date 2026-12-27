import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import type {
  CatalogBody,
  SizeBodyKind,
  SolarSystemJson,
} from "@/routes/_app/concepts/size/-data"

/**
 * Teaching year. 364 days puts the equinoxes and solstices on whole days:
 * March 79, June 170, September 261, December 352.
 */
export const TILT_YEAR_DAYS = 364
export const MARCH_EQUINOX_DAY = 79
export const JUNE_SOLSTICE_DAY = 170
export const SEPTEMBER_EQUINOX_DAY = 261
export const DECEMBER_SOLSTICE_DAY = 352
/** Early January in this 364-day year. Northern winter on Earth. */
export const PERIHELION_DAY = 4
export const DEFAULT_TILT_DAY = JUNE_SOLSTICE_DAY

export const TILT_SLIDER_MIN = 0
export const TILT_SLIDER_MAX = 180

export type TiltBodyKind = "planet" | "dwarf" | "moon"
export type TiltSort = "tilt" | "sun"
export type TiltClass = "upright" | "earthlike" | "sideways" | "upsideDown"
export type SeasonName = "spring" | "summer" | "autumn" | "winter"
export type PoleTowardSun = "north" | "south" | "neither"

/** Catalog id → custom tilt in whole degrees. Missing ids use the real angle. */
export type TiltOverrides = Record<string, number>

export type TiltBody = {
  catalogId: string
  name: string
  kind: TiltBodyKind
  /** Catalog obliquity in degrees. */
  obliquityDeg: number
  /**
   * Tilt already baked into the picture.
   * Every drawing stands upright, so this is 0.
   */
  artTiltDeg: number
  /** AU from the Sun. A moon uses its parent's distance. */
  sunDistanceAu: number
  /** Planet or dwarf planet this moon orbits. Null for planets and dwarf planets. */
  parentName: string | null
  diskSrc: string
}

export type SeasonState = {
  dayOfYear: number
  /** Degrees from the March equinox, 0 to 360. */
  lambdaDeg: number
  /** Latitude where the Sun is overhead. Positive is north. */
  subsolarLatitudeDeg: number
  northSeason: SeasonName | null
  southSeason: SeasonName | null
  poleTowardSun: PoleTowardSun
  /** True near early January, when Earth is closest to the Sun. */
  nearPerihelion: boolean
}

function finiteNumber(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null
  return value
}

function diskKind(kind: TiltBodyKind): SizeBodyKind {
  if (kind === "dwarf") return "dwarf"
  if (kind === "moon") return "moon"
  return "planet"
}

/** How far the axis is from straight up, in degrees. 0 and 180 are both upright. */
export function fromUprightDeg(obliquityDeg: number): number {
  return Math.min(obliquityDeg, 180 - obliquityDeg)
}

/** Picture rotation so the drawing's north lines up with the axis on screen. */
export function diskRotationDeg(
  shownTiltDeg: number,
  artTiltDeg: number
): number {
  return shownTiltDeg - artTiltDeg
}

/**
 * Clockwise degrees from straight up, clamped to the slider.
 * The left half snaps to 0° above the middle and 180° below it.
 */
export function tiltDegFromPointer(dx: number, dy: number): number {
  if (dx === 0 && dy === 0) return TILT_SLIDER_MIN
  const clockwise = (Math.atan2(dx, -dy) * 180) / Math.PI
  const normalized = ((clockwise % 360) + 360) % 360
  if (normalized <= TILT_SLIDER_MAX) return Math.round(normalized)
  return normalized <= 270 ? TILT_SLIDER_MAX : TILT_SLIDER_MIN
}

export function classifyTilt(obliquityDeg: number): TiltClass {
  const fromUpright = fromUprightDeg(obliquityDeg)
  const retrograde = obliquityDeg > 90
  if (fromUpright < 10 && retrograde) return "upsideDown"
  if (fromUpright < 10) return "upright"
  if (fromUpright < 45 && !retrograde) return "earthlike"
  return "sideways"
}

/**
 * Pluto is far enough past upright to say it spins the other way.
 * Uranus is only a little past 90, so the lesson calls it "on its side."
 */
export function mentionsRetrogradeSpin(obliquityDeg: number): boolean {
  return obliquityDeg > 90 && fromUprightDeg(obliquityDeg) < 75
}

/** Below this, the tilt does not make seasons a student would notice. */
export function seasonsFromTilt(obliquityDeg: number): boolean {
  return fromUprightDeg(obliquityDeg) >= 1
}

export function orbitAngleFromMarchEquinoxDeg(dayOfYear: number): number {
  const day = ((dayOfYear - 1) % TILT_YEAR_DAYS) + 1
  let lambda = ((day - MARCH_EQUINOX_DAY) / TILT_YEAR_DAYS) * 360
  lambda = ((lambda % 360) + 360) % 360
  return lambda
}

export function subsolarLatitudeDeg(
  obliquityDeg: number,
  lambdaDeg: number
): number {
  const tilt = (obliquityDeg * Math.PI) / 180
  const lambda = (lambdaDeg * Math.PI) / 180
  const sine = Math.sin(tilt) * Math.sin(lambda)
  const clamped = Math.min(1, Math.max(-1, sine))
  return (Math.asin(clamped) * 180) / Math.PI
}

function seasonFromLambda(lambdaDeg: number): SeasonName {
  if (lambdaDeg < 90) return "spring"
  if (lambdaDeg < 180) return "summer"
  if (lambdaDeg < 270) return "autumn"
  return "winter"
}

/** Half a season on the 364-day teaching year. Also 45° of orbit. */
export const SEASON_BAND_HALF_DAYS = TILT_YEAR_DAYS / 8

const OPPOSITE_SEASON: Record<SeasonName, SeasonName> = {
  spring: "autumn",
  summer: "winter",
  autumn: "spring",
  winter: "summer",
}

/** Southern season is always the opposite of the northern season. */
export function oppositeSeason(band: SeasonName): SeasonName {
  return OPPOSITE_SEASON[band]
}

/**
 * Northern season band for a teaching-year day.
 * Each band is centered on its quarter day. South is always the opposite.
 */
export function northSeasonFromDay(dayOfYear: number): SeasonName {
  const lambda = orbitAngleFromMarchEquinoxDeg(dayOfYear)
  const shifted = (lambda + 45) % 360
  return seasonFromLambda(shifted)
}

/** Quarter day at the middle of a northern season band. */
export function seasonBandCenterDay(band: SeasonName): number {
  if (band === "spring") return MARCH_EQUINOX_DAY
  if (band === "summer") return JUNE_SOLSTICE_DAY
  if (band === "autumn") return SEPTEMBER_EQUINOX_DAY
  return DECEMBER_SOLSTICE_DAY
}

export function seasonBandStartDay(band: SeasonName): number {
  return wrapTeachingDay(seasonBandCenterDay(band) - SEASON_BAND_HALF_DAYS)
}

export function seasonBandEndDay(band: SeasonName): number {
  return wrapTeachingDay(seasonBandCenterDay(band) + SEASON_BAND_HALF_DAYS)
}

function wrapTeachingDay(dayOfYear: number): number {
  let day = dayOfYear
  while (day > TILT_YEAR_DAYS) day -= TILT_YEAR_DAYS
  while (day < 1) day += TILT_YEAR_DAYS
  return day
}

function seasonBandSpanDays(band: SeasonName): number {
  const start = seasonBandStartDay(band)
  const end = seasonBandEndDay(band)
  return end > start ? end - start : TILT_YEAR_DAYS - start + end
}

/** Day halfway through a northern season band, wrapping across the year end. */
export function seasonBandMidDay(band: SeasonName): number {
  return wrapTeachingDay(
    seasonBandStartDay(band) + seasonBandSpanDays(band) / 2
  )
}

export const SEASON_ORBIT_BANDS: readonly SeasonName[] = [
  "spring",
  "summer",
  "autumn",
  "winter",
]

/**
 * Teaching-year month lengths with day 1 as January 1.
 * February has 28 days, so December ends on day 364.
 */
const TEACHING_MONTH_LENGTHS = [
  31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 30,
] as const

export const TEACHING_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const

export type TeachingMonthName = (typeof TEACHING_MONTH_NAMES)[number]

export type TeachingMonthLabel = {
  name: TeachingMonthName
  /** Middle day of the month on the teaching year. */
  day: number
}

/** Month names placed at the middle of each teaching-year month. */
export function teachingMonthLabels(): TeachingMonthLabel[] {
  const labels: TeachingMonthLabel[] = []
  let start = 1
  for (let i = 0; i < TEACHING_MONTH_NAMES.length; i += 1) {
    const length = TEACHING_MONTH_LENGTHS[i] ?? 30
    labels.push({
      name: TEACHING_MONTH_NAMES[i] ?? "January",
      day: start + (length - 1) / 2,
    })
    start += length
  }
  return labels
}

/** Points along one season band of the seasons orbit ellipse. */
export function orbitArcPoints(
  startDay: number,
  endDay: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sampleCount = 28
): Array<{ x: number; y: number }> {
  const span =
    endDay > startDay ? endDay - startDay : TILT_YEAR_DAYS - startDay + endDay
  const points: Array<{ x: number; y: number }> = []
  const samples = Math.max(2, sampleCount)
  for (let i = 0; i <= samples; i += 1) {
    const day = wrapTeachingDay(startDay + (span * i) / samples)
    points.push(orbitPoint(day, cx, cy, rx, ry))
  }
  return points
}

function circularDayDistance(a: number, b: number): number {
  const raw = Math.abs(a - b) % TILT_YEAR_DAYS
  return Math.min(raw, TILT_YEAR_DAYS - raw)
}

export function seasonState(input: {
  dayOfYear: number
  obliquityDeg: number
}): SeasonState {
  const lambdaDeg = orbitAngleFromMarchEquinoxDeg(input.dayOfYear)
  const subsolar = subsolarLatitudeDeg(input.obliquityDeg, lambdaDeg)
  const hasSeasons = seasonsFromTilt(input.obliquityDeg)
  const northSeason = hasSeasons ? seasonFromLambda(lambdaDeg) : null
  let poleTowardSun: PoleTowardSun = "neither"
  if (hasSeasons && subsolar >= 1) poleTowardSun = "north"
  else if (hasSeasons && subsolar <= -1) poleTowardSun = "south"
  return {
    dayOfYear: input.dayOfYear,
    lambdaDeg,
    subsolarLatitudeDeg: subsolar,
    northSeason,
    southSeason: northSeason ? OPPOSITE_SEASON[northSeason] : null,
    poleTowardSun,
    nearPerihelion: circularDayDistance(input.dayOfYear, PERIHELION_DAY) <= 10,
  }
}

function pushTiltBodies(
  out: TiltBody[],
  bodies: CatalogBody[],
  kind: TiltBodyKind,
  sunDistanceById: ReadonlyMap<string, number>,
  hostNames: ReadonlyMap<string, string>
) {
  for (const body of bodies) {
    const obliquityDeg = finiteNumber(body.physical?.obliquity_deg ?? null)
    if (obliquityDeg == null) continue
    const ownAu = finiteNumber(body.elements?.a_au ?? null)
    const parentAu =
      kind === "moon" ? sunDistanceById.get(body.parent_id ?? "") : undefined
    const sunDistanceAu = parentAu ?? ownAu ?? Number.POSITIVE_INFINITY
    out.push({
      catalogId: body.id,
      name: body.name,
      kind,
      obliquityDeg,
      artTiltDeg: 0,
      sunDistanceAu,
      parentName:
        kind === "moon" ? (hostNames.get(body.parent_id ?? "") ?? null) : null,
      diskSrc: bodyDiskSrc(body.name, diskKind(kind)),
    })
  }
}

/** Planets, dwarf planets, and moons that have a tilt angle in the catalog. */
export function collectTiltBodies(data: SolarSystemJson): TiltBody[] {
  const planets = data.categories.planets ?? []
  const dwarfs = data.categories.dwarf_planets ?? []
  const moons = data.categories.moons ?? []
  const sunDistanceById = new Map<string, number>()
  const hostNames = new Map<string, string>()
  for (const host of [...planets, ...dwarfs]) {
    hostNames.set(host.id, host.name)
    const au = finiteNumber(host.elements?.a_au ?? null)
    if (au != null) sunDistanceById.set(host.id, au)
  }

  const bodies: TiltBody[] = []
  pushTiltBodies(bodies, planets, "planet", sunDistanceById, hostNames)
  pushTiltBodies(bodies, dwarfs, "dwarf", sunDistanceById, hostNames)
  pushTiltBodies(bodies, moons, "moon", sunDistanceById, hostNames)
  return bodies
}

export function resolveTiltBodyId(
  bodies: readonly TiltBody[],
  bodyId: string | undefined
): string | null {
  if (bodyId && bodies.some((body) => body.catalogId === bodyId)) return bodyId
  if (bodies.some((body) => body.catalogId === EARTH_CATALOG_ID)) {
    return EARTH_CATALOG_ID
  }
  return bodies[0]?.catalogId ?? null
}

export function shownTiltDeg(
  obliquityDeg: number,
  override: number | undefined
): number {
  return override ?? obliquityDeg
}

/** Slider position. A real angle snaps to the nearest degree until the student moves it. */
export function sliderTiltDeg(
  obliquityDeg: number,
  override: number | undefined
): number {
  if (override != null) return override
  return Math.round(obliquityDeg)
}

/** Drop the override when the slider sits on the rounded real angle. */
export function overrideForSlider(
  obliquityDeg: number,
  sliderDeg: number
): number | undefined {
  const rounded = Math.round(sliderDeg)
  if (rounded < TILT_SLIDER_MIN || rounded > TILT_SLIDER_MAX) return undefined
  if (rounded === Math.round(obliquityDeg)) return undefined
  return rounded
}

export function parseTiltOverrides(value: string): TiltOverrides {
  const out: TiltOverrides = {}
  for (const part of value.split(",")) {
    const [idRaw, degRaw] = part.split(":")
    const id = idRaw?.trim() ?? ""
    if (!/^\d+$/.test(id)) continue
    const deg = Number(degRaw)
    if (!Number.isFinite(deg)) continue
    const rounded = Math.round(deg)
    if (rounded < TILT_SLIDER_MIN || rounded > TILT_SLIDER_MAX) continue
    out[id] = rounded
  }
  return out
}

export function serializeTiltOverrides(overrides: TiltOverrides): string {
  return Object.keys(overrides)
    .sort()
    .map((id) => `${id}:${overrides[id]}`)
    .join(",")
}

export function sortTiltBodies(
  bodies: readonly TiltBody[],
  sort: TiltSort,
  overrides: TiltOverrides
): TiltBody[] {
  return [...bodies].sort((a, b) => {
    if (sort === "sun") {
      const distance = a.sunDistanceAu - b.sunDistanceAu
      if (distance !== 0) return distance
      return a.name.localeCompare(b.name)
    }
    const tilt =
      shownTiltDeg(a.obliquityDeg, overrides[a.catalogId]) -
      shownTiltDeg(b.obliquityDeg, overrides[b.catalogId])
    if (tilt !== 0) return tilt
    return a.name.localeCompare(b.name)
  })
}

export function tiltKindLabel(body: TiltBody): string {
  if (body.kind === "planet") return "Planet"
  if (body.kind === "dwarf") return "Dwarf planet"
  if (body.parentName) return `Moon of ${body.parentName}`
  return "Moon"
}

/**
 * Night on the face turned toward the viewer.
 * March sits at the near side of the orbit (bottom), so that face is night.
 * September sits at the far side (top), so that face is all day.
 * June and December stay half lit, bright toward the Sun.
 */
export function earthFacingNightShade(lambdaDeg: number): string {
  const wrapped = ((lambdaDeg % 360) + 360) % 360
  const lambda = (wrapped * Math.PI) / 180
  const lit = Math.min(1, Math.max(0, (1 - Math.cos(lambda)) / 2))
  /**
   * June is on the right, so the Sun is on Earth's left.
   * Use the wrapped angle, not sin, so September stays the day face.
   */
  const sunOnRight = wrapped === 0 || wrapped >= 180
  const night = "rgba(2,6,23,0.72)"
  const band = 8
  /** Terminator center travels across the disk, so night starts as soon as Earth leaves September. */
  const mid = (sunOnRight ? 1 - lit : lit) * 100
  const from = Math.round(mid - band / 2)
  const to = Math.round(mid + band / 2)
  if (sunOnRight) {
    return `linear-gradient(90deg, ${night} ${from}%, transparent ${to}%)`
  }
  return `linear-gradient(90deg, transparent ${from}%, ${night} ${to}%)`
}

/**
 * Close-up from the side, with the Sun on one edge.
 * The day/night line goes through the center. At 0° it sits on the axis.
 */
export function focusNightShade(sunOnRight: boolean): string {
  const night = "rgba(2,6,23,0.72)"
  if (sunOnRight) {
    return `linear-gradient(90deg, ${night} 46%, transparent 54%)`
  }
  return `linear-gradient(90deg, transparent 46%, ${night} 54%)`
}

/**
 * Orbit position for the seasons diagram.
 * March is at the bottom. June (north toward the Sun) is on the right.
 * The year advances counterclockwise.
 */
export function orbitPoint(
  dayOfYear: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): { x: number; y: number } {
  const lambda = (orbitAngleFromMarchEquinoxDeg(dayOfYear) * Math.PI) / 180
  return {
    x: cx + Math.sin(lambda) * rx,
    y: cy + Math.cos(lambda) * ry,
  }
}

/** Day of year for a pointer on the foreshortened orbit. */
export function dayFromOrbitPointer(
  px: number,
  py: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): number {
  if (rx === 0 || ry === 0) return DEFAULT_TILT_DAY
  const sinLambda = (px - cx) / rx
  const cosLambda = (py - cy) / ry
  let lambda = (Math.atan2(sinLambda, cosLambda) * 180) / Math.PI
  if (lambda < 0) lambda += 360
  let day = MARCH_EQUINOX_DAY + (lambda / 360) * TILT_YEAR_DAYS
  day = ((day - 1) % TILT_YEAR_DAYS) + 1
  if (day < 1) day += TILT_YEAR_DAYS
  return day
}
