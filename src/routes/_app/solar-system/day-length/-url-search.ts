import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import type {
  DayLengthSort,
  DayLengthVisibility,
} from "@/lib/solar-system/day-length/day-length-model"

/** Validated `/solar-system/day-length` search. Omitted fields use the defaults. */
export type DayLengthRouteSearch = {
  /** Catalog id. Omitted when Earth is selected. */
  body?: string
  /** Omitted means planets are shown. */
  planets?: "off"
  /** Omitted means dwarf planets are hidden. */
  dwarfs?: "on"
  /** Omitted means moons are hidden. */
  moons?: "on"
  /** Omitted means distance from the Sun. */
  sort?: "rotation"
}

/** Minimal search for links. Planets on, Earth selected. */
export const DAY_LENGTH_PAGE_DEFAULT_LINK_SEARCH: DayLengthRouteSearch = {}

const KIND_PRESETS: { label: string; visibility: DayLengthVisibility }[] = [
  {
    label: "Planets",
    visibility: { planets: true, dwarfs: false, moons: false },
  },
  {
    label: "Dwarfs",
    visibility: { planets: false, dwarfs: true, moons: false },
  },
  {
    label: "Moons",
    visibility: { planets: false, dwarfs: false, moons: true },
  },
  {
    label: "All",
    visibility: { planets: true, dwarfs: true, moons: true },
  },
]

export const DAY_LENGTH_PRESET_BUTTON_WIDTH_REF = "Planets"

function sameVisibility(
  a: DayLengthVisibility,
  b: DayLengthVisibility
): boolean {
  return a.planets === b.planets && a.dwarfs === b.dwarfs && a.moons === b.moons
}

export function dayLengthPresetLabel(visibility: DayLengthVisibility): string {
  return (
    KIND_PRESETS.find((preset) => sameVisibility(preset.visibility, visibility))
      ?.label ?? "Custom"
  )
}

export function cycleDayLengthVisibility(
  visibility: DayLengthVisibility
): DayLengthVisibility {
  const index = KIND_PRESETS.findIndex((preset) =>
    sameVisibility(preset.visibility, visibility)
  )
  const next = KIND_PRESETS[(index + 1) % KIND_PRESETS.length]!
  return { ...next.visibility }
}

function catalogBodyId(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const id = value.trim()
  if (!id || id === EARTH_CATALOG_ID) return undefined
  return id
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
  return {
    planets: search.planets !== "off",
    dwarfs: search.dwarfs === "on",
    moons: search.moons === "on",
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
  if (state.visibility.moons) out.moons = "on"
  if (state.sort === "rotation") out.sort = "rotation"
  return out
}
