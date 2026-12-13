import {
  EARTH_REFERENCE_TILT_DEG,
  FOCUS_BEAM_IDS,
  NORTH_BEAM_PAST_OVERHEAD_DEG,
  SOUTH_BEAM_LATITUDE_DEG,
  type FocusBeamId,
} from "./focus-sun-beams"
import { subsolarLatitudeDeg } from "./tilt-model"

/** Thick sunlight beams in the orbiting model, scaled to the Earth disk radius. */
export const ORBIT_BEAM_WIDTH_PER_RADIUS = 0.19

/** Uniform sunlight gold used during the guided lesson. */
export const UNIFORM_SUN_RAY_COLOR = "rgba(251,191,36,0.88)"

/**
 * Same three globe latitudes as the steps 4-5 close-up on Earth:
 * north (33.4° N), equator (0°), and south (40° S).
 */
export const ORBIT_BEAM_LATITUDE_DEG: Record<FocusBeamId, number> = {
  north: EARTH_REFERENCE_TILT_DEG + NORTH_BEAM_PAST_OVERHEAD_DEG,
  equator: 0,
  south: SOUTH_BEAM_LATITUDE_DEG,
}

export type OrbitRayDirectness = "direct" | "mid" | "indirect"

export type OrbitSunBeam = {
  id: FocusBeamId
  latitudeDeg: number
  /** Degrees from straight-on sunlight at this latitude on the current day. */
  incidenceDeg: number
  directness: OrbitRayDirectness
  color: string
  width: number
  x1: number
  y1: number
  x2: number
  y2: number
  /** Target point on the Earth disk rim / surface. */
  hitX: number
  hitY: number
}

const DEG = Math.PI / 180

type Rgb = readonly [number, number, number]

const DIRECT_RGB: Rgb = [249, 115, 22] // vivid hot orange (#f97316)
const MID_RGB: Rgb = [251, 191, 36] // warm amber gold (#fbbf24)
const INDIRECT_RGB: Rgb = [56, 189, 248] // cool sky blue (#38bdf8)

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function mixChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t)
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    mixChannel(a[0], b[0], t),
    mixChannel(a[1], b[1], t),
    mixChannel(a[2], b[2], t),
  ]
}

export function orbitRayDirectness(incidenceDeg: number): OrbitRayDirectness {
  if (incidenceDeg <= 20) return "direct"
  if (incidenceDeg <= 38) return "mid"
  return "indirect"
}

/**
 * Smooth heat-to-cool color for sandbox sunlight rays:
 * direct (~0°) is hot orange, mid (~25°) is warm gold, indirect (55°+) is cool blue.
 * Spots past 90° (polar night at extreme tilts) fade further.
 */
