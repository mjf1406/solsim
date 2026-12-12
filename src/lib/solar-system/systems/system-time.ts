/** Simulated seconds advanced per wall-clock second. Tuned for moons and spacecraft. */
export type SystemTimeSpeedPreset = {
  key: string
  label: string
  simSecondsPerWallSecond: number
}

export const SYSTEM_TIME_SPEED_PRESETS: readonly SystemTimeSpeedPreset[] = [
  { key: "realtime", label: "Real time", simSecondsPerWallSecond: 1 },
  { key: "1min", label: "1 min/s", simSecondsPerWallSecond: 60 },
  { key: "10min", label: "10 min/s", simSecondsPerWallSecond: 600 },
  { key: "1hr", label: "1 hr/s", simSecondsPerWallSecond: 3_600 },
  { key: "6hr", label: "6 hr/s", simSecondsPerWallSecond: 21_600 },
  { key: "1day", label: "1 day/s", simSecondsPerWallSecond: 86_400 },
  { key: "1wk", label: "1 wk/s", simSecondsPerWallSecond: 604_800 },
  { key: "1mo", label: "1 mo/s", simSecondsPerWallSecond: 2_592_000 },
] as const

/** 1 hr/s: Earth turns once in about 24 seconds, and the ISS laps in about 1.5. */
export const DEFAULT_SYSTEM_TIME_SPEED_INDEX = 3

/** 1 simulated second per wall-clock second. */
export const REALTIME_SYSTEM_TIME_SPEED_INDEX = 0

export type DayLengthClock = "realtime" | "lesson"

/** One spin should take about this many real seconds, so the turn is easy to see. */
const DAY_LENGTH_TARGET_WALL_SEC = 12

export type DayLengthSpeed = {
  index: number
  label: string
  /** Real seconds for one full spin at this preset. */
  wallSeconds: number
}

/**
 * Clock preset that puts one spin near {@link DAY_LENGTH_TARGET_WALL_SEC}.
 * A short day (Haumea) stays on a slower clock. A long day (Venus) uses a faster one.
 */
export function dayLengthSpeed(
  rotationPeriodH: number | null
): DayLengthSpeed | null {
  if (
    rotationPeriodH == null ||
    !Number.isFinite(rotationPeriodH) ||
    rotationPeriodH === 0
  ) {
    return null
  }
  const periodSec = Math.abs(rotationPeriodH) * 3_600
  let index = DEFAULT_SYSTEM_TIME_SPEED_INDEX
  let best = Infinity
  for (let i = 0; i < SYSTEM_TIME_SPEED_PRESETS.length; i++) {
    if (i === REALTIME_SYSTEM_TIME_SPEED_INDEX) continue
    const speed = SYSTEM_TIME_SPEED_PRESETS[i]!.simSecondsPerWallSecond
    const wallSeconds = periodSec / speed
    const score = Math.abs(Math.log(wallSeconds / DAY_LENGTH_TARGET_WALL_SEC))
    if (score < best) {
      best = score
      index = i
    }
  }
  const preset = SYSTEM_TIME_SPEED_PRESETS[index]!
  return {
    index,
    label: preset.label,
    wallSeconds: periodSec / preset.simSecondsPerWallSecond,
  }
}

const TIDAL_LOCK_TOLERANCE = 0.03

/**
 * Spin rate in radians per simulated second.
 * A negative period (retrograde) returns a negative rate.
 */
export function rotationOmegaRadPerSimSec(
  rotationPeriodH: number | null
): number {
  if (
    rotationPeriodH == null ||
    !Number.isFinite(rotationPeriodH) ||
    rotationPeriodH === 0
  ) {
    return 0
  }
  return (2 * Math.PI) / (rotationPeriodH * 3_600)
}

/**
 * True when the spin period and the orbit period match within 3%.
 * Earth's Moon (655.7 h spin, ~27.3 day orbit) passes. A fast spinner does not.
 */
export function isTidallyLocked(
  rotationPeriodH: number | null,
  orbitalPeriodSec: number
): boolean {
  if (
    rotationPeriodH == null ||
    !Number.isFinite(rotationPeriodH) ||
    rotationPeriodH === 0 ||
    !(orbitalPeriodSec > 0) ||
    !Number.isFinite(orbitalPeriodSec)
  ) {
    return false
  }
  const spinSec = Math.abs(rotationPeriodH) * 3_600
  const delta = Math.abs(spinSec - orbitalPeriodSec) / orbitalPeriodSec
  return delta <= TIDAL_LOCK_TOLERANCE
}

/** Stable starting angle so markers do not stack on the same ray. */
export function stablePhaseRad(id: string): number {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0
  }
  const turns = ((hash % 360) + 360) % 360
  return (turns / 360) * Math.PI * 2
}
