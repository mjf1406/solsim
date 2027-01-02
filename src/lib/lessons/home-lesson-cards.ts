import type { LessonPath } from "./sequence"
import { EARTH_SUN_MOON_LESSONS } from "./sequence"

export type HomeLessonCard = {
  to: LessonPath
  title: string
  description: string
  catalogId: string
  number: number
}

const HOME_LESSON_COPY: Record<
  LessonPath,
  { description: string; catalogId: string }
> = {
  "/lessons/day-and-night": {
    description:
      "A guided reading that shows why Earth has day and night as it spins.",
    catalogId: "day-night-earth",
  },
  "/lessons/axial-tilt": {
    description:
      "A guided reading that shows how Earth leans, and that the lean stays pointed the same way.",
    catalogId: "tilt-earth-axis",
  },
  "/lessons/seasons": {
    description:
      "A guided reading that walks through why Earth has seasons, with the same ideas as the orbit model.",
    catalogId: "seasons-earth",
  },
  "/lessons/moon-phases": {
    description:
      "A guided reading that shows why the lit part of the Moon looks different as it goes around Earth.",
    catalogId: "moon-overview",
  },
  "/lessons/eclipses": {
    description:
      "A guided reading that shows when the Moon's shadow falls on Earth, and when Earth's shadow falls on the Moon.",
    catalogId: "diagram-solar-eclipse-geometry",
  },
}

export const HOME_LESSON_CARDS: HomeLessonCard[] = EARTH_SUN_MOON_LESSONS.map(
  (lesson, index) => {
    const copy = HOME_LESSON_COPY[lesson.to]
    return {
      to: lesson.to,
      title: lesson.label,
      description: copy.description,
      catalogId: copy.catalogId,
      number: index + 1,
    }
  }
)
