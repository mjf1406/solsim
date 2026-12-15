import { EARTH_REFERENCE_TILT_DEG } from "./focus-sun-beams"
import {
  dailySolarEnergyFactor,
  daylightHoursFor,
  SAMPLE_LATITUDE_DEG,
} from "./day-length"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  PERIHELION_DAY,
  SEPTEMBER_EQUINOX_DAY,
  orbitAngleFromMarchEquinoxDeg,
  seasonState,
  type SeasonName,
} from "./tilt-model"

/** Slider range for the 3D Earth page. 90° puts a pole on its side. */
export const SEASONS_3D_TILT_MIN = 0
export const SEASONS_3D_TILT_MAX = 90
export const SEASONS_3D_DEFAULT_TILT = EARTH_REFERENCE_TILT_DEG

/**
 * Mean orbit size in scene units.
 * The Sun and Earth are drawn far larger than this scale.
 */
export const SEASONS_3D_ORBIT_SCALE = 8

/**
 * Stretch of the drawn orbit. Real Earth is only about 3% closer in January.
 * This larger stretch lets students see that closest-to-the-Sun is northern winter.
 */
export const SEASONS_3D_ECCENTRICITY = 0.18

export const SEASONS_3D_EARTH_RADIUS = 0.42

export type Seasons3dView = "orbit" | "earth" | "pole"

export type Seasons3dVec3 = {
  x: number
  y: number
  z: number
}

export type Seasons3dSunlightLabel = "Direct" | "In between" | "Indirect"

export type Seasons3dSeasonLabel = "Summer" | "Winter" | "No seasons"

export type Seasons3dHemisphere = {
  id: "north" | "south"
  label: string
  latitudeDeg: number
  /** Degrees from straight overhead at noon. */
  incidenceDeg: number
  daylightHours: number
  nightHours: number
  /** 100 matches 45° N on the June solstice at Earth's real tilt. */
  heatAbsorbed: number
  sunlightLabel: Seasons3dSunlightLabel
  seasonLabel: Seasons3dSeasonLabel
}

export type Seasons3dMarker = {
  day: number
  label: string
  kind: "equinox" | "solstice" | "perihelion"
}

export type Seasons3dScene = {
  dayOfYear: number
  tiltDeg: number
  lambdaDeg: number
  earth: Seasons3dVec3
  sunDistance: number
  northPole: Seasons3dVec3
  /** From the center of Earth toward the Sun. */
  sunDirection: Seasons3dVec3
  subsolarLatitudeDeg: number
  northSeason: SeasonName | null
  southSeason: SeasonName | null
  nearPerihelion: boolean
  closestDay: boolean
  north: Seasons3dHemisphere
  south: Seasons3dHemisphere
  takeaway: string
}

export type Seasons3dCamera = {
  position: Seasons3dVec3
  target: Seasons3dVec3
}

const MONTHS = [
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

export const SEASONS_3D_MARKERS: readonly Seasons3dMarker[] = [
  { day: MARCH_EQUINOX_DAY, label: "March", kind: "equinox" },
  { day: JUNE_SOLSTICE_DAY, label: "June", kind: "solstice" },
  { day: SEPTEMBER_EQUINOX_DAY, label: "September", kind: "equinox" },
  { day: DECEMBER_SOLSTICE_DAY, label: "December", kind: "solstice" },
  { day: PERIHELION_DAY, label: "Early January", kind: "perihelion" },
]

const SUMMER_PEAK_ENERGY = dailySolarEnergyFactor(
  SAMPLE_LATITUDE_DEG,
  EARTH_REFERENCE_TILT_DEG
)

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180
}

export function seasons3dClampTilt(tiltDeg: number): number {
  if (!Number.isFinite(tiltDeg)) return SEASONS_3D_DEFAULT_TILT
  return clamp(tiltDeg, SEASONS_3D_TILT_MIN, SEASONS_3D_TILT_MAX)
}

function scale(v: Seasons3dVec3, amount: number): Seasons3dVec3 {
  return { x: v.x * amount, y: v.y * amount, z: v.z * amount }
}

function add(a: Seasons3dVec3, b: Seasons3dVec3): Seasons3dVec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }
}

function length(v: Seasons3dVec3): number {
  return Math.hypot(v.x, v.y, v.z)
}

function normalize(v: Seasons3dVec3): Seasons3dVec3 {
  const len = length(v) || 1
  return scale(v, 1 / len)
}

function rotateZ(v: Seasons3dVec3, deg: number): Seasons3dVec3 {
  const c = Math.cos(degToRad(deg))
  const s = Math.sin(degToRad(deg))
  return {
    x: v.x * c - v.y * s,
    y: v.x * s + v.y * c,
    z: v.z,
  }
}

