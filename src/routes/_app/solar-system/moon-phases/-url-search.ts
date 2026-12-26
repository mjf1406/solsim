import {
  NEW_MOON_DAY,
  SYNODIC_TEACHING_DAYS,
  wrapMoonDay,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"
import { parseMoonSkyViewParam } from "@/lib/solar-system/moon/moon-sky-view"

/** Validated `/solar-system/moon-phases` search. Omitted fields use the defaults. */
export type MoonPhasesRouteSearch = {
  /** True when the Moon is orbiting. Omitted means the eight-phase view. */
  orbit?: true
  /** Day of the teaching month while orbiting. Omitted means new moon. */
  day?: number
  /** Northern or Southern sky. Omitted means Both. */
  view?: "north" | "south"
}

/** Minimal search for links. Eight phases, Moon not orbiting. */
export const MOON_PHASES_PAGE_DEFAULT_LINK_SEARCH: MoonPhasesRouteSearch = {}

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
  if (n == null) return undefined
  const wrapped = wrapMoonDay(n)
  const day = wrapped >= SYNODIC_TEACHING_DAYS - 0.5 ? NEW_MOON_DAY : wrapped
  if (day === NEW_MOON_DAY) return undefined
  return day
}

export function parseMoonPhasesRouteSearch(
  search: Record<string, unknown>
): MoonPhasesRouteSearch {
  const out: MoonPhasesRouteSearch = {}
  if (search.orbit === true || search.orbit === "true" || search.orbit === 1) {
    out.orbit = true
  }
  const day = parseDay(search.day)
  if (out.orbit && day != null) out.day = day
  const view = parseMoonSkyViewParam(search.view)
  if (view) out.view = view
  return out
}

export function moonPhasesOrbitFromSearch(
  search: MoonPhasesRouteSearch
): boolean {
  return search.orbit === true
}

export function moonPhasesDayFromSearch(search: MoonPhasesRouteSearch): number {
  return search.day ?? NEW_MOON_DAY
}

export function moonPhasesViewFromSearch(
  search: MoonPhasesRouteSearch
): "north" | "south" | undefined {
  return search.view
}

export function serializeMoonPhasesPageSearch(state: {
  orbit: boolean
  day: number
  view?: MoonSkyView
}): MoonPhasesRouteSearch {
  const out: MoonPhasesRouteSearch = {}
  if (state.orbit) out.orbit = true
  let day = Math.round(wrapMoonDay(state.day))
  if (day >= SYNODIC_TEACHING_DAYS) day = NEW_MOON_DAY
  if (state.orbit && day !== NEW_MOON_DAY) {
    out.day = day
  }
  if (state.view === "north" || state.view === "south") out.view = state.view
  return out
}
