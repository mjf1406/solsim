import {
  MARCH_EQUINOX_DAY,
  TILT_YEAR_DAYS,
} from "@/lib/solar-system/tilt/tilt-model"

/** Validated `/solar-system/seasons` search. Omitted fields use the defaults. */
export type SeasonsRouteSearch = {
  /** True when Earth is orbiting. Omitted means the four-season view. */
  orbit?: true
  /** Day of the teaching year while orbiting. Omitted means the March equinox. */
  day?: number
}

/** Minimal search for links. Four seasons, Earth not orbiting. */
export const SEASONS_PAGE_DEFAULT_LINK_SEARCH: SeasonsRouteSearch = {}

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
  if (n == null || n < 1 || n > TILT_YEAR_DAYS || n === MARCH_EQUINOX_DAY) {
    return undefined
  }
  return n
}

export function parseSeasonsRouteSearch(
  search: Record<string, unknown>
): SeasonsRouteSearch {
  const out: SeasonsRouteSearch = {}
  if (search.orbit === true || search.orbit === "true" || search.orbit === 1) {
    out.orbit = true
  }
  const day = parseDay(search.day)
  if (out.orbit && day != null) out.day = day
  return out
}

export function seasonsOrbitFromSearch(search: SeasonsRouteSearch): boolean {
  return search.orbit === true
}

export function seasonsDayFromSearch(search: SeasonsRouteSearch): number {
  return search.day ?? MARCH_EQUINOX_DAY
}

export function serializeSeasonsPageSearch(state: {
  orbit: boolean
  day: number
}): SeasonsRouteSearch {
  const out: SeasonsRouteSearch = {}
  if (state.orbit) out.orbit = true
  const day = Math.round(state.day)
  if (
    state.orbit &&
    day >= 1 &&
    day <= TILT_YEAR_DAYS &&
    day !== MARCH_EQUINOX_DAY
  ) {
    out.day = day
  }
  return out
}
