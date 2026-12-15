import {
  STRAIGHT_DOWN_LIT_GROUND,
  litGroundSize,
} from "@/lib/solar-system/tilt/sunlight-spread"

/** Three beams: northern hemisphere, equator, southern hemisphere. */
export const FOCUS_BEAM_IDS = ["north", "equator", "south"] as const

export type FocusBeamId = (typeof FOCUS_BEAM_IDS)[number]

/** Earth's real axial tilt in degrees, used as the reference for the three spots. */
export const EARTH_REFERENCE_TILT_DEG = 23.4

/**
 * Degrees poleward of the June overhead point.
 * Puts the north beam in the upper half, still the straightest of the three.
 */
export const NORTH_BEAM_PAST_OVERHEAD_DEG = 10

/** Far enough south to be the long patch, and still on the lit side in June. */
export const SOUTH_BEAM_LATITUDE_DEG = -40

/**
 * Real June makes the equator patch only about 9% longer than straight-on.
 * This gain keeps the order and makes the three lengths obvious. Capped at 60°.
 */
export const PATCH_ANGLE_GAIN = 2.2

/** Same thickness for every beam, compared with the Earth disk radius. */
export const BEAM_WIDTH_PER_RADIUS = 0.24

/** How far inside the rim the amber patch sits, compared with the radius. */
export const PATCH_INSET_PER_RADIUS = 0.12

export type FocusBeam = {
  id: FocusBeamId
  width: number
  /** Amber arc on the surface. Longer means the same light covers more ground. */
  patchLength: number
  /** Degrees from straight-on at this spot. Used to colorize beams in the tilt sandbox step. */
  incidenceDeg: number
  /** Centerline. Starts on the Sun and ends at the Earth center, under the globe. */
  x1: number
  y1: number
  x2: number
  y2: number
  arcRadius: number
  arcStartX: number
  arcStartY: number
  arcEndX: number
  arcEndY: number
}

export type FocusWideRayStop = {
  /** 0 at the top of the ray, 1 at the bottom. */
  offset: number
  /** Degrees from straight-on at this height on the sun-facing side. */
  incidenceDeg: number
}

/** One sunlight band as tall as Earth, running from the globe into the Sun. */
export type FocusWideRay = {
  x: number
  y: number
  width: number
  height: number
  stops: FocusWideRayStop[]
}

const WIDE_RAY_STEPS = 24

/** Orange through gold. Past this, the ray turns blue. */
const WIDE_RAY_DIRECT_MAX_DEG = 26

/** Degrees from straight-on at a height on the colored ray. 0 is the top. */
function wideRayIncidenceDeg(offset: number): number {
  const clamped = Math.min(1, Math.max(0, offset))
  const t = -1 + 2 * clamped
  return (Math.abs(Math.asin(t)) * 180) / Math.PI
}

/** True on the warm middle of the ray, the direct sunlight. */
export function wideRayOffsetIsDirect(offset: number): boolean {
  return wideRayIncidenceDeg(offset) <= WIDE_RAY_DIRECT_MAX_DEG
}

/**
 * One ray as tall as Earth. The light never changes with tilt:
 * straight-on through the middle, glancing at the top and bottom.
 * Tilting Earth moves the globe through this fixed ray.
 */
export function focusWideRay(input: {
  earthX: number
  earthY: number
  earthRadius: number
  sunX: number
}): FocusWideRay {
  const height = input.earthRadius * 2
  const stops: FocusWideRayStop[] = []
  for (let i = 0; i <= WIDE_RAY_STEPS; i++) {
    stops.push({
      offset: i / WIDE_RAY_STEPS,
      incidenceDeg: wideRayIncidenceDeg(i / WIDE_RAY_STEPS),
    })
  }
  const left = Math.min(input.earthX, input.sunX)
  return {
    x: left,
    y: input.earthY - input.earthRadius,
    width: Math.abs(input.sunX - input.earthX),
    height,
    stops,
  }
}

export type WideRayHitRect = {
  left: number
  top: number
  width: number
  height: number
}

