/** Curated student facts, keyed by Horizons body id. Safe to edit in the JSON. */
export const PLANETARY_FACTS_URL = "/data/planetary_facts.json"

export type PlanetFactKind = "planet" | "dwarf"

export type MoonFactEntry = {
  id: string
  name: string
  facts: string[]
}

export type PlanetFactEntry = {
  id: string
  name: string
  kind: PlanetFactKind
  facts: string[]
  moons?: MoonFactEntry[]
}

export type PlanetaryFactsCatalog = {
  systems: PlanetFactEntry[]
}

export const EMPTY_PLANETARY_FACTS: PlanetaryFactsCatalog = {
  systems: [],
}

export async function fetchPlanetaryFactsCatalog(): Promise<PlanetaryFactsCatalog> {
  const res = await fetch(PLANETARY_FACTS_URL)
  if (!res.ok) {
    throw new Error(`Failed to load planetary facts (${res.status})`)
  }
  const json = (await res.json()) as PlanetaryFactsCatalog
  return { systems: json.systems ?? [] }
}

/** Three cool facts for a host or moon. Empty when this body has no entry yet. */
export function factsForBody(
  catalog: PlanetaryFactsCatalog,
  catalogId: string
): string[] {
  for (const system of catalog.systems) {
    if (system.id === catalogId) return system.facts ?? []
    for (const moon of system.moons ?? []) {
      if (moon.id === catalogId) return moon.facts ?? []
    }
  }
  return []
}
