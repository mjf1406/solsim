import type { MoonSkyView } from "@/lib/solar-system/moon/moon-phase-model"
import { MOON_PHASE_WIZARD_STEP_COUNT } from "@/lib/solar-system/moon/moon-phases-wizard"
import { parseMoonSkyViewParam } from "@/lib/solar-system/moon/moon-sky-view"

/** Validated `/lessons/moon-phases` search. Omitted fields use the defaults. */
export type MoonPhasesLessonRouteSearch = {
  /** Guided step 2–11. Omitted means step 1. */
  step?: number
  /** Northern or Southern sky. Omitted means Both. */
  view?: "north" | "south"
}

/** Minimal search for links. Step 1 of the guided lesson. */
export const MOON_PHASES_LESSON_DEFAULT_LINK_SEARCH: MoonPhasesLessonRouteSearch =
  {}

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

export function parseMoonPhasesLessonRouteSearch(
  search: Record<string, unknown>
): MoonPhasesLessonRouteSearch {
  const out: MoonPhasesLessonRouteSearch = {}
  const step = wholeNumber(search.step)
  if (step != null && step >= 2 && step <= MOON_PHASE_WIZARD_STEP_COUNT) {
    out.step = step
  }
  const view = parseMoonSkyViewParam(search.view)
  if (view) out.view = view
  return out
}

export function moonPhasesLessonStepFromSearch(
  search: MoonPhasesLessonRouteSearch
): number {
  const step = search.step ?? 1
  if (step < 1) return 1
  return Math.min(MOON_PHASE_WIZARD_STEP_COUNT, step)
}

export function moonPhasesLessonViewFromSearch(
  search: MoonPhasesLessonRouteSearch
): "north" | "south" | undefined {
  return search.view
}

export function serializeMoonPhasesLessonSearch(state: {
  step: number
  view?: MoonSkyView
}): MoonPhasesLessonRouteSearch {
  const out: MoonPhasesLessonRouteSearch = {}
  if (state.step >= 2 && state.step <= MOON_PHASE_WIZARD_STEP_COUNT) {
    out.step = state.step
  }
  if (state.view === "north" || state.view === "south") out.view = state.view
  return out
}
