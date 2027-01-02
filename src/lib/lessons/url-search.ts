export type LessonRouteSearch = {
  step?: number
}

export const LESSON_DEFAULT_LINK_SEARCH: LessonRouteSearch = {}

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

export function parseLessonRouteSearch(
  search: Record<string, unknown>,
  stepCount: number
): LessonRouteSearch {
  const step = wholeNumber(search.step)
  if (step == null || step < 2 || step > stepCount) return {}
  return { step }
}

export function lessonStepFromSearch(search: LessonRouteSearch): number {
  return search.step ?? 1
}
