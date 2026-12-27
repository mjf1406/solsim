import {
  DAY_LENGTH_VISIBILITY_DEFAULT,
  dayLengthAnyMoonGroupOn,
  dayLengthMoonGroupsOn,
  withAllDayLengthMoonGroups,
  type DayLengthSort,
  type DayLengthVisibility,
} from "@/lib/solar-system/day-length/day-length-model"
import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"

/** Validated `/concepts/day-length` search. Omitted fields use the defaults. */
export type DayLengthRouteSearch = {
  /** Catalog id. Omitted when Earth is selected. */
  body?: string
  /** Omitted means planets are shown. */
  planets?: "off"
  /** Omitted means dwarf planets are hidden. */
  dwarfs?: "on"
  /** Omitted means every moon group is hidden, unless a group flag is on. */
  moons?: "on"
  earthMoon?: "on"
  major?: "on"
  inner?: "on"
  outer?: "on"
  dwarfMoons?: "on"
  /** Omitted means distance from the Sun. */
  sort?: "rotation"
}

/** Minimal search for links. Planets on, Earth selected. */
export const DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH: DayLengthRouteSearch = {}

type DayLengthPreset = { label: string; visibility: DayLengthVisibility }

function visibility(
  partial: Partial<DayLengthVisibility>
): DayLengthVisibility {
  return { ...DAY_LENGTH_VISIBILITY_DEFAULT, ...partial }
}

const NO_MOONS = {
  earthMoon: false,
  majorMoons: false,
  innerMoons: false,
  outerMoons: false,
  dwarfMoons: false,
} as const

const PLANETS_PRESETS: DayLengthPreset[] = [
  {
    label: "Planets",
    visibility: visibility({ planets: true, dwarfs: false, ...NO_MOONS }),
  },
  {
    label: "Moon",
    visibility: visibility({
      planets: true,
      dwarfs: false,
      ...NO_MOONS,
      earthMoon: true,
    }),
  },
  {
    label: "Major",
    visibility: visibility({
      planets: true,
      dwarfs: false,
      ...NO_MOONS,
      earthMoon: true,
      majorMoons: true,
    }),
  },
  {
    label: "Inner",
    visibility: visibility({
      planets: true,
      dwarfs: false,
      ...NO_MOONS,
      innerMoons: true,
    }),
  },
  {
    label: "Outer",
    visibility: visibility({
      planets: true,
      dwarfs: false,
      ...NO_MOONS,
      outerMoons: true,
    }),
  },
  {
    label: "Planet moons",
    visibility: visibility({
      planets: true,
      dwarfs: false,
      earthMoon: true,
      majorMoons: true,
      innerMoons: true,
      outerMoons: true,
      dwarfMoons: false,
    }),
  },
  {
    label: "Dwarfs",
    visibility: visibility({ planets: false, dwarfs: true, ...NO_MOONS }),
  },
  {
    label: "All",
    visibility: withAllDayLengthMoonGroups(
      visibility({ planets: true, dwarfs: true }),
      true
    ),
  },
]

const DWARF_PRESETS: DayLengthPreset[] = [
  {
    label: "Dwarfs",
    visibility: visibility({ planets: false, dwarfs: true, ...NO_MOONS }),
  },
  {
    label: "Dwarf moons",
    visibility: visibility({
      planets: false,
      dwarfs: true,
      ...NO_MOONS,
      dwarfMoons: true,
    }),
  },
  {
    label: "Planets",
    visibility: visibility({ planets: true, dwarfs: false, ...NO_MOONS }),
  },
]

const BOTH_PRESETS: DayLengthPreset[] = [
  {
    label: "Hosts",
    visibility: visibility({ planets: true, dwarfs: true, ...NO_MOONS }),
  },
  {
    label: "Moon",
    visibility: visibility({
      planets: true,
      dwarfs: true,
      ...NO_MOONS,
      earthMoon: true,
    }),
  },
  {
    label: "Major",
    visibility: visibility({
      planets: true,
      dwarfs: true,
      ...NO_MOONS,
      earthMoon: true,
      majorMoons: true,
    }),
  },
  {
    label: "Inner",
    visibility: visibility({
      planets: true,
      dwarfs: true,
      ...NO_MOONS,
      innerMoons: true,
    }),
  },
  {
    label: "Outer",
    visibility: visibility({
      planets: true,
      dwarfs: true,
      ...NO_MOONS,
      outerMoons: true,
    }),
  },
  {
    label: "Planet moons",
    visibility: visibility({
      planets: true,
      dwarfs: true,
      earthMoon: true,
      majorMoons: true,
      innerMoons: true,
      outerMoons: true,
      dwarfMoons: false,
    }),
  },
  {
    label: "All",
    visibility: withAllDayLengthMoonGroups(
      visibility({ planets: true, dwarfs: true }),
      true
    ),
  },
]