/** The part of the colored ray students can see, from Earth's edge to the Sun. */
export function visibleWideRayHit(input: {
  earthX: number
  earthRadius: number
  sunClipX: number
  sunClipWidth: number
  sunOnRight: boolean
  rayY: number
  rayHeight: number
}): WideRayHitRect | null {
  const limb = input.sunOnRight
    ? input.earthX + input.earthRadius
    : input.earthX - input.earthRadius
  const sunEdge = input.sunOnRight
    ? input.sunClipX
    : input.sunClipX + input.sunClipWidth
  const width = Math.abs(sunEdge - limb)
  if (width < 8 || input.rayHeight <= 0) return null
  return {
    left: Math.min(limb, sunEdge),
    top: input.rayY,
    width,
    height: input.rayHeight,
  }
}

export type FocusSunLayout = {
  earthX: number
  earthY: number
  earthRadius: number
  sunX: number
  sunY: number
  sunRadius: number
  /** Visible sliver of the Sun. The rest of the disk is clipped away. */
  sunClipX: number
  sunClipWidth: number
  beams: FocusBeam[]
}

export function focusBeamLatitudeDeg(id: FocusBeamId, tiltDeg: number): number {
  if (id === "north") return tiltDeg + NORTH_BEAM_PAST_OVERHEAD_DEG
  if (id === "equator") return 0
  return SOUTH_BEAM_LATITUDE_DEG
}

/** Angle from straight-on. Overhead latitude is the tilt, toward the Sun. */
export function focusBeamIncidenceDeg(
  latitudeDeg: number,
  overheadLatitudeDeg: number
): number {
  return Math.abs(latitudeDeg - overheadLatitudeDeg)
}

/** Patch length in px. Uses the same curve as the lit-ground pictures. */
export function focusBeamPatchLength(
  beamWidth: number,
  incidenceDeg: number
): number {
  const angle = Math.min(60, Math.max(0, incidenceDeg) * PATCH_ANGLE_GAIN)
  return (beamWidth * litGroundSize(angle)) / STRAIGHT_DOWN_LIT_GROUND
}

function surfaceNormal(latitudeDeg: number, tiltDeg: number, sunSign: 1 | -1) {
  const lat = (latitudeDeg * Math.PI) / 180
  const tilt = (tiltDeg * Math.PI) / 180
  const northX = Math.sin(tilt)
  const northY = -Math.cos(tilt)
  let eqX = -northY
  let eqY = northX
  if (sunSign < 0) {
    eqX = -eqX
    eqY = -eqY
  }
  const s = Math.sin(lat)
  const c = Math.cos(lat)
  return { x: s * northX + c * eqX, y: s * northY + c * eqY }
}

function rotateClockwise(x: number, y: number, angle: number) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return { x: x * c - y * s, y: x * s + y * c }
}

/**
 * June close-up. Earth fills the frame. The Sun is a sliver so the globe can be large.
 * `sunOnRight` is June. December puts the sliver on the left, so south faces the Sun.
 */
