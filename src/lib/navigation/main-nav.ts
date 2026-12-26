import { SYSTEM_REGISTRY } from "@/lib/solar-system/systems/system-registry"
import {
  DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH,
  type DayLengthRouteSearch,
} from "@/routes/_app/solar-system/day-length/-url-search"
import {
  SIZE_PAGE_DEFAULT_LINK_SEARCH,
  type SizeRouteSearch,
} from "@/routes/_app/solar-system/size/-url-search"
import {
  ORBITS_PAGE_DEFAULT_LINK_SEARCH,
  type OrbitsRouteSearch,
} from "@/routes/_app/solar-system/orbits/-url-search"
import {
  SEASONS_LESSON_DEFAULT_LINK_SEARCH,
  type SeasonsLessonRouteSearch,
} from "@/routes/_app/lessons/seasons/-url-search"
import {
  SEASONS_PAGE_DEFAULT_LINK_SEARCH,
  type SeasonsRouteSearch,
} from "@/routes/_app/solar-system/seasons/-url-search"
import {
  TILT_PAGE_DEFAULT_LINK_SEARCH,
  type TiltRouteSearch,
} from "@/routes/_app/solar-system/tilt/-url-search"
import {
  MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH,
  type MoonPhasesLessonRouteSearch,
} from "@/routes/_app/lessons/moon-phases/-url-search"
import {
  MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH,
  type MoonPhasesRouteSearch,
} from "@/routes/_app/solar-system/moon-phases/-url-search"

type MainNavSearch =
  | SizeRouteSearch
  | DayLengthRouteSearch
  | TiltRouteSearch
  | SeasonsLessonRouteSearch
  | SeasonsRouteSearch
  | MoonPhasesLessonRouteSearch
  | MoonPhasesRouteSearch
  | OrbitsRouteSearch

export type MainNavChildLink = {
  to: string
  label: string
  /** When set, passed to TanStack `<Link search={…}>` (required for routes with `validateSearch`). */
  search?: MainNavSearch
  hash?: string
  /** Path params for dynamic routes, such as `{ systemId: "earth" }`. */
  params?: Record<string, string>
  /** Shown in the menu, but not a link. */
  disabled?: boolean
  /** Short label on the right of the row, such as "Coming soon". */
  badge?: string
}

export type MainNavLink = {
  kind: "link"
  to: string
  label: string
  hash?: string
  search?: MainNavSearch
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

const planetSystems: MainNavChildLink[] = SYSTEM_REGISTRY.filter(
  (entry) => entry.hostKind === "planet"
).map(systemLink)

const dwarfPlanetSystems: MainNavChildLink[] = SYSTEM_REGISTRY.filter(
  (entry) => entry.hostKind === "dwarf"
).map(systemLink)

export const mainNav: MainNavEntry[] = [
  { kind: "link", to: "/", label: "Home" },
  {
    kind: "group",
    label: "Concepts",
    items: [
      {
        to: "/solar-system/size",
        label: "Size",
        search: SIZE_PAGE_DEFAULT_LINK_SEARCH,
      },
      { to: "/solar-system/distance", label: "Distance" },
      {
        to: "/solar-system/orbits",
        label: "Orbits",
        search: ORBITS_PAGE_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/solar-system/tilt",
        label: "Tilt",
        search: TILT_PAGE_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/solar-system/seasons",
        label: "Seasons",
        search: SEASONS_PAGE_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/solar-system/moon-phases",
        label: "Moon phases",
        search: MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/solar-system/day-length",
        label: "Day length",
        search: DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH,
      },
    ],
  },
  {
    kind: "group",
    label: "Lessons",
    items: [
      {
        to: "/lessons/seasons",
        label: "Seasons",
        search: SEASONS_LESSON_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/lessons/moon-phases",
        label: "Moon phases",
        search: MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH,
      },
    ],
  },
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
  { kind: "link", to: "/about", label: "About" },
  {
    kind: "group",
    label: "Teachers",
    items: [
      { to: "/teachers/scale-prints", label: "Scale prints" },
      { to: "/teachers/classroom-demos", label: "Classroom demos" },
      { to: "/teachers/diagrams", label: "Diagrams" },
    ],
  },
]
