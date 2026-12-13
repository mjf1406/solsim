import { EARTH_REFERENCE_TILT_DEG } from "./focus-sun-beams"

export type DayLengthPreset = "june" | "december" | "flat"

/** Mid-latitude used to compare summer and winter day length on Earth. */
export const SAMPLE_LATITUDE_DEG = 45

export type HemisphereDaylight = {
  id: "north" | "south"
  label: string
  latitudeDeg: number
  daylightHours: number
  nightHours: number
  /** 0 to 100 relative daily solar heat absorbed (100 = 45° summer solstice peak). */
  heatAbsorbed: number
  sunlightLabel: "Direct" | "In between" | "Indirect"
  seasonLabel: "Summer" | "Winter" | "No seasons"
  /** Fraction of the 2D globe chord that sits on the sunlit side (0..1). */
  litChordFraction: number
}

export type DayLengthScene = {
  preset: DayLengthPreset
  tiltDeg: number
  /** Solar declination in degrees (+23.4 in June, -23.4 in December, 0 with no tilt). */
  declinationDeg: number
  sunOnRight: boolean
  north: HemisphereDaylight
  south: HemisphereDaylight
}

const DEG = Math.PI / 180

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Exact spherical daylight duration in hours for a latitude and solar declination.
 */
export function daylightHoursFor(
  latitudeDeg: number,
  declinationDeg: number
): number {
  const lat = clamp(latitudeDeg, -89.9, 89.9) * DEG
  const dec = clamp(declinationDeg, -89.9, 89.9) * DEG
  const cosH0 = clamp(-Math.tan(lat) * Math.tan(dec), -1, 1)
  return (24 / Math.PI) * Math.acos(cosH0)
}

/**
 * Raw daily solar insolation factor (proportional to total energy absorbed in 24h),
 * combining both sunlight angle and daylight duration.
 */
export function dailySolarEnergyFactor(
  latitudeDeg: number,
  declinationDeg: number
): number {
  const lat = clamp(latitudeDeg, -89.9, 89.9) * DEG
  const dec = clamp(declinationDeg, -89.9, 89.9) * DEG
  const cosH0 = clamp(-Math.tan(lat) * Math.tan(dec), -1, 1)
  const h0 = Math.acos(cosH0)
  const raw =
    (h0 * Math.sin(lat) * Math.sin(dec) +
      Math.cos(lat) * Math.cos(dec) * Math.sin(h0)) /
    Math.PI
  return Math.max(0, raw)
}

const SUMMER_PEAK_ENERGY = dailySolarEnergyFactor(
  SAMPLE_LATITUDE_DEG,
  EARTH_REFERENCE_TILT_DEG
)

function buildHemisphere(
  id: "north" | "south",
  latitudeDeg: number,
  declinationDeg: number
): HemisphereDaylight {
  const daylightHours = daylightHoursFor(latitudeDeg, declinationDeg)
  const nightHours = 24 - daylightHours
  const energy = dailySolarEnergyFactor(latitudeDeg, declinationDeg)
  const heatAbsorbed = Math.round(
    clamp((energy / SUMMER_PEAK_ENERGY) * 100, 0, 100)
  )
  const lat = latitudeDeg * DEG
  const dec = declinationDeg * DEG
  const terminatorT = clamp(-Math.tan(lat) * Math.tan(dec), -1, 1)
  const litChordFraction = (1 - terminatorT) / 2

  let sunlightLabel: HemisphereDaylight["sunlightLabel"] = "In between"
  let seasonLabel: HemisphereDaylight["seasonLabel"] = "No seasons"
  if (Math.abs(declinationDeg) >= 1) {
    const leansTowardSun = latitudeDeg * declinationDeg > 0
    sunlightLabel = leansTowardSun ? "Direct" : "Indirect"
    seasonLabel = leansTowardSun ? "Summer" : "Winter"
  }

  return {
    id,
    label: id === "north" ? "North (45° N)" : "South (45° S)",
    latitudeDeg,
    daylightHours,
    nightHours,
    heatAbsorbed,
    sunlightLabel,
    seasonLabel,
    litChordFraction,
  }
}

export function dayLengthScene(preset: DayLengthPreset): DayLengthScene {
  if (preset === "flat") {
    return {
      preset,
      tiltDeg: 0,
      declinationDeg: 0,
      sunOnRight: true,
      north: buildHemisphere("north", SAMPLE_LATITUDE_DEG, 0),
      south: buildHemisphere("south", -SAMPLE_LATITUDE_DEG, 0),
    }
  }
  const june = preset === "june"
  const declinationDeg = june
    ? EARTH_REFERENCE_TILT_DEG
    : -EARTH_REFERENCE_TILT_DEG
  return {
    preset,
    tiltDeg: EARTH_REFERENCE_TILT_DEG,
    declinationDeg,
    sunOnRight: june,
    north: buildHemisphere("north", SAMPLE_LATITUDE_DEG, declinationDeg),
    south: buildHemisphere("south", -SAMPLE_LATITUDE_DEG, declinationDeg),
  }
}
