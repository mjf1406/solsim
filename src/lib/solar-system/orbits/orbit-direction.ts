import { EMPTY_PLANETARY_SYSTEMS_CATALOG } from "@/lib/solar-system/systems/system-catalog"
import { buildPlanetarySystemModel } from "@/lib/solar-system/systems/system-model"
import { SYSTEM_REGISTRY } from "@/lib/solar-system/systems/system-registry"
import { analyzeSystem } from "@/lib/solar-system/systems/system-science"
import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import type { DistanceBody } from "@/routes/_app/solar-system/distance/-data"

/** Sun-orbiters with inclination past 90° travel the opposite way. */
export function sunOrbiterIsRetrograde(body: DistanceBody): boolean {
  if (body.kind === "moon" || body.kind === "star") return false
  const inclinationDeg = body.raw?.elements?.i_deg
  return (
    inclinationDeg != null &&
    Number.isFinite(inclinationDeg) &&
    inclinationDeg > 90
  )
}

/**
 * Moon catalog ids that `analyzeSystem` labels retrograde.
 * Unknown direction stays prograde.
 */
export function retrogradeMoonCatalogIds(
  json: SolarSystemJson
): ReadonlySet<string> {
  const ids = new Set<string>()
  for (const entry of SYSTEM_REGISTRY) {
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      entry.slug
    )
    if (!model) continue
    for (const moon of analyzeSystem(model).moons) {
      if (moon.direction === "retrograde") ids.add(moon.id)
    }
  }
  return ids
}

/** True when this body should travel clockwise on the top-down map. */
export function orbitIsRetrograde(
  body: DistanceBody,
  retrogradeMoonIds: ReadonlySet<string>
): boolean {
  if (body.kind === "moon") return retrogradeMoonIds.has(body.row.id)
  return sunOrbiterIsRetrograde(body)
}
