import { DAY_AND_NIGHT_WIZARD_STEP_COUNT } from "@/lib/lessons/day-and-night-wizard"
import {
  parseLessonRouteSearch,
  type LessonRouteSearch,
} from "@/lib/lessons/url-search"

export type DayAndNightLessonRouteSearch = LessonRouteSearch

export const DAY_AND_NIGHT_LESSON_DEFAULT_LINK_SEARCH: DayAndNightLessonRouteSearch =
  {}

export function parseDayAndNightLessonRouteSearch(
  search: Record<string, unknown>
): DayAndNightLessonRouteSearch {
  return parseLessonRouteSearch(search, DAY_AND_NIGHT_WIZARD_STEP_COUNT)
}
