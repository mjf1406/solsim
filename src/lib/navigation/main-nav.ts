import { SYSTEM_REGISTRY } from "@/lib/solar-system/systems/system-registry"
import { LESSON_SEQUENCES, type LessonPath } from "@/lib/lessons/sequence"
import { LESSON_DEFAULT_LINK_SEARCH } from "@/lib/lessons/url-search"
import {
  DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH,
  type DayLengthRouteSearch,
} from "@/routes/_app/concepts/day-length/-url-search"
import {
  SIZE_PAGE_DEFAULT_LINK_SEARCH,
  type SizeRouteSearch,
} from "@/routes/_app/concepts/size/-url-search"
import {
  ORBITS_PAGE_DEFAULT_LINK_SEARCH,
  type OrbitsRouteSearch,
} from "@/routes/_app/concepts/orbits/-url-search"
import {
  SEASONS_LESSON_DEFAULT_LINK_SEARCH,
  type SeasonsLessonRouteSearch,
} from "@/routes/_app/lessons/seasons/-url-search"
import {
  SEASONS_PAGE_DEFAULT_LINK_SEARCH,
  type SeasonsRouteSearch,
} from "@/routes/_app/concepts/seasons/-url-search"
import {
  TILT_PAGE_DEFAULT_LINK_SEARCH,
  type TiltRouteSearch,
} from "@/routes/_app/concepts/tilt/-url-search"
import {
  MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH,
  type MoonPhasesLessonRouteSearch,
} from "@/routes/_app/lessons/moon-phases/-url-search"
import {
  MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH,
  type MoonPhasesRouteSearch,
} from "@/routes/_app/concepts/moon-phases/-url-search"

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
  /** 1-based position within a lesson sequence. */
  number?: number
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

export type MainNavSection = {
  id: string
  label: string
  items: MainNavChildLink[]
}

export type MainNavGroup = {
  kind: "group"
  label: string
  items: MainNavChildLink[]
  sections?: MainNavSection[]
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

function lessonSearch(to: LessonPath): MainNavSearch {
  if (to === "/lessons/seasons") return SEASONS_LESSON_DEFAULT_LINK_SEARCH
  if (to === "/lessons/moon-phases") {
    return MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH
  }
  return LESSON_DEFAULT_LINK_SEARCH
}

export const LESSON_SECTIONS: MainNavSection[] = LESSON_SEQUENCES.map(
  (sequence) => ({
    id: sequence.id,
    label: sequence.label,
    items:
      sequence.lessons.length > 0
        ? sequence.lessons.map((lesson, index) => ({
            to: lesson.to,
            label: lesson.label,
            number: index + 1,
            search: lessonSearch(lesson.to),
          }))
        : [
            {
              to: `#${sequence.id}`,
              label: "Coming soon",
              disabled: true,
              badge: "Coming soon",
            },
          ],
  })
)

export const LESSON_LINKS: MainNavChildLink[] = LESSON_SECTIONS.flatMap(
  (section) => section.items
)

export const mainNav: MainNavEntry[] = [
  { kind: "link", to: "/", label: "Home" },
  {
    kind: "group",
    label: "Concepts",
    items: [
      {
        to: "/concepts/size",
        label: "Size",
        search: SIZE_PAGE_DEFAULT_LINK_SEARCH,
      },
      { to: "/concepts/distance", label: "Distance" },
      {
        to: "/concepts/orbits",
        label: "Orbits",
        search: ORBITS_PAGE_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/concepts/tilt",
        label: "Tilt",
        search: TILT_PAGE_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/concepts/seasons",
        label: "Seasons",
        search: SEASONS_PAGE_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/concepts/moon-phases",
        label: "Moon phases",
        search: MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH,
      },
      {
        to: "/concepts/day-length",
        label: "Day length",
        search: DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH,
      },
    ],
  },
  {
    kind: "group",
    label: "Lessons",
    items: LESSON_LINKS,
    sections: LESSON_SECTIONS,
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
      { to: "/teachers/activities", label: "Activities" },
      { to: "/teachers/classroom-demos", label: "Classroom demos" },
      { to: "/teachers/diagrams", label: "Diagrams" },
      { to: "/teachers/worksheets", label: "Worksheets" },
    ],
  },
]
