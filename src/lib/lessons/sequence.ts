export type LessonPath =
  | "/lessons/day-and-night"
  | "/lessons/axial-tilt"
  | "/lessons/seasons"
  | "/lessons/moon-phases"
  | "/lessons/eclipses"

export type ConceptPath =
  | "/concepts/day-length"
  | "/concepts/tilt"
  | "/concepts/seasons"
  | "/concepts/moon-phases"

export type LessonTopic =
  | "day and night"
  | "axial tilt"
  | "seasons"
  | "moon phases"
  | "eclipses"

export type LessonCatalogEntry = {
  to: LessonPath
  label: string
  sandboxTo: ConceptPath | null
  topic: LessonTopic
}

export type LessonSequence = {
  id: string
  label: string
  lessons: LessonCatalogEntry[]
  /** Shown in the Lessons menu when this sequence has no lessons yet. */
  comingSoon?: boolean
}

export const EARTH_SUN_MOON_LESSONS: LessonCatalogEntry[] = [
  {
    to: "/lessons/day-and-night",
    label: "Day and Night",
    sandboxTo: "/concepts/day-length",
    topic: "day and night",
  },
  {
    to: "/lessons/axial-tilt",
    label: "Axial Tilt",
    sandboxTo: "/concepts/tilt",
    topic: "axial tilt",
  },
  {
    to: "/lessons/seasons",
    label: "Seasons",
    sandboxTo: "/concepts/seasons",
    topic: "seasons",
  },
  {
    to: "/lessons/moon-phases",
    label: "Moon Phases",
    sandboxTo: "/concepts/moon-phases",
    topic: "moon phases",
  },
  {
    to: "/lessons/eclipses",
    label: "Eclipses",
    sandboxTo: null,
    topic: "eclipses",
  },
]

export const LESSON_SEQUENCES: LessonSequence[] = [
  {
    id: "earth-sun-moon",
    label: "Earth, Sun, and Moon",
    lessons: EARTH_SUN_MOON_LESSONS,
  },
  {
    id: "scale-and-motion",
    label: "Scale and Motion",
    lessons: [],
    comingSoon: true,
  },
  {
    id: "worlds-of-the-solar-system",
    label: "Worlds of the Solar System",
    lessons: [],
    comingSoon: true,
  },
]

export const ALL_LESSONS: LessonCatalogEntry[] = LESSON_SEQUENCES.flatMap(
  (sequence) => sequence.lessons
)

export type LessonFinishLinks = {
  sandboxTo: ConceptPath | null
  /** Optional sandbox search, such as the moon-phases sky view. */
  sandboxSearch?: Record<string, unknown>
  nextLessonTo: LessonPath | null
  homeTo: "/" | null
  topic: LessonTopic
  nextTopic: LessonTopic | null
}

export function lessonFinishLinks(to: LessonPath): LessonFinishLinks {
  for (const sequence of LESSON_SEQUENCES) {
    const index = sequence.lessons.findIndex((lesson) => lesson.to === to)
    const lesson = sequence.lessons[index]
    if (!lesson) continue
    const nextLesson = sequence.lessons[index + 1]
    return {
      sandboxTo: lesson.sandboxTo,
      nextLessonTo: nextLesson?.to ?? null,
      homeTo: nextLesson ? null : "/",
      topic: lesson.topic,
      nextTopic: nextLesson?.topic ?? null,
    }
  }
  throw new Error(`Unknown lesson path: ${to}`)
}

export function sandboxButtonLabel(topic: LessonTopic): string {
  return `${topic[0]!.toUpperCase()}${topic.slice(1)} sandbox`
}

export function nextLessonButtonLabel(topic: LessonTopic): string {
  return `Learn about ${topic}`
}

export function homeButtonLabel(): string {
  return "Go home"
}

export function sequenceForPath(pathname: string): LessonSequence | null {
  return (
    LESSON_SEQUENCES.find((sequence) =>
      sequence.lessons.some((lesson) => pathname.startsWith(lesson.to))
    ) ?? null
  )
}
