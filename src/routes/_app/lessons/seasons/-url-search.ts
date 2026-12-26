import { SEASON_WIZARD_STEP_COUNT } from "@/lib/solar-system/tilt/seasons-wizard"

/** Validated `/lessons/seasons` search. Omitted fields use the defaults. */
export type SeasonsLessonRouteSearch = {
  /** Guided step 2–11. Omitted means step 1. */
  step?: number
}

/** Minimal search for links. Step 1 of the guided lesson. */
export const SEASONS_LESSON_DEFAULT_LINK_SEARCH: SeasonsLessonRouteSearch = {}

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

export function parseSeasonsLessonRouteSearch(
  search: Record<string, unknown>
): SeasonsLessonRouteSearch {
  const step = wholeNumber(search.step)
  if (step == null || step < 2 || step > SEASON_WIZARD_STEP_COUNT) return {}
  return { step }
}

export function seasonsLessonStepFromSearch(
  search: SeasonsLessonRouteSearch
): number {
  const step = search.step ?? 1
  if (step < 1) return 1
  return Math.min(SEASON_WIZARD_STEP_COUNT, step)
}
