import { JUPITER_TROJAN_ID_SET } from "@/lib/solar-system/orbits/jupiter-trojans"
import { massKgFromPhysical } from "@/lib/solar-system/size/body-size-math"
import {
  diameterKm,
  type CatalogBody,
  type SizePageModel,
  type SizeRow,
  type SolarSystemJson,
} from "@/routes/_app/solar-system/size/-data"

function asteroidRow(body: CatalogBody): SizeRow | null {
  const d = diameterKm(body.physical)
  if (d == null || !Number.isFinite(d) || !(d > 0)) return null
  const a = body.elements?.a_au
  return {
    id: body.id,
    name: body.name,
    diameterKm: d,
    radiusKm: d / 2,
    massKg: massKgFromPhysical(body.physical),
    semiMajorAxisAu:
      typeof a === "number" && Number.isFinite(a) && a >= 0 ? a : null,
  }
}

/**
 * Size-page model plus the named Jupiter Trojans.
 * Size and Distance keep the largest-five asteroid slice.
 */
export function withOrbitsAsteroidExtras(
  model: SizePageModel,
  json: SolarSystemJson
): SizePageModel {
  const seen = new Set(model.asteroids.map((row) => row.id))
  const extras: SizeRow[] = []
  for (const body of json.categories.asteroids ?? []) {
    if (!JUPITER_TROJAN_ID_SET.has(body.id) || seen.has(body.id)) continue
    const row = asteroidRow(body)
    if (!row) continue
    extras.push(row)
    seen.add(body.id)
  }
  if (extras.length === 0) return model
  return {
    ...model,
    asteroids: [...model.asteroids, ...extras],
  }
}
