/** Teaching synodic month. Day 0 is new moon. Day 30 wraps back to day 0. */
export const SYNODIC_TEACHING_DAYS = 30

export const NEW_MOON_DAY = 0

export const MOON_PHASE_COUNT = 8

export const MOON_PHASE_IDS = [
  "new",
  "waxing-crescent",
  "first-quarter",
  "waxing-gibbous",
  "full",
  "waning-gibbous",
  "third-quarter",
  "waning-crescent",
] as const

export type MoonPhaseId = (typeof MOON_PHASE_IDS)[number]

export type MoonPhase = {
  id: MoonPhaseId
  name: string
  /** Phase angle in degrees. 0 is new, 90 is first quarter, 180 is full. */
  angleDeg: number
  /** Day of the 30-day teaching month. */
  day: number
}

export const MOON_PHASES: readonly MoonPhase[] = [
  { id: "new", name: "New Moon", angleDeg: 0, day: 0 },
  { id: "waxing-crescent", name: "Waxing Crescent", angleDeg: 45, day: 3.75 },
  { id: "first-quarter", name: "First Quarter", angleDeg: 90, day: 7.5 },
  { id: "waxing-gibbous", name: "Waxing Gibbous", angleDeg: 135, day: 11.25 },
  { id: "full", name: "Full Moon", angleDeg: 180, day: 15 },
  { id: "waning-gibbous", name: "Waning Gibbous", angleDeg: 225, day: 18.75 },
  { id: "third-quarter", name: "Third Quarter", angleDeg: 270, day: 22.5 },
  { id: "waning-crescent", name: "Waning Crescent", angleDeg: 315, day: 26.25 },
]

export type MoonLitSide = "none" | "right" | "left" | "full"

export type MoonHemisphere = "north" | "south"

export type MoonSkyView = "both" | "north" | "south"

export type MoonPoint = {
  x: number
  y: number
}

const TWO_PI = Math.PI * 2

export function wrapMoonDay(day: number): number {
  if (!Number.isFinite(day)) return NEW_MOON_DAY
  const wrapped = day % SYNODIC_TEACHING_DAYS
  return wrapped < 0 ? wrapped + SYNODIC_TEACHING_DAYS : wrapped
}

export function wrapPhaseAngleDeg(angleDeg: number): number {
  if (!Number.isFinite(angleDeg)) return 0
  const wrapped = angleDeg % 360
  return wrapped < 0 ? wrapped + 360 : wrapped
}

/** 0° at new moon, 180° at full moon. */
export function phaseAngleFromDay(day: number): number {
  return (wrapMoonDay(day) / SYNODIC_TEACHING_DAYS) * 360
}

/**
 * Earth spin for the north-pole orbit view.
 * One teaching day is one solar rotation. Negative CSS degrees turn
 * Earth counterclockwise, matching the Moon's counterclockwise orbit.
 */
export function earthSpinDegFromDay(day: number): number {
  const deg = (wrapMoonDay(day) * 360) % 360
  return deg === 0 ? 0 : -deg
}

export function dayFromPhaseAngle(angleDeg: number): number {
  return (wrapPhaseAngleDeg(angleDeg) / 360) * SYNODIC_TEACHING_DAYS
}

export function moonPhaseById(id: MoonPhaseId): MoonPhase {
  return MOON_PHASES.find((phase) => phase.id === id) ?? MOON_PHASES[0]!
}

export function moonPhaseIndexFromDay(day: number): number {
  const wrapped = wrapMoonDay(day)
  return (
    Math.round((wrapped / SYNODIC_TEACHING_DAYS) * MOON_PHASE_COUNT) %
    MOON_PHASE_COUNT
  )
}

export function moonPhaseFromDay(day: number): MoonPhase {
  return MOON_PHASES[moonPhaseIndexFromDay(day)]!
}

export function moonPhaseFromAngle(angleDeg: number): MoonPhase {
  return moonPhaseFromDay(dayFromPhaseAngle(angleDeg))
}

/** Fraction of the Earth-facing disk that is lit. 0 at new, 1 at full. */
export function illuminatedFraction(angleDeg: number): number {
  const rad = (wrapPhaseAngleDeg(angleDeg) * Math.PI) / 180
  return (1 - Math.cos(rad)) / 2
}

export function isWaxing(angleDeg: number): boolean {
  const angle = wrapPhaseAngleDeg(angleDeg)
  return angle > 0 && angle < 180
}

export function isWaning(angleDeg: number): boolean {
  return wrapPhaseAngleDeg(angleDeg) > 180
}

/** Waxing or waning for the From Earth card. New Moon and Full Moon have neither. */
export function moonWaxingWaningLabel(
  angleDeg: number
): "Waxing" | "Waning" | null {
  if (isWaxing(angleDeg)) return "Waxing"
  if (isWaning(angleDeg)) return "Waning"
  return null
}

