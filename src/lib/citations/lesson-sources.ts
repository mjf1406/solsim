import type { LessonTopic } from "@/lib/lessons/sequence"

import type { CitationId } from "./registry"

export type SourceBundle = {
  citationIds: readonly CitationId[]
  simplifications?: readonly string[]
}

export const LESSON_SOURCES: Record<LessonTopic, SourceBundle> = {
  "day and night": {
    citationIds: [
      "nasa-space-place-earth",
      "nasa-space-place-days",
      "nasa-earth-facts",
      "natural-earth",
    ],
    simplifications: [
      "The lesson globe is a classroom model. Earth is drawn as a ball lit by the Sun so students can see day and night.",
    ],
  },
  "axial tilt": {
    citationIds: [
      "nasa-earth-facts",
      "nasa-space-place-seasons",
      "jpl-phys-par",
    ],
    simplifications: [
      "Earth's tilt is shown as about 23.4 degrees. The North Star is a classroom landmark for the direction of the axis.",
    ],
  },
  seasons: {
    citationIds: [
      "nasa-space-place-seasons",
      "nasa-earth-facts",
      "jpl-phys-par",
    ],
    simplifications: [
      "The seasons model uses a 364-day teaching year so the equinoxes and solstices land on whole days.",
      "Sunlight-angle drawings spread the rays a little more than a true scale drawing, so the difference is easier to see.",
    ],
  },
  "moon phases": {
    citationIds: [
      "nasa-space-place-moon-phases",
      "nasa-moon-phases",
      "nasa-moon",
    ],
    simplifications: [
      "The lesson uses a 30-day teaching month so the quarters land on even steps. The real cycle from new moon to new moon is about 29.5 days.",
    ],
  },
  eclipses: {
    citationIds: [
      "nasa-eclipses",
      "nasa-moon-eclipses",
      "nasa-eclipse-safety",
      "aas-eclipse-safety",
    ],
    simplifications: [
      "Eclipse drawings are not to scale. The Moon's orbit is tilted about 5 degrees, and the diagram draws that tilt bigger so it is easy to see.",
    ],
  },
}

export function lessonSourcesForTopic(topic: LessonTopic): SourceBundle {
  return LESSON_SOURCES[topic]
}
