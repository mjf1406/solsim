import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import {
  DEFAULT_TILT_DAY,
  TILT_YEAR_DAYS,
  parseTiltOverrides,
  serializeTiltOverrides,
  type TiltOverrides,
  type TiltSort,
} from "@/lib/solar-system/tilt/tilt-model"

export type TiltView = "seasons" | "compare"

/** Validated `/solar-system/tilt` search. Omitted fields use the defaults. */
export type TiltRouteSearch = {
  /** Omitted means the seasons diagram. */
  view?: TiltView
  /** Day of the teaching year. Omitted means the June solstice. */
  day?: number
  /** Catalog id. Omitted when Earth is selected. */
  body?: string
  /** Omitted means sort by tilt angle. */
  sort?: TiltSort
  /** Overrides only, such as `399:0,499:90`. */
  tilts?: string
}

/** Minimal search for links. Seasons view, Earth, real tilts. */
export const TILT_PAGE_DEFAULT_LINK_SEARCH: TiltRouteSearch = {}

function catalogBodyId(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const id = value.trim()
  if (!/^\d+$/.test(id) || id === EARTH_CATALOG_ID) return undefined
  return id
}

function parseDay(value: unknown): number | undefined {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN
  if (!Number.isFinite(n)) return undefined
  const day = Math.round(n)
  if (day < 1 || day > TILT_YEAR_DAYS || day === DEFAULT_TILT_DAY) {
    return undefined
  }
  return day
}

export function parseTiltRouteSearch(
  search: Record<string, unknown>
): TiltRouteSearch {
  const out: TiltRouteSearch = {}
  if (search.view === "compare") out.view = "compare"
  const day = parseDay(search.day)
  if (day != null) out.day = day
  const body = catalogBodyId(search.body)
  if (body) out.body = body
  if (search.sort === "sun") out.sort = "sun"
  if (typeof search.tilts === "string") {
    const tilts = serializeTiltOverrides(parseTiltOverrides(search.tilts))
    if (tilts) out.tilts = tilts
  }
  return out
}

export function tiltViewFromSearch(search: TiltRouteSearch): TiltView {
  return search.view === "compare" ? "compare" : "seasons"
}

export function tiltSortFromSearch(search: TiltRouteSearch): TiltSort {
  return search.sort === "sun" ? "sun" : "tilt"
}

export function tiltDayFromSearch(search: TiltRouteSearch): number {
  return search.day ?? DEFAULT_TILT_DAY
}

export function serializeTiltPageSearch(state: {
  view: TiltView
  day: number
  selectedBodyId: string | null
  sort: TiltSort
  overrides: TiltOverrides
}): TiltRouteSearch {
  const out: TiltRouteSearch = {}
  if (state.view === "compare") out.view = "compare"
  const day = Math.round(state.day)
  if (day >= 1 && day <= TILT_YEAR_DAYS && day !== DEFAULT_TILT_DAY) {
    out.day = day
  }
  if (state.selectedBodyId && state.selectedBodyId !== EARTH_CATALOG_ID) {
    out.body = state.selectedBodyId
  }
  if (state.sort === "sun") out.sort = "sun"
  const tilts = serializeTiltOverrides(state.overrides)
  if (tilts) out.tilts = tilts
  return out
}
