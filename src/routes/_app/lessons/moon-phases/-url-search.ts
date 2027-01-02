import type { MoonSkyView } from "@/lib/solar-system/moon/moon-phase-model"
import { MOON_PHASES_WIZARD_STEP_COUNT } from "@/lib/lessons/moon-phases-lesson"
import { parseMoonSkyViewParam } from "@/lib/solar-system/moon/moon-sky-view"

export type MoonPhasesLessonRouteSearch = {
  step?: number
  view?: "north" | "south"
}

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
  if (step != null && step >= 2 && step <= MOON_PHASES_WIZARD_STEP_COUNT) {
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
  return Math.min(MOON_PHASES_WIZARD_STEP_COUNT, step)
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
  if (state.step >= 2 && state.step <= MOON_PHASES_WIZARD_STEP_COUNT) {
    out.step = state.step
  }
  if (state.view === "north" || state.view === "south") out.view = state.view
  return out
}