/** Distance from the Sun. Smallest on the perihelion day. */
export function seasons3dSunDistance(dayOfYear: number): number {
  const lambda = degToRad(orbitAngleFromMarchEquinoxDeg(dayOfYear))
  const peri = degToRad(orbitAngleFromMarchEquinoxDeg(PERIHELION_DAY))
  const nu = lambda - peri
  const e = SEASONS_3D_ECCENTRICITY
  return (SEASONS_3D_ORBIT_SCALE * (1 - e * e)) / (1 + e * Math.cos(nu))
}

/**
 * Earth on the ecliptic. +Y is straight up from the orbit.
 * June sits on the -X side, so a north pole tilted toward +X points at the Sun.
 */
export function seasons3dEarthPosition(dayOfYear: number): Seasons3dVec3 {
  const lambda = degToRad(orbitAngleFromMarchEquinoxDeg(dayOfYear))
  const radius = seasons3dSunDistance(dayOfYear)
  return {
    x: -Math.sin(lambda) * radius,
    y: 0,
    z: Math.cos(lambda) * radius,
  }
}

/** Fixed in space for a given tilt. Does not follow Earth around the Sun. */
export function seasons3dNorthPole(tiltDeg: number): Seasons3dVec3 {
  const tilt = degToRad(seasons3dClampTilt(tiltDeg))
  return { x: Math.sin(tilt), y: Math.cos(tilt), z: 0 }
}

export function seasons3dSunDirection(dayOfYear: number): Seasons3dVec3 {
  return scale(normalize(seasons3dEarthPosition(dayOfYear)), -1)
}

/**
 * Sun direction in Earth-local space.
 * Local +Y is the north pole. The 3D Earth group uses this same tilt.
 */
export function seasons3dLocalSun(
  dayOfYear: number,
  tiltDeg: number
): Seasons3dVec3 {
  return rotateZ(seasons3dSunDirection(dayOfYear), seasons3dClampTilt(tiltDeg))
}

export function seasons3dSubsolarLatitudeDeg(
  dayOfYear: number,
  tiltDeg: number
): number {
  const sun = seasons3dSunDirection(dayOfYear)
  const pole = seasons3dNorthPole(tiltDeg)
  const sine = clamp(sun.x * pole.x + sun.y * pole.y + sun.z * pole.z, -1, 1)
  return (Math.asin(sine) * 180) / Math.PI
}

/** Point on the globe in Earth-local space. Angle 0 faces local +Z. */
export function seasons3dLatitudePoint(
  latitudeDeg: number,
  angleDeg: number,
  radius = SEASONS_3D_EARTH_RADIUS
): Seasons3dVec3 {
  const lat = degToRad(latitudeDeg)
  const angle = degToRad(angleDeg)
  const ring = Math.cos(lat) * radius
  return {
    x: Math.sin(angle) * ring,
    y: Math.sin(lat) * radius,
    z: Math.cos(angle) * ring,
  }
}

function hemisphere(
  id: "north" | "south",
  declinationDeg: number,
  tiltDeg: number
): Seasons3dHemisphere {
  const latitudeDeg =
    id === "north" ? SAMPLE_LATITUDE_DEG : -SAMPLE_LATITUDE_DEG
  const daylightHours = daylightHoursFor(latitudeDeg, declinationDeg)
  const energy = dailySolarEnergyFactor(latitudeDeg, declinationDeg)
  const heatAbsorbed = Math.round((energy / SUMMER_PEAK_ENERGY) * 100)
  const incidenceDeg = Math.abs(latitudeDeg - declinationDeg)
  let sunlightLabel: Seasons3dSunlightLabel = "In between"
  let seasonLabel: Seasons3dSeasonLabel = "No seasons"
  if (tiltDeg >= 1 && Math.abs(declinationDeg) >= 1) {
    const leansTowardSun = latitudeDeg * declinationDeg > 0
    sunlightLabel = leansTowardSun ? "Direct" : "Indirect"
    seasonLabel = leansTowardSun ? "Summer" : "Winter"
  }
  return {
    id,
    label: id === "north" ? "North (45° N)" : "South (45° S)",
    latitudeDeg,
    incidenceDeg,
    daylightHours,
    nightHours: 24 - daylightHours,
    heatAbsorbed,
    sunlightLabel,
    seasonLabel,
  }
}

function takeaway(input: {
  tiltDeg: number
  nearPerihelion: boolean
  northSeason: SeasonName | null
  subsolarLatitudeDeg: number
}): string {
  if (input.tiltDeg < 1) {
    return "At 0 degrees, both hemispheres get the same sunlight all year. Seasons from tilt go away."
  }
  if (input.nearPerihelion && input.northSeason === "winter") {
    return "This is early January. Earth is closest to the Sun, and the north still has winter. Distance does not make the seasons."
  }
  if (input.tiltDeg >= 75) {
    return "At this tilt a pole can point almost straight at the Sun. That pole stays in daylight for months."
  }
  if (Math.abs(input.subsolarLatitudeDeg) < 2) {
    return "Neither pole leans toward the Sun. Day and night are about the same length."
  }
  if (input.subsolarLatitudeDeg > 0) {
    return "The north leans toward the Sun. Direct sunlight and longer days make it summer there. The south has winter."
  }
  return "The south leans toward the Sun. The north gets indirect sunlight and shorter days, so it is winter there."
}

