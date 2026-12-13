import type { SatelliteDisplayFilter } from "./satellite-filter"
import type { SystemSlug } from "./system-registry"

/** Matches the orbit polyline step count on the system canvas. */
export const ORBIT_LINE_STEPS = 72

/** One frame of orbit lines may take this long and still count as smooth. */
export const MOON_FRAME_BUDGET_MS = 12

/**
 * Below this many other moons, skip the timing check.
 * Uranus and Neptune stay under it. Jupiter and Saturn do not.
 */
export const MOON_PROBE_MIN_COUNT = 40

const GAS_GIANT_SLUGS = new Set<SystemSlug>([
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
])

export function isGasGiantSlug(slug: string): slug is SystemSlug {
  return GAS_GIANT_SLUGS.has(slug as SystemSlug)
}

export function countOtherMoons(
  systems: readonly { satellites: readonly { category: string }[] }[]
): number {
  let count = 0
  for (const system of systems) {
    for (const satellite of system.satellites) {
      if (satellite.category === "otherMoon") count += 1
    }
  }
  return count
}

export function otherMoonsNeedProbe(
  hostSlug: string,
  otherMoonCount: number
): boolean {
  return isGasGiantSlug(hostSlug) && otherMoonCount >= MOON_PROBE_MIN_COUNT
}

/**
 * Stand-in for one canvas frame: a 72-point orbit line per moon.
 * Returns the character count so the work cannot be skipped.
 */
export function orbitLineFrameWork(moonCount: number): number {
  let chars = 0
  for (let moon = 0; moon < moonCount; moon += 1) {
    let line = ""
    const radius = 1000 + moon
    for (let step = 0; step < ORBIT_LINE_STEPS; step += 1) {
      const angle = (step / ORBIT_LINE_STEPS) * Math.PI * 2
      if (line) line += " "
      line += `${(Math.cos(angle) * radius).toFixed(1)},${(Math.sin(angle) * radius).toFixed(1)}`
    }
    chars += line.length
  }
  return chars
}

export function measureOrbitLineFrameMs(moonCount: number): number {
  const start = performance.now()
  const chars = orbitLineFrameWork(moonCount)
  const elapsed = performance.now() - start
  if (chars < 0) return Number.POSITIVE_INFINITY
  return elapsed
}

export function moonCountFitsBudget(
  elapsedMs: number,
  budgetMs = MOON_FRAME_BUDGET_MS
): boolean {
  return elapsedMs <= budgetMs
}

export function hideOtherMoons(
  filter: SatelliteDisplayFilter
): SatelliteDisplayFilter {
  if (filter.kindVisibility.otherMoon === "hidden") return filter
  return {
    kindVisibility: { ...filter.kindVisibility, otherMoon: "hidden" },
  }
}

export function moonGuardExplanation(
  hostName: string,
  moonCount: number
): string {
  const count = moonCount.toLocaleString("en-US")
  return `This device cannot draw all ${count} moons of ${hostName} smoothly. The control that shows every moon stays off. Major moons stay on.`
}
