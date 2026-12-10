import { formatLightTimeFromKm } from "@/lib/solar-system/distance/distance-units"
import { SUN_DIAMETER_KM } from "@/lib/solar-system/scale/scale-presets"
import type { DistanceBody } from "@/routes/_app/solar-system/distance/-data"

/** Mean Earth diameter used when the catalog row is missing. */
export const FALLBACK_EARTH_DIAMETER_KM = 12_756

export type BodyDistanceMeasure = {
  bodyAId: string
  bodyBId: string
  bodyAName: string
  bodyBName: string
  leftKm: number
  rightKm: number
  gapKm: number
  lightTimeLabel: string
  earthsAcross: number
  sunsAcross: number
}

/** Catalog id → km from the Sun for planets and dwarf planets. */
export function parentKmByCatalogId(
  bodies: readonly DistanceBody[]
): Map<string, number> {
  const map = new Map<string, number>()
  for (const body of bodies) {
    if (body.kind !== "planet" && body.kind !== "dwarf") continue
    if (!Number.isFinite(body.distanceFromSunKm)) continue
    map.set(body.row.id, body.distanceFromSunKm)
  }
  return map
}

/**
 * Km from the Sun used on the distance strip.
 * Moons sit at the parent's Sun distance plus their orbit around the parent.
 */
export function bodyWorldKm(
  body: DistanceBody,
  parents: ReadonlyMap<string, number>
): number | null {
  if (body.kind === "moon" && body.parentPlanetId) {
    const parentKm = parents.get(body.parentPlanetId)
    if (parentKm == null || !Number.isFinite(parentKm)) {
      return Number.isFinite(body.distanceFromSunKm)
        ? body.distanceFromSunKm
        : null
    }
    const orbit = body.moonOrbitKm
    return parentKm + (orbit != null && Number.isFinite(orbit) ? orbit : 0)
  }
  if (!Number.isFinite(body.distanceFromSunKm)) return null
  return body.distanceFromSunKm
}

export function computeBodyDistanceMeasure(
  bodyA: DistanceBody,
  bodyB: DistanceBody,
  bodies: readonly DistanceBody[]
): BodyDistanceMeasure | null {
  const parents = parentKmByCatalogId(bodies)
  const kmA = bodyWorldKm(bodyA, parents)
  const kmB = bodyWorldKm(bodyB, parents)
  if (kmA == null || kmB == null) return null
  const leftKm = Math.min(kmA, kmB)
  const rightKm = Math.max(kmA, kmB)
  const gapKm = rightKm - leftKm
  const earth = bodies.find(
    (body) => body.kind === "planet" && body.row.name === "Earth"
  )
  const sun = bodies.find((body) => body.kind === "star")
  const earthDiameter =
    earth && earth.row.diameterKm > 0
      ? earth.row.diameterKm
      : FALLBACK_EARTH_DIAMETER_KM
  const sunDiameter =
    sun && sun.row.diameterKm > 0 ? sun.row.diameterKm : SUN_DIAMETER_KM
  return {
    bodyAId: bodyA.canvasId,
    bodyBId: bodyB.canvasId,
    bodyAName: bodyA.row.name,
    bodyBName: bodyB.row.name,
    leftKm,
    rightKm,
    gapKm,
    lightTimeLabel: formatLightTimeFromKm(gapKm),
    earthsAcross: earthDiameter > 0 ? gapKm / earthDiameter : 0,
    sunsAcross: sunDiameter > 0 ? gapKm / sunDiameter : 0,
  }
}