export function seasons3dScene(
  dayOfYear: number,
  tiltDeg: number
): Seasons3dScene {
  const tilt = seasons3dClampTilt(tiltDeg)
  const lambdaDeg = orbitAngleFromMarchEquinoxDeg(dayOfYear)
  const earth = seasons3dEarthPosition(dayOfYear)
  const sunDistance = length(earth)
  const seasons = seasonState({ dayOfYear, obliquityDeg: tilt })
  const subsolarLatitudeDeg = seasons3dSubsolarLatitudeDeg(dayOfYear, tilt)
  const periDistance = seasons3dSunDistance(PERIHELION_DAY)
  return {
    dayOfYear,
    tiltDeg: tilt,
    lambdaDeg,
    earth,
    sunDistance,
    northPole: seasons3dNorthPole(tilt),
    sunDirection: seasons3dSunDirection(dayOfYear),
    subsolarLatitudeDeg,
    northSeason: seasons.northSeason,
    southSeason: seasons.southSeason,
    nearPerihelion: seasons.nearPerihelion,
    closestDay: sunDistance <= periDistance + 1e-6,
    north: hemisphere("north", subsolarLatitudeDeg, tilt),
    south: hemisphere("south", subsolarLatitudeDeg, tilt),
    takeaway: takeaway({
      tiltDeg: tilt,
      nearPerihelion: seasons.nearPerihelion,
      northSeason: seasons.northSeason,
      subsolarLatitudeDeg,
    }),
  }
}

export function seasons3dMonthName(dayOfYear: number): string {
  const index = Math.min(
    11,
    Math.max(0, Math.floor(((dayOfYear - 1) / 364) * 12))
  )
  return MONTHS[index] ?? "January"
}

export function seasons3dDateDetail(dayOfYear: number): string | null {
  const near = (day: number) => {
    const raw = Math.abs(dayOfYear - day)
    return Math.min(raw, 364 - raw) <= 2
  }
  if (near(PERIHELION_DAY)) return "Closest to the Sun"
  if (near(JUNE_SOLSTICE_DAY) || near(DECEMBER_SOLSTICE_DAY)) return "Solstice"
  if (near(MARCH_EQUINOX_DAY) || near(SEPTEMBER_EQUINOX_DAY)) return "Equinox"
  return null
}

export function seasons3dOrbitPoints(count = 128): Seasons3dVec3[] {
  const steps = Math.max(8, Math.round(count))
  const points: Seasons3dVec3[] = []
  for (let i = 0; i < steps; i += 1) {
    const day = 1 + (i / steps) * 364
    points.push(seasons3dEarthPosition(day))
  }
  return points
}

/** Noon point on a latitude, in Earth-local space, on the side facing the Sun. */
export function seasons3dNoonPoint(
  dayOfYear: number,
  tiltDeg: number,
  latitudeDeg: number,
  radius = SEASONS_3D_EARTH_RADIUS
): Seasons3dVec3 {
  const sun = seasons3dLocalSun(dayOfYear, tiltDeg)
  const flat = Math.hypot(sun.x, sun.z)
  const nx = flat > 1e-6 ? sun.x / flat : 1
  const nz = flat > 1e-6 ? sun.z / flat : 0
  const lat = degToRad(latitudeDeg)
  const ring = Math.cos(lat) * radius
  return {
    x: nx * ring,
    y: Math.sin(lat) * radius,
    z: nz * ring,
  }
}

export function seasons3dCamera(
  view: Seasons3dView,
  earth: Seasons3dVec3,
  northPole: Seasons3dVec3,
  aspect = 1.3
): Seasons3dCamera {
  if (view === "earth") {
    const offset = normalize({ x: 1.15, y: 0.62, z: 1.05 })
    return {
      target: earth,
      position: add(earth, scale(offset, 3.3)),
    }
  }
  if (view === "pole") {
    return {
      target: earth,
      position: add(
        earth,
        add(scale(northPole, 2.15), { x: 0.35, y: 0.15, z: 0.95 })
      ),
    }
  }
  // Pull back on a narrow screen so June and December both stay in frame.
  const halfVertical = ((42 / 2) * Math.PI) / 180
  const halfHorizontal = Math.atan(
    Math.tan(halfVertical) * Math.max(0.35, aspect)
  )
  const limit = Math.min(halfHorizontal, halfVertical)
  const distance = 10.6 / Math.tan(limit * 0.88)
  const y = distance * 0.44
  const z = Math.sqrt(Math.max(distance * distance - y * y, 1))
  return {
    target: { x: 0, y: 0, z: 0 },
    position: { x: 0, y, z },
  }
}
