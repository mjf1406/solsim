/** Curated spacecraft and orbit bands, keyed by Horizons host id. */
export const PLANETARY_SYSTEMS_CATALOG_URL =
  "/data/planetary_systems_catalog.json"

export type CatalogArtificialSatellite = {
  id: string
  name: string
  /** Longest span, in km, used as the drawn diameter. */
  spanKm: number
  semiMajorAxisKm: number
  periodHours: number
  description: string
  referenceUrl: string
}

export type CatalogOrbitalBand = {
  id: string
  name: string
  innerAltitudeKm: number
  outerAltitudeKm: number
  description?: string
}

export type CatalogPlanetaryRing = {
  id: string
  name: string
  /** Distance from the host center to the inner edge, in km. */
  innerRadiusKm: number
  /** Distance from the host center to the outer edge, in km. */
  outerRadiusKm: number
  /** Catalog ids of moons that orbit at a ring edge. */
  shepherdMoonIds?: string[]
  description?: string
}

export type CatalogSystemEntry = {
  artificialSatellites?: CatalogArtificialSatellite[]
  orbitalBands?: CatalogOrbitalBand[]
  planetaryRings?: CatalogPlanetaryRing[]
}

export type PlanetarySystemsCatalog = {
  systems: Record<string, CatalogSystemEntry>
}

export const EMPTY_PLANETARY_SYSTEMS_CATALOG: PlanetarySystemsCatalog = {
  systems: {},
}

export async function fetchPlanetarySystemsCatalog(): Promise<PlanetarySystemsCatalog> {
  const res = await fetch(PLANETARY_SYSTEMS_CATALOG_URL)
  if (!res.ok) {
    throw new Error(`Failed to load planetary systems catalog (${res.status})`)
  }
  const json = (await res.json()) as PlanetarySystemsCatalog
  return { systems: json.systems ?? {} }
}
