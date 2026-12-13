import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import {
  DEFAULT_TILT_DAY,
  TILT_YEAR_DAYS,
  parseTiltOverrides,
  serializeTiltOverrides,
  type TiltOverrides,
} from "@/lib/solar-system/tilt/tilt-model"

/** Validated `/solar-system/seasons` search. Omitted fields use the defaults. */
export type SeasonsRouteSearch = {
  /** Day of the teaching year. Omitted means the June solstice. */
  day?: number
  /** Catalog id. Omitted when Earth is selected. */
  body?: string
  /** Overrides only, such as `399:0,499:90`. */
  tilts?: string
}

/** Minimal search for links. June solstice, Earth, real tilts. */
export const SEASONS_PAGE_DEFAULT_LINK_SEARCH: SeasonsRouteSearch = {}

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

export function parseSeasonsRouteSearch(
  search: Record<string, unknown>
): SeasonsRouteSearch {
  const out: SeasonsRouteSearch = {}
  const day = parseDay(search.day)
  if (day != null) out.day = day
  const body = catalogBodyId(search.body)
  if (body) out.body = body
  if (typeof search.tilts === "string") {
    const tilts = serializeTiltOverrides(parseTiltOverrides(search.tilts))
    if (tilts) out.tilts = tilts
  }
  return out
}

export function seasonsDayFromSearch(search: SeasonsRouteSearch): number {
  return search.day ?? DEFAULT_TILT_DAY
}

export function serializeSeasonsPageSearch(state: {
  day: number
  selectedBodyId: string | null
  overrides: TiltOverrides
}): SeasonsRouteSearch {
  const out: SeasonsRouteSearch = {}
  const day = Math.round(state.day)
  if (day >= 1 && day <= TILT_YEAR_DAYS && day !== DEFAULT_TILT_DAY) {
    out.day = day
  }
  if (state.selectedBodyId && state.selectedBodyId !== EARTH_CATALOG_ID) {
    out.body = state.selectedBodyId
  }
  const tilts = serializeTiltOverrides(state.overrides)
  if (tilts) out.tilts = tilts
  return out
}