export function sandboxRayColor(incidenceDeg: number): string {
  const angle = Math.max(0, incidenceDeg)
  let rgb: Rgb
  if (angle <= 26) {
    const t = clamp(angle / 26, 0, 1)
    rgb = mixRgb(DIRECT_RGB, MID_RGB, t)
  } else {
    const t = clamp((angle - 26) / 32, 0, 1)
    rgb = mixRgb(MID_RGB, INDIRECT_RGB, t)
  }
  let alpha = 0.95
  if (angle > 26 && angle < 90) {
    alpha = 0.95 - clamp((angle - 26) / 64, 0, 1) * 0.23
  } else if (angle >= 90) {
    alpha = 0.35
  }
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(2)})`
}

/**
 * Three thick sunlight rays from the Sun to the same three Earth spots used in steps 4-5.
 * In the sandbox (`colorizeRays: true`), each ray changes color from direct to indirect
 * based on the current axial tilt and orbital position.
 */
export function orbitSunBeams(input: {
  sunX: number
  sunY: number
  sunRadius: number
  earthX: number
  earthY: number
  earthRadius: number
  tiltDeg: number
  lambdaDeg: number
  colorizeRays: boolean
}): OrbitSunBeam[] {
  const {
    sunX,
    sunY,
    sunRadius,
    earthX,
    earthY,
    earthRadius,
    tiltDeg,
    lambdaDeg,
    colorizeRays,
  } = input

  const dx = earthX - sunX
  const dy = earthY - sunY
  const dist = Math.hypot(dx, dy) || 1
  const ux = dx / dist
  const uy = dy / dist
  const px = -uy
  const py = ux

  const tilt = tiltDeg * DEG
  const lambda = lambdaDeg * DEG
  const northX = Math.sin(tilt)
  const northY = -Math.cos(tilt)
  const eqX = Math.cos(tilt)
  const eqY = Math.sin(tilt)

  // Project the 3D Earth-to-Sun direction onto Earth's equatorial plane to find the sunlit noon meridian.
  const a = Math.sin(lambda) * Math.cos(tilt)
  const b = -Math.cos(lambda)
  const m = Math.hypot(a, b)
  const eqFactor = m > 1e-6 ? a / m : 0

  const subsolar = subsolarLatitudeDeg(tiltDeg, lambdaDeg)
  const width = Math.max(6, earthRadius * ORBIT_BEAM_WIDTH_PER_RADIUS)
  const tuck = Math.min(earthRadius * 0.45, width * 1.4)

  const raw = FOCUS_BEAM_IDS.map((id) => {
    const latitudeDeg = ORBIT_BEAM_LATITUDE_DEG[id]
    const lat = latitudeDeg * DEG
    const nx = Math.sin(lat) * northX + Math.cos(lat) * eqFactor * eqX
    const ny = Math.sin(lat) * northY + Math.cos(lat) * eqFactor * eqY
    const hitX = earthX + nx * earthRadius
    const hitY = earthY + ny * earthRadius
    const earthPerp = (hitX - earthX) * px + (hitY - earthY) * py
    const incidenceDeg = Math.abs(latitudeDeg - subsolar)
    return {
      id,
      latitudeDeg,
      incidenceDeg,
      hitX,
      hitY,
      earthPerp,
    }
  })

  const maxPerp = Math.max(...raw.map((item) => Math.abs(item.earthPerp)))
  // Near exact March/September with 0° tilt all 3 spots share x = cx; gently fan the Sun end
  // so all three beams stay readable.
  const fallbackWeight =
    earthRadius > 0 ? 1 - clamp(maxPerp / (earthRadius * 0.25), 0, 1) : 0
  const fallbackSlot: Record<FocusBeamId, number> = {
    north: -1,
    equator: 0,
    south: 1,
  }
  const maxSunSpread = sunRadius * 0.68

  return raw.map((item) => {
    const naturalOffset =
      earthRadius > 0
        ? clamp(item.earthPerp / earthRadius, -1, 1) * maxSunSpread
        : 0
    const fallbackOffset = fallbackSlot[item.id] * maxSunSpread * 0.85
    const sunOffset =
      naturalOffset * (1 - fallbackWeight) + fallbackOffset * fallbackWeight

    // Start inside the Sun disk so beams emerge seamlessly from behind the Sun circle.
    const x1 = sunX + px * sunOffset
    const y1 = sunY + py * sunOffset

    // Aim straight through the target spot on Earth, tucked behind the z-30 Earth globe.
    const rdx = item.hitX - x1
    const rdy = item.hitY - y1
    const rlen = Math.hypot(rdx, rdy) || 1
    const x2 = item.hitX + (rdx / rlen) * tuck
    const y2 = item.hitY + (rdy / rlen) * tuck

    return {
      id: item.id,
      latitudeDeg: item.latitudeDeg,
      incidenceDeg: item.incidenceDeg,
      directness: orbitRayDirectness(item.incidenceDeg),
      color: colorizeRays
        ? sandboxRayColor(item.incidenceDeg)
        : UNIFORM_SUN_RAY_COLOR,
      width,
      x1,
      y1,
      x2,
      y2,
      hitX: item.hitX,
      hitY: item.hitY,
    }
  })
}
