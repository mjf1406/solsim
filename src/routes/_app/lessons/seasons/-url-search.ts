import { SEASONS_WIZARD_STEP_COUNT } from "@/lib/lessons/seasons-wizard"
import {
  parseLessonRouteSearch,
  type LessonRouteSearch,
} from "@/lib/lessons/url-search"

export type SeasonsLessonRouteSearch = LessonRouteSearch

export const SEASONS_LESSON_DEFAULT_LINK_SEARCH: SeasonsLessonRouteSearch = {}

export function parseSeasonsLessonRouteSearch(
  search: Record<string, unknown>
): SeasonsLessonRouteSearch {
  return parseLessonRouteSearch(search, SEASONS_WIZARD_STEP_COUNT)
}

export function seasonsLessonStepFromSearch(
  search: SeasonsLessonRouteSearch
): number {
  return search.step ?? 1
}
