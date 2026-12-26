/** How much ground straight-down light covers. A slant covers more. */
export const STRAIGHT_DOWN_LIT_GROUND = 100

export const DIRECT_SUN_DEG = 0
export const INDIRECT_SUN_DEG = 55

/** Highest tilt on the step-5 angle control. */
export const SUNLIGHT_ANGLE_MAX_DEG = 75

/**
 * From this tilt up, the Indirect control is active on the step-5 angle.
 * Below it, Direct is active.
 */
export const INDIRECT_SUNLIGHT_FROM_DEG = 20

/**
 * Lit-ground size for sunlight tilted `angleFromStraightDownDeg` from straight down.
 * The light itself does not change. A slant spreads it over more ground.
 */
export function litGroundSize(angleFromStraightDownDeg: number): number {
  const angle = Math.min(
    SUNLIGHT_ANGLE_MAX_DEG,
    Math.max(0, angleFromStraightDownDeg)
  )
  const cos = Math.cos((angle * Math.PI) / 180)
  return Math.round(STRAIGHT_DOWN_LIT_GROUND / cos)
}

/**
 * Angle from straight down for a drag on the step-5 diagram.
 * dx is left of the hit point. dy is above the ground.
 * The beam only leans left, so a point on the right stays at 0.
 */
export function sunlightAngleFromOffset(dx: number, dy: number): number {
  const left = Math.max(0, dx)
  const up = Math.max(1, dy)
  const deg = (Math.atan2(left, up) * 180) / Math.PI
  return Math.round(Math.min(SUNLIGHT_ANGLE_MAX_DEG, deg))
}
