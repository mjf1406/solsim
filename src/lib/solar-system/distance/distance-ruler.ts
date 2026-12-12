import { worldKmToScreenX } from "@/lib/solar-system/distance/distance-camera"
import {
  formatDistance,
  formatDurationSeconds,
  KM_PER_AU,
  KM_PER_LIGHT_HOUR,
  KM_PER_LIGHT_MINUTE,
  KM_PER_LIGHT_YEAR,
  KM_PER_MILE,
  LIGHT_SPEED_KM_PER_S,
  type DistanceUnit,
  type DistanceUnitOrAll,
} from "@/lib/solar-system/distance/distance-units"

/** Major ticks aim for this many CSS pixels apart. */
const TARGET_MAJOR_PX = 180

const LTIME_STEPS_SEC = [
  1,
  10,
  60,
  600,
  3_600,
  86_400,
  365.25 * 86_400,
  10 * 365.25 * 86_400,
  100 * 365.25 * 86_400,
  1_000 * 365.25 * 86_400,
] as const

export type DistanceRulerTick = {
  km: number
  screenX: number
  major: boolean
  label: string | null
  /** Earth's distance, the 1 AU measuring stick. */
  emphasis?: boolean
}

/** Nearest 1 / 2 / 5 × 10^n step to `raw` (raw > 0). */
export function niceDecimalStep(raw: number): number {
  if (!(raw > 0) || !Number.isFinite(raw)) return 1
  const exp = Math.floor(Math.log10(raw))
  const pow = 10 ** exp
  const frac = raw / pow
  const nice = frac <= 1.5 ? 1 : frac <= 3.5 ? 2 : frac <= 7.5 ? 5 : 10
  return nice * pow
}

export function rulerDisplayUnit(unit: DistanceUnitOrAll): DistanceUnit {
  return unit === "all" ? "au" : unit
}

function kmPerStepUnit(unit: DistanceUnit, pxPerKmDistance: number): number {
  switch (unit) {
    case "km":
      return 1
    case "mi":
      return KM_PER_MILE
    case "au":
      return KM_PER_AU
    case "lmin":
      return KM_PER_LIGHT_MINUTE
    case "lhr":
      return KM_PER_LIGHT_HOUR
    case "lyr":
      return KM_PER_LIGHT_YEAR
    case "ltime":
      return LIGHT_SPEED_KM_PER_S
    case "px":
      return pxPerKmDistance > 0 ? 1 / pxPerKmDistance : 1
  }
}

/** Next larger 1 / 2 / 5 × 10^n step. */
export function nextNiceDecimalStep(step: number): number {
  if (!(step > 0) || !Number.isFinite(step)) return 1
  const exp = Math.floor(Math.log10(step * (1 + 1e-9)))
  const pow = 10 ** exp
  const frac = step / pow
  if (frac < 1.5) return 2 * pow
  if (frac < 3.5) return 5 * pow
  return 10 * pow
}

/** Rough width of a 10px mono label, plus a gap so neighbors do not collide. */
function estimatedLabelPx(
  km: number,
  unit: DistanceUnit,
  pxPerKmDistance: number
): number {
  const label = tickLabel(Math.max(0, km), unit, pxPerKmDistance)
  return label.length * 6.3 + 20
}

/** Major tick spacing in km for the active readout unit. */
export function chooseRulerMajorStepKm(
  pxPerKmDistance: number,
  unit: DistanceUnitOrAll,
  /** Largest km on screen, so long labels (trillions of km) get a wider step. */
  labelKm = 0
): number {
  if (!(pxPerKmDistance > 0)) return KM_PER_AU
  const display = rulerDisplayUnit(unit)
  const labelPx = estimatedLabelPx(
    Math.max(labelKm, 0),
    display,
    pxPerKmDistance
  )
  const minPx = Math.max(labelPx, display === "ltime" ? 140 : 110)
  if (display === "ltime") {
    let chosen: number = LTIME_STEPS_SEC[LTIME_STEPS_SEC.length - 1]!
    for (const sec of LTIME_STEPS_SEC) {
      const px = sec * LIGHT_SPEED_KM_PER_S * pxPerKmDistance
      if (px >= minPx) {
        chosen = sec
        break
      }
    }
    return chosen * LIGHT_SPEED_KM_PER_S
  }
  const kmPerUnit = kmPerStepUnit(display, pxPerKmDistance)
  const rawUnits = TARGET_MAJOR_PX / pxPerKmDistance / kmPerUnit
  let stepUnits = niceDecimalStep(rawUnits)
  let guard = 0
  while (stepUnits * kmPerUnit * pxPerKmDistance < minPx && guard < 8) {
    stepUnits = nextNiceDecimalStep(stepUnits)
    guard += 1
  }
  return stepUnits * kmPerUnit
}

