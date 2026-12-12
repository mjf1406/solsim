import { SYSTEM_REGISTRY } from "@/lib/solar-system/systems/system-registry"
import {
  SIZE_PAGE_DEFAULT_LINK_SEARCH,
  type SizeRouteSearch,
} from "@/routes/_app/solar-system/size/-url-search"

export type MainNavChildLink = {
  to: string
  label: string
  /** When set, passed to TanStack `<Link search={…}>` (required for routes with `validateSearch`). */
  search?: SizeRouteSearch
  hash?: string
  /** Path params for dynamic routes, such as `{ systemId: "earth" }`. */
  params?: Record<string, string>
}

export type MainNavLink = {
  kind: "link"
  to: string
  label: string
  hash?: string
  search?: SizeRouteSearch
  params?: Record<string, string>
}

export type MainNavGroup = {
  kind: "group"
  label: string
  items: MainNavChildLink[]
}

export type MainNavEntry = MainNavLink | MainNavGroup

const systemLink = (
  entry: (typeof SYSTEM_REGISTRY)[number]
): MainNavChildLink => ({
  to: "/solar-system/systems/$systemId",
  label: entry.name,
  params: { systemId: entry.slug },
})

const readySystems = SYSTEM_REGISTRY.filter((entry) => entry.status === "ready")

const planetSystems: MainNavChildLink[] = readySystems
  .filter((entry) => entry.hostKind === "planet")
  .map(systemLink)

const dwarfPlanetSystems: MainNavChildLink[] = readySystems
  .filter((entry) => entry.hostKind === "dwarf")
  .map(systemLink)

export const mainNav: MainNavEntry[] = [
  { kind: "link", to: "/", label: "Home" },
  {
    kind: "link",
    to: "/solar-system/size",
    label: "Size",
    search: SIZE_PAGE_DEFAULT_LINK_SEARCH,
  },
  { kind: "link", to: "/solar-system/distance", label: "Distance" },
  {
    kind: "group",
    label: "Planets",
    items: planetSystems,
  },
  {
    kind: "group",
    label: "Dwarf planets",
    items: dwarfPlanetSystems,
  },
  {
    kind: "group",
    label: "Lessons",
    items: [{ to: "/lessons/scale", label: "Scale" }],
  },
  { kind: "link", to: "/about", label: "About" },
  {
    kind: "group",
    label: "Teachers",
    items: [{ to: "/teachers/scale-prints", label: "Scale prints" }],
  },
]
