import { AXIAL_TILT_WIZARD_STEP_COUNT } from "@/lib/lessons/axial-tilt-wizard"
import {
  parseLessonRouteSearch,
  type LessonRouteSearch,
} from "@/lib/lessons/url-search"

export type AxialTiltLessonRouteSearch = LessonRouteSearch

export const AXIAL_TILT_LESSON_DEFAULT_LINK_SEARCH: AxialTiltLessonRouteSearch =
  {}

export function parseAxialTiltLessonRouteSearch(
  search: Record<string, unknown>
): AxialTiltLessonRouteSearch {
  return parseLessonRouteSearch(search, AXIAL_TILT_WIZARD_STEP_COUNT)
}