export function focusSunLayout(input: {
  frameWidth: number
  frameHeight: number
  tiltDeg: number
  /** Axis half-length divided by the disk radius. */
  graphicHalfPerRadius: number
  sunOnRight: boolean
  /** Keeps the axis above cards floating on the bottom of the frame. */
  bottomInset?: number
  /** Keeps Earth clear of side cards (June: left panel). */
  leftInset?: number
  /** Keeps Earth clear of side cards (December: right panel). */
  rightInset?: number
  /** Center Earth with no Sun or beams (axial-tilt intro). */
  omitSun?: boolean
}): FocusSunLayout {
  const margin = 16
  const sunSign: 1 | -1 = input.sunOnRight ? 1 : -1
  const overhead = sunSign * input.tiltDeg
  const sliver = 40
  const minGap = 110
  const half = Math.max(input.graphicHalfPerRadius, 0.01)
  const bottomInset = Math.max(0, input.bottomInset ?? 0)
  const leftInset = Math.max(0, input.leftInset ?? 0)
  const rightInset = Math.max(0, input.rightInset ?? 0)
  const maxRHeight = ((input.frameHeight - bottomInset) / 2 - margin) / half

  if (input.omitSun) {
    const maxRWidth = (input.frameWidth / 2 - margin) / half
    const earthRadius = Math.max(1, Math.min(maxRHeight, maxRWidth))
    const earthX = input.frameWidth / 2
    const earthY = (input.frameHeight - bottomInset) / 2
    return {
      earthX,
      earthY,
      earthRadius,
      sunX: earthX,
      sunY: earthY,
      sunRadius: 0,
      sunClipX: 0,
      sunClipWidth: 0,
      beams: [],
    }
  }

  const leftPad = margin + leftInset
  const rightPad = margin + rightInset
  const maxRWidth =
    (input.frameWidth - leftPad - rightPad - minGap - sliver) / 2
  const earthRadius = Math.max(1, Math.min(maxRHeight, maxRWidth))
  const earthY = (input.frameHeight - bottomInset) / 2
  // The frame cuts the Sun, so only a sliver stays on the screen edge.
  const sunFaceX = input.sunOnRight
    ? input.frameWidth - sliver - rightInset
    : sliver + leftInset
  const earthX = input.sunOnRight
    ? (leftPad + earthRadius + (sunFaceX - minGap - earthRadius)) / 2
    : (sunFaceX +
        minGap +
        earthRadius +
        (input.frameWidth - rightPad - earthRadius)) /
      2

  const width = earthRadius * BEAM_WIDTH_PER_RADIUS
  const normals = FOCUS_BEAM_IDS.map((id) =>
    surfaceNormal(
      focusBeamLatitudeDeg(id, input.tiltDeg),
      input.tiltDeg,
      sunSign
    )
  )
  const maxDy = Math.max(
    ...normals.map((normal) => Math.abs(normal.y) * earthRadius + width / 2)
  )
  const neededRadius = (maxDy * maxDy) / sliver / 2 + sliver / 2
  const sunRadius = Math.max(neededRadius + 4, input.frameHeight * 0.85)
  const sunX = sunFaceX + sunSign * sunRadius
  const sunY = earthY
  const arcRadius = earthRadius * (1 - PATCH_INSET_PER_RADIUS)

  const beams = FOCUS_BEAM_IDS.map((id, index) => {
    const normal = normals[index]!
    const latitude = focusBeamLatitudeDeg(id, input.tiltDeg)
    const hitY = earthY + normal.y * earthRadius
    const dy = hitY - sunY
    const reach = Math.sqrt(Math.max(0, sunRadius * sunRadius - dy * dy))
    const limbX = sunX - sunSign * reach
    const clipNear = input.sunOnRight ? sunFaceX : sunFaceX - sliver
    const roomInSun = input.sunOnRight
      ? clipNear + sliver - limbX
      : limbX - clipNear
    const overlap = Math.min(width * 0.35, Math.max(0, roomInSun) * 0.45)
    const incidenceDeg = focusBeamIncidenceDeg(latitude, overhead)
    const ideal = focusBeamPatchLength(width, incidenceDeg)
    const facing = Math.min(1, Math.max(-1, normal.x * sunSign))
    const room = Math.PI / 2 - Math.acos(facing) - 0.04
    const halfAngle = Math.min(ideal / 2 / arcRadius, Math.max(0, room))
    const start = rotateClockwise(normal.x, normal.y, -halfAngle)
    const end = rotateClockwise(normal.x, normal.y, halfAngle)
    return {
      id,
      width,
      patchLength: 2 * halfAngle * arcRadius,
      incidenceDeg,
      x1: limbX + sunSign * overlap,
      y1: hitY,
      x2: earthX,
      y2: hitY,
      arcRadius,
      arcStartX: earthX + start.x * arcRadius,
      arcStartY: earthY + start.y * arcRadius,
      arcEndX: earthX + end.x * arcRadius,
      arcEndY: earthY + end.y * arcRadius,
    }
  })

  return {
    earthX,
    earthY,
    earthRadius,
    sunX,
    sunY,
    sunRadius,
    sunClipX: input.sunOnRight ? sunFaceX : sunFaceX - sliver,
    sunClipWidth: sliver,
    beams,
  }
}
