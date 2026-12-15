import {
  SEASONS_3D_DEFAULT_TILT,
  type Seasons3dView,
} from "@/lib/solar-system/tilt/seasons-3d-math"
import {
  JUNE_SOLSTICE_DAY,
  TILT_YEAR_DAYS,
} from "@/lib/solar-system/tilt/tilt-model"

/** Validated `/solar-system/seasons` search. Omitted fields use the defaults. */
export type SeasonsRouteSearch = {
  /** Day of the teaching year. Omitted means the June solstice. */
  day?: number
  /** Axial tilt in degrees, one decimal. Omitted means 23.4°. */
  tilt?: number
  /** Omitted means the full orbit view. */
  view?: Exclude<Seasons3dView, "orbit">
}

/** Minimal search for links. June solstice, Earth's tilt, orbit view. */
export const SEASONS_PAGE_DEFAULT_LINK_SEARCH: SeasonsRouteSearch = {}

const DEFAULT_TILT_TENTHS = Math.round(SEASONS_3D_DEFAULT_TILT * 10)

function wholeNumber(value: unknown): number | undefined {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN
  if (!Number.isFinite(n)) return undefined
  return Math.round(n)
}

function parseDay(value: unknown): number | undefined {
  const n = wholeNumber(value)
  if (n == null || n < 1 || n > TILT_YEAR_DAYS || n === JUNE_SOLSTICE_DAY) {
    return undefined
  }
  return n
}

function parseTilt(value: unknown): number | undefined {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN
  if (!Number.isFinite(n)) return undefined
  const tenths = Math.round(n * 10)
  if (tenths < 0 || tenths > 900 || tenths === DEFAULT_TILT_TENTHS) {
    return undefined
  }
  return tenths / 10
}

export function parseSeasonsRouteSearch(
  search: Record<string, unknown>
): SeasonsRouteSearch {
  const out: SeasonsRouteSearch = {}
  const day = parseDay(search.day)
  if (day != null) out.day = day
  const tilt = parseTilt(search.tilt)
  if (tilt != null) out.tilt = tilt
  if (search.view === "earth" || search.view === "pole") out.view = search.view
  return out
}

export function seasonsDayFromSearch(search: SeasonsRouteSearch): number {
  return search.day ?? JUNE_SOLSTICE_DAY
}

export function seasonsTiltFromSearch(search: SeasonsRouteSearch): number {
  return search.tilt ?? SEASONS_3D_DEFAULT_TILT
}

export function seasonsViewFromSearch(
  search: SeasonsRouteSearch
): Seasons3dView {
  return search.view ?? "orbit"
}

export function serializeSeasonsPageSearch(state: {
  day: number
  tilt: number
  view: Seasons3dView
}): SeasonsRouteSearch {
  const out: SeasonsRouteSearch = {}
  const day = Math.round(state.day)
  if (day >= 1 && day <= TILT_YEAR_DAYS && day !== JUNE_SOLSTICE_DAY) {
    out.day = day
  }
  const tenths = Math.round(state.tilt * 10)
  if (tenths >= 0 && tenths <= 900 && tenths !== DEFAULT_TILT_TENTHS) {
    out.tilt = tenths / 10
  }
  if (state.view === "earth" || state.view === "pole") out.view = state.view
  return out
}
