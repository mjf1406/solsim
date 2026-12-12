import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"

export type SystemSlug =
  | "mercury"
  | "venus"
  | "earth"
  | "mars"
  | "jupiter"
  | "saturn"
  | "uranus"
  | "neptune"
  | "ceres"
  | "pluto"
  | "haumea"
  | "makemake"
  | "eris"

export type SystemHostKind = "planet" | "dwarf"

export type SystemRegistryEntry = {
  slug: SystemSlug
  /** Horizons catalog id of the host body. */
  catalogId: string
  name: string
  hostKind: SystemHostKind
}

export const SYSTEM_REGISTRY: readonly SystemRegistryEntry[] = [
  {
    slug: "mercury",
    catalogId: "199",
    name: "Mercury",
    hostKind: "planet",
  },
  {
    slug: "venus",
    catalogId: "299",
    name: "Venus",
    hostKind: "planet",
  },
  {
    slug: "earth",
    catalogId: "399",
    name: "Earth",
    hostKind: "planet",
  },
  {
    slug: "mars",
    catalogId: "499",
    name: "Mars",
    hostKind: "planet",
  },
  {
    slug: "jupiter",
    catalogId: "599",
    name: "Jupiter",
    hostKind: "planet",
  },
  {
    slug: "saturn",
    catalogId: "699",
    name: "Saturn",
    hostKind: "planet",
  },
  {
    slug: "uranus",
    catalogId: "799",
    name: "Uranus",
    hostKind: "planet",
  },
  {
    slug: "neptune",
    catalogId: "899",
    name: "Neptune",
    hostKind: "planet",
  },
  {
    slug: "ceres",
    catalogId: "1",
    name: "Ceres",
    hostKind: "dwarf",
  },
  {
    slug: "pluto",
    catalogId: "999",
    name: "Pluto",
    hostKind: "dwarf",
  },
  {
    slug: "haumea",
    catalogId: "136108",
    name: "Haumea",
    hostKind: "dwarf",
  },
  {
    slug: "makemake",
    catalogId: "136472",
    name: "Makemake",
    hostKind: "dwarf",
  },
  {
    slug: "eris",
    catalogId: "136199",
    name: "Eris",
    hostKind: "dwarf",
  },
]

const BY_SLUG = new Map(SYSTEM_REGISTRY.map((entry) => [entry.slug, entry]))
const BY_CATALOG_ID = new Map(
  SYSTEM_REGISTRY.map((entry) => [entry.catalogId, entry])
)

export function isSystemSlug(value: string): value is SystemSlug {
  return BY_SLUG.has(value as SystemSlug)
}

export function systemBySlug(slug: string): SystemRegistryEntry | undefined {
  return BY_SLUG.get(slug as SystemSlug)
}

export function systemByCatalogId(
  catalogId: string
): SystemRegistryEntry | undefined {
  return BY_CATALOG_ID.get(catalogId)
}

export function systemSymbolHref(entry: SystemRegistryEntry): string | null {
  return planetSymbolHrefForDisplayName(entry.name)
}
