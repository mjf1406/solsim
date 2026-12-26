/**
 * March and September Earth paintings share one camera:
 * 9° counter-clockwise roll, then a pitch of the north pole.
 * March tips north toward the viewer. September tips it away.
 */
export const EQUINOX_ART_ROLL_COMPENSATION_DEG = 9

/** North tips toward the viewer. Matches the March painting. */
export const MARCH_PITCH_DEG = 36.44

/** North tips away from the viewer. Matches the September painting. */
export const SEPTEMBER_PITCH_DEG = -10.44

export type EquinoxTip = "toward" | "away"

export type EquinoxPole = {
  x: number
  y: number
  /** True when this pole sits on the face toward the viewer. */
  front: boolean
}

export type EquinoxEquatorArc = {
  leftX: number
  rightX: number
  y: number
  rx: number
  ry: number
  /** SVG sweep. 0 bows down (March). 1 bows up (September). */
  sweep: 0 | 1
  path: string
}

export type EquinoxAxisRod = {
  pole: "north" | "south"
  startX: number
  startY: number
  tipX: number
  tipY: number
  widthAtStart: number
  widthAtTip: number
  poleDotRadius: number
  /** Surface-exit ring. Only the near pole pierces the front of the globe. */
  collarRadius: number
  opacity: number
  points: string
}

export type EquinoxGlobeGeometry = {
  pitchDeg: number
  earthRadius: number
  /** Half the drawn axis, in the same pixels as `earthRadius`. */
  axisHalfPx: number
  equator: EquinoxEquatorArc
  northPole: EquinoxPole
  southPole: EquinoxPole
  /** Drawn over the globe, from the visible pole out to the near tip. */
  nearAxis: EquinoxAxisRod
  /** Drawn behind the globe, from the center out to the far tip. */
  farAxis: EquinoxAxisRod
}

export function equinoxPitchDeg(tip: EquinoxTip): number {
  return tip === "toward" ? MARCH_PITCH_DEG : SEPTEMBER_PITCH_DEG
}

/** Four corners of a vertical rod, wide enough for an SVG polygon. */
export function taperedRodPoints(
  x: number,
  y0: number,
  y1: number,
  width0: number,
  width1: number
): string {
  const half0 = width0 / 2
  const half1 = width1 / 2
  return `${x - half0},${y0} ${x + half0},${y0} ${x + half1},${y1} ${x - half1},${y1}`
}

function equatorArc(earthRadius: number, pitchDeg: number): EquinoxEquatorArc {
  const rx = earthRadius
  const ry = earthRadius * Math.abs(Math.sin((pitchDeg * Math.PI) / 180))
  const sweep: 0 | 1 = pitchDeg >= 0 ? 0 : 1
  return {
    leftX: -rx,
    rightX: rx,
    y: 0,
    rx,
    ry,
    sweep,
    path: `M ${-rx} 0 A ${rx} ${ry} 0 0 ${sweep} ${rx} 0`,
  }
}

/**
 * Orthographic March or September globe, after the 9° roll is undone.
 * Coordinates are Earth-centered, x right, y down, in the same pixels as
 * `earthRadius`. The axis is vertical, so neither pole leans toward the Sun.
 */
export function equinoxGlobeGeometry(input: {
  tip: EquinoxTip
  earthRadius: number
  /** Axis half-length divided by the disk radius. */
  axisHalfPerRadius: number
}): EquinoxGlobeGeometry {
  const earthRadius = Math.max(1, input.earthRadius)
  const axisHalfPerRadius = Math.max(1, input.axisHalfPerRadius)
  const pitchDeg = equinoxPitchDeg(input.tip)
  const pitch = (pitchDeg * Math.PI) / 180
  const cosPitch = Math.cos(pitch)
  const depth = Math.abs(Math.sin(pitch))
  const disk = earthRadius * 2
  const axisHalfPx = earthRadius * axisHalfPerRadius
  const poleY = earthRadius * cosPitch
  const tipY = axisHalfPx * cosPitch
  const northFront = pitchDeg > 0

  const northPole: EquinoxPole = { x: 0, y: -poleY, front: northFront }
  const southPole: EquinoxPole = { x: 0, y: poleY, front: !northFront }

  const axisWidth = Math.max(2, disk * 0.012)
  const northDot = Math.max(12, disk * 0.055)
  const southDot = northDot * 0.85
  const nearDotScale = 1 + 0.2 * depth
  const farDotScale = 1 - 0.15 * depth

  const nearPole = northFront ? northPole : southPole
  const farPole = northFront ? southPole : northPole
  const nearTipY = northFront ? -tipY : tipY
  const farTipY = northFront ? tipY : -tipY
  const nearBaseDot = northFront ? northDot : southDot
  const farBaseDot = northFront ? southDot : northDot

  const nearWidthAtPole = axisWidth * (1 - 0.08 * depth)
  const nearWidthAtTip = axisWidth * (1 + 0.22 * depth)
  const farWidthAtCenter = axisWidth * (1 - 0.06 * depth)
  const farWidthAtTip = axisWidth * (1 - 0.22 * depth)
  const nearDot = nearBaseDot * nearDotScale
  const farDot = farBaseDot * farDotScale

  return {
    pitchDeg,
    earthRadius,
    axisHalfPx,
    equator: equatorArc(earthRadius, pitchDeg),
    northPole,
    southPole,
    nearAxis: {
      pole: nearPole === northPole ? "north" : "south",
      startX: 0,
      startY: nearPole.y,
      tipX: 0,
      tipY: nearTipY,
      widthAtStart: nearWidthAtPole,
      widthAtTip: nearWidthAtTip,
      poleDotRadius: nearDot / 2,
      collarRadius: Math.max(nearDot * 0.42, nearWidthAtPole * 1.35),
      opacity: 1,
      points: taperedRodPoints(
        0,
        nearPole.y,
        nearTipY,
        nearWidthAtPole,
        nearWidthAtTip
      ),
    },
    farAxis: {
      pole: farPole === northPole ? "north" : "south",
      startX: 0,
      startY: 0,
      tipX: 0,
      tipY: farTipY,
      widthAtStart: farWidthAtCenter,
      widthAtTip: farWidthAtTip,
      poleDotRadius: farDot / 2,
      collarRadius: 0,
      opacity: 0.72,
      points: taperedRodPoints(0, 0, farTipY, farWidthAtCenter, farWidthAtTip),
    },
  }
}