/**
 * Southern Earth view is the Northern view rotated 180°.
 * That inverts the Moon and lights the opposite side, so angle θ
 * in the south draws like 360 − θ in the north.
 */
export function earthViewAngleForHemisphere(
  angleDeg: number,
  hemisphere: MoonHemisphere = "north"
): number {
  const angle = wrapPhaseAngleDeg(angleDeg)
  return hemisphere === "south" ? wrapPhaseAngleDeg(360 - angle) : angle
}

/**
 * Earth-view lit side. Northern waxing lights the right.
 * Southern waxing lights the left.
 */
export function earthViewLitSide(
  angleDeg: number,
  hemisphere: MoonHemisphere = "north"
): MoonLitSide {
  const angle = earthViewAngleForHemisphere(angleDeg, hemisphere)
  if (angle < 1 || angle > 359) return "none"
  if (Math.abs(angle - 180) < 1) return "full"
  return angle < 180 ? "right" : "left"
}

/**
 * Top-down classroom orbit. Sun is on the left.
 * New moon sits between Earth and the Sun. The Moon moves counterclockwise.
 */
export function moonOrbitPoint(
  day: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): MoonPoint {
  const rad = (phaseAngleFromDay(day) * Math.PI) / 180
  return {
    x: snapCoord(cx - rx * Math.cos(rad)),
    y: snapCoord(cy + ry * Math.sin(rad)),
  }
}

/** Inverse of `moonOrbitPoint`. Returns a teaching-month day. */
export function dayFromMoonOrbitPointer(
  px: number,
  py: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): number {
  if (rx === 0 || ry === 0) return NEW_MOON_DAY
  const dx = (px - cx) / rx
  const dy = (py - cy) / ry
  const angle = Math.atan2(dy, -dx)
  const wrapped = angle < 0 ? angle + TWO_PI : angle
  return (wrapped / TWO_PI) * SYNODIC_TEACHING_DAYS
}

function snapCoord(value: number): number {
  const rounded = Math.round(value * 1e6) / 1e6
  return Object.is(rounded, -0) ? 0 : rounded
}

function circlePath(cx: number, cy: number, r: number): string {
  return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`
}

/** Crescent terminator follows the lit limb. Gibbous terminator crosses the disk. */
function terminatorSweep(waxing: boolean, illum: number): 0 | 1 {
  if (waxing) return illum > 0.5 ? 1 : 0
  return illum > 0.5 ? 0 : 1
}

/**
 * SVG path for the lit part of the Earth-view disk.
 * Northern: waxing lights the right, waning lights the left.
 * Southern is the 180° rotation, so the lit side swaps.
 */
export function moonLitPath(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number,
  hemisphere: MoonHemisphere = "north"
): string {
  if (r <= 0) return ""
  const angle = earthViewAngleForHemisphere(angleDeg, hemisphere)
  const illum = illuminatedFraction(angle)
  if (illum < 0.002) return ""
  if (illum > 0.998) return circlePath(cx, cy, r)

  const waxing = angle < 180
  const termRx = snapCoord(Math.abs(Math.cos((angle * Math.PI) / 180)) * r)
  const top = `${cx} ${cy - r}`
  const bottom = `${cx} ${cy + r}`
  const limbSweep = waxing ? 1 : 0
  return `M ${top} A ${r} ${r} 0 0 ${limbSweep} ${bottom} A ${termRx} ${r} 0 0 ${terminatorSweep(waxing, illum)} ${top} Z`
}

/**
 * SVG path for the unlit part of the Earth-view disk.
 * Empty at full moon. Southern matches the Northern path after a 180° rotation.
 */
export function moonShadowPath(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number,
  hemisphere: MoonHemisphere = "north"
): string {
  if (r <= 0) return ""
  const angle = earthViewAngleForHemisphere(angleDeg, hemisphere)
  const illum = illuminatedFraction(angle)
  if (illum > 0.998) return ""
  if (illum < 0.002) return circlePath(cx, cy, r)

  const waxing = angle < 180
  const termRx = snapCoord(Math.abs(Math.cos((angle * Math.PI) / 180)) * r)
  const top = `${cx} ${cy - r}`
  const bottom = `${cx} ${cy + r}`
  const darkLimbSweep = waxing ? 0 : 1
  return `M ${top} A ${r} ${r} 0 0 ${darkLimbSweep} ${bottom} A ${termRx} ${r} 0 0 ${terminatorSweep(waxing, illum)} ${top} Z`
}

/** Space view with the Sun on the left: the left half of the Moon is lit. */
export const SPACE_VIEW_SUN_LEFT_ANGLE_DEG = 270

/**
 * Wrong-idea overlay: a round bite, as if Earth's shadow made the phase.
 * Not a terminator ellipse.
 */
export function earthShadowBitePath(cx: number, cy: number, r: number): string {
  const shadowR = r * 0.92
  const shadowCx = cx - r * 0.28
  return circlePath(shadowCx, cy, shadowR)
}
