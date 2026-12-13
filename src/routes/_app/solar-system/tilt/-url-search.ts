import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import {
  DEFAULT_TILT_DAY,
  TILT_YEAR_DAYS,
  parseTiltOverrides,
  serializeTiltOverrides,
  type TiltOverrides,
  type TiltSort,
} from "@/lib/solar-system/tilt/tilt-model"

/** Validated `/solar-system/tilt` search. Omitted fields use the defaults. */
export type TiltRouteSearch = {
  /**
   * Old seasons links. The page redirects these to `/solar-system/seasons`.
   * Not written by this page.
   */
  view?: "seasons"
  /** Kept only so a seasons redirect can pass the day along. */
  day?: number
  /** Catalog id. Omitted when Earth is selected. */
  body?: string
  /** Omitted means from the Sun. */
  sort?: TiltSort
  /** Overrides only, such as `399:0,499:90`. */
  tilts?: string
}

/** Minimal search for links. From the Sun, Earth, real tilts. */
export const TILT_PAGE_DEFAULT_LINK_SEARCH: TiltRouteSearch = {}

function catalogBodyId(value: unknown): string | undefined {
  const id =
    typeof value === "number" && Number.isInteger(value)
      ? String(value)
      : typeof value === "string"
        ? value.trim()
        : ""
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
  if (search.view === "seasons") {
    out.view = "seasons"
    const day = parseDay(search.day)
    if (day != null) out.day = day
  }
  const body = catalogBodyId(search.body)
  if (body) out.body = body
  if (search.view !== "seasons" && search.sort === "tilt") out.sort = "tilt"
  if (typeof search.tilts === "string") {
    const tilts = serializeTiltOverrides(parseTiltOverrides(search.tilts))
    if (tilts) out.tilts = tilts
  }
  return out
}

export function tiltSortFromSearch(search: TiltRouteSearch): TiltSort {
  return search.sort === "tilt" ? "tilt" : "sun"
}

export function serializeTiltPageSearch(state: {
  selectedBodyId: string | null
  sort: TiltSort
  overrides: TiltOverrides
}): TiltRouteSearch {
  const out: TiltRouteSearch = {}
  if (state.selectedBodyId && state.selectedBodyId !== EARTH_CATALOG_ID) {
    out.body = state.selectedBodyId
  }
  if (state.sort === "tilt") out.sort = "tilt"
  const tilts = serializeTiltOverrides(state.overrides)
  if (tilts) out.tilts = tilts
  return out
}
