/** How much ground straight-down light covers. A slant covers more. */
export const STRAIGHT_DOWN_LIT_GROUND = 100

export const DIRECT_SUN_DEG = 0
export const INDIRECT_SUN_DEG = 55

/**
 * Lit-ground size for sunlight tilted `angleFromStraightDownDeg` from straight down.
 * The light itself does not change. A slant spreads it over more ground.
 */
export function litGroundSize(angleFromStraightDownDeg: number): number {
  const angle = Math.min(60, Math.max(0, angleFromStraightDownDeg))
  const cos = Math.cos((angle * Math.PI) / 180)
  return Math.round(STRAIGHT_DOWN_LIT_GROUND / cos)
}