function tickLabel(
  km: number,
  unit: DistanceUnit,
  pxPerKmDistance: number
): string {
  if (km === 0) return "0"
  if (unit === "ltime") return formatDurationSeconds(km / LIGHT_SPEED_KM_PER_S)
  return formatDistance(km, unit, pxPerKmDistance)
}

/**
 * Major and minor ticks for the km span currently on screen.
 * Minor ticks are 1/5 of a major step (decimal units) or the next-smaller
 * light-time step.
 */
export function buildDistanceRuler(opts: {
  minKm: number
  maxKm: number
  pxPerKmDistance: number
  cameraCenterKm: number
  gutterCenterX: number
  unit: DistanceUnitOrAll
  viewportW: number
}): DistanceRulerTick[] {
  const { pxPerKmDistance, cameraCenterKm, gutterCenterX, viewportW } = opts
  if (!(pxPerKmDistance > 0)) return []
  const minKm = Math.max(0, Math.min(opts.minKm, opts.maxKm))
  const maxKm = Math.max(opts.minKm, opts.maxKm)
  if (!(maxKm > minKm)) return []

  const display = rulerDisplayUnit(opts.unit)
  const majorKm = chooseRulerMajorStepKm(pxPerKmDistance, display, maxKm)
  if (!(majorKm > 0) || !Number.isFinite(majorKm)) return []

  let minorKm = majorKm / 5
  if (display === "ltime") {
    const majorSec = majorKm / LIGHT_SPEED_KM_PER_S
    const smaller = [...LTIME_STEPS_SEC]
      .reverse()
      .find((sec) => sec < majorSec - 1e-9)
    minorKm = (smaller ?? majorSec / 5) * LIGHT_SPEED_KM_PER_S
  }
  if (!(minorKm > 0)) minorKm = majorKm

  const start = Math.floor(minKm / minorKm) * minorKm
  const ticks: DistanceRulerTick[] = []
  const maxTicks = 400
  for (let i = 0; i < maxTicks; i++) {
    const km = start + i * minorKm
    if (km > maxKm + minorKm * 0.01) break
    if (km < -minorKm) continue
    const screenX = worldKmToScreenX(
      km,
      cameraCenterKm,
      gutterCenterX,
      pxPerKmDistance
    )
    if (screenX < -40 || screenX > viewportW + 40) continue
    const major =
      majorKm > 0 && Math.abs(km / majorKm - Math.round(km / majorKm)) < 1e-4
    const safeKm = Math.abs(km) < majorKm * 1e-6 ? 0 : km
    const earthStep =
      display === "au" && Math.abs(safeKm - KM_PER_AU) <= minorKm * 0.51
    ticks.push({
      km: safeKm,
      screenX,
      major: major || earthStep,
      label: earthStep
        ? "1 AU"
        : major
          ? tickLabel(safeKm, display, pxPerKmDistance)
          : null,
      emphasis: earthStep,
    })
  }

  if (
    display === "au" &&
    !ticks.some((tick) => tick.emphasis) &&
    KM_PER_AU >= minKm &&
    KM_PER_AU <= maxKm
  ) {
    const screenX = worldKmToScreenX(
      KM_PER_AU,
      cameraCenterKm,
      gutterCenterX,
      pxPerKmDistance
    )
    if (screenX >= -40 && screenX <= viewportW + 40) {
      ticks.push({
        km: KM_PER_AU,
        screenX,
        major: true,
        label: "1 AU",
        emphasis: true,
      })
      ticks.sort((a, b) => a.screenX - b.screenX)
    }
  }
  return ticks
}
