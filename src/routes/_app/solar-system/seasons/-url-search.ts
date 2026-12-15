import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import { SEASON_WIZARD_STEP_COUNT } from "@/lib/solar-system/tilt/seasons-wizard"
import {
  DEFAULT_TILT_DAY,
  TILT_YEAR_DAYS,
  parseTiltOverrides,
  serializeTiltOverrides,
  type TiltOverrides,
} from "@/lib/solar-system/tilt/tilt-model"

export type SeasonsPageMode = "wizard" | "sandbox"

/** Validated `/solar-system/seasons` search. Omitted fields use the defaults. */
export type SeasonsRouteSearch = {
  /** Day of the teaching year. Omitted means the June solstice. */
  day?: number
  /** Catalog id. Omitted when Earth is selected. */
  body?: string
  /** Overrides only, such as `399:0,499:90`. */
  tilts?: string
  /** Omitted means the guided lesson. */
  mode?: "sandbox"
  /** Guided step 2–10. Omitted means step 1. Dropped in the sandbox. */
  step?: number
}

/** Minimal search for links. Guided lesson, step 1, June solstice, Earth. */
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

function wholeNumber(value: unknown): number | undefined {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN
  if (!Number.isInteger(n)) return undefined
  return n
}

function parseDay(value: unknown): number | undefined {
  const n = wholeNumber(value)
  if (n == null) return undefined
  if (n < 1 || n > TILT_YEAR_DAYS || n === DEFAULT_TILT_DAY) return undefined
  return n
}

function explicitLessonStep(value: unknown): boolean {
  const n = wholeNumber(value)
  return n != null && n >= 1 && n <= SEASON_WIZARD_STEP_COUNT
}

function storedLessonStep(value: unknown): number | undefined {
  const n = wholeNumber(value)
  if (n == null || n < 2 || n > SEASON_WIZARD_STEP_COUNT) return undefined
  return n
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

  const namedMode = search.mode === "sandbox" || search.mode === "wizard"
  const customWorld = out.body != null || out.tilts != null
  const sandbox =
    search.mode === "sandbox" ||
    (!namedMode && !explicitLessonStep(search.step) && customWorld)

  if (sandbox) {
    out.mode = "sandbox"
    return out
  }

  const step = storedLessonStep(search.step)
  if (step != null) out.step = step
  return out
}

export function seasonsDayFromSearch(search: SeasonsRouteSearch): number {
  return search.day ?? DEFAULT_TILT_DAY
}

export function seasonsModeFromSearch(
  search: SeasonsRouteSearch
): SeasonsPageMode {
  return search.mode === "sandbox" ? "sandbox" : "wizard"
}

export function seasonsStepFromSearch(search: SeasonsRouteSearch): number {
  return search.step ?? 1
}

export function serializeSeasonsPageSearch(state: {
  day: number
  selectedBodyId: string | null
  overrides: TiltOverrides
  mode?: SeasonsPageMode
  step?: number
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

  if ((state.mode ?? "wizard") === "sandbox") {
    out.mode = "sandbox"
    return out
  }

  const step = Math.round(state.step ?? 1)
  if (step >= 2 && step <= SEASON_WIZARD_STEP_COUNT) out.step = step
  return out
}