const ALL_PRESETS: DayLengthPreset[] = [
  ...PLANETS_PRESETS,
  ...DWARF_PRESETS,
  ...BOTH_PRESETS,
]

export const DAY_LENGTH_PRESET_BUTTON_WIDTH_REF = "Planet moons"

function sameVisibility(
  a: DayLengthVisibility,
  b: DayLengthVisibility
): boolean {
  return (
    a.planets === b.planets &&
    a.dwarfs === b.dwarfs &&
    a.earthMoon === b.earthMoon &&
    a.majorMoons === b.majorMoons &&
    a.innerMoons === b.innerMoons &&
    a.outerMoons === b.outerMoons &&
    a.dwarfMoons === b.dwarfMoons
  )
}

function cyclePresets(visibility: DayLengthVisibility): DayLengthPreset[] {
  if (visibility.planets && visibility.dwarfs) return BOTH_PRESETS
  if (!visibility.planets && visibility.dwarfs) return DWARF_PRESETS
  return PLANETS_PRESETS
}

export function dayLengthPresetLabel(visibility: DayLengthVisibility): string {
  return (
    ALL_PRESETS.find((preset) => sameVisibility(preset.visibility, visibility))
      ?.label ?? "Custom"
  )
}

export function cycleDayLengthVisibility(
  current: DayLengthVisibility
): DayLengthVisibility {
  const presets = cyclePresets(current)
  const index = presets.findIndex((preset) =>
    sameVisibility(preset.visibility, current)
  )
  if (index < 0) return { ...DAY_LENGTH_VISIBILITY_DEFAULT }
  const next = presets[(index + 1) % presets.length]!
  return { ...next.visibility }
}

function catalogBodyId(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const id = value.trim()
  if (!id || id === EARTH_CATALOG_ID) return undefined
  return id
}

function flagOn(value: unknown): boolean {
  return value === "on"
}

export function parseDayLengthRouteSearch(
  search: Record<string, unknown>
): DayLengthRouteSearch {
  const out: DayLengthRouteSearch = {}
  const body = catalogBodyId(search.body)
  if (body) out.body = body
  if (search.planets === "off") out.planets = "off"
  if (search.dwarfs === "on") out.dwarfs = "on"
  if (search.moons === "on") out.moons = "on"
  else {
    if (flagOn(search.earthMoon)) out.earthMoon = "on"
    if (flagOn(search.major)) out.major = "on"
    if (flagOn(search.inner)) out.inner = "on"
    if (flagOn(search.outer)) out.outer = "on"
    if (flagOn(search.dwarfMoons)) out.dwarfMoons = "on"
  }
  if (search.sort === "rotation") out.sort = "rotation"
  return out
}

export function dayLengthSortFromSearch(
  search: DayLengthRouteSearch
): DayLengthSort {
  return search.sort === "rotation" ? "rotation" : "sun"
}

export function visibilityFromSearch(
  search: DayLengthRouteSearch
): DayLengthVisibility {
  const allMoons = search.moons === "on"
  return {
    planets: search.planets !== "off",
    dwarfs: search.dwarfs === "on",
    earthMoon: allMoons || search.earthMoon === "on",
    majorMoons: allMoons || search.major === "on",
    innerMoons: allMoons || search.inner === "on",
    outerMoons: allMoons || search.outer === "on",
    dwarfMoons: allMoons || search.dwarfMoons === "on",
  }
}

export function serializeDayLengthPageSearch(state: {
  selectedBodyId: string | null
  visibility: DayLengthVisibility
  sort: DayLengthSort
}): DayLengthRouteSearch {
  const out: DayLengthRouteSearch = {}
  if (state.selectedBodyId && state.selectedBodyId !== EARTH_CATALOG_ID) {
    out.body = state.selectedBodyId
  }
  if (!state.visibility.planets) out.planets = "off"
  if (state.visibility.dwarfs) out.dwarfs = "on"
  if (dayLengthMoonGroupsOn(state.visibility)) out.moons = "on"
  else if (dayLengthAnyMoonGroupOn(state.visibility)) {
    if (state.visibility.earthMoon) out.earthMoon = "on"
    if (state.visibility.majorMoons) out.major = "on"
    if (state.visibility.innerMoons) out.inner = "on"
    if (state.visibility.outerMoons) out.outer = "on"
    if (state.visibility.dwarfMoons) out.dwarfMoons = "on"
  }
  if (state.sort === "rotation") out.sort = "rotation"
  return out
}
