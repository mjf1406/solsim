import { ECLIPSES_WIZARD_STEP_COUNT } from "@/lib/lessons/eclipses-wizard"
import {
  parseLessonRouteSearch,
  type LessonRouteSearch,
} from "@/lib/lessons/url-search"

export type EclipsesLessonRouteSearch = LessonRouteSearch

export const ECLIPSES_LESSON_DEFAULT_LINK_SEARCH: EclipsesLessonRouteSearch = {}

export function parseEclipsesLessonRouteSearch(
  search: Record<string, unknown>
): EclipsesLessonRouteSearch {
  return parseLessonRouteSearch(search, ECLIPSES_WIZARD_STEP_COUNT)
}
