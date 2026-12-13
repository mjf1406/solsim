/**
 * The inner or outer group with more moons.
 * Equal counts, including both zero, warn on neither.
 */
export function heavierMoonGroup(
  innerCount: number,
  outerCount: number
): "innerMoon" | "outerMoon" | null {
  if (innerCount > outerCount) return "innerMoon"
  if (outerCount > innerCount) return "outerMoon"
  return null
}
