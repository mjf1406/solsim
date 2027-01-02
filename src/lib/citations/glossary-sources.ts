import type { LessonGlossaryWord } from "@/lib/lessons/glossary"

import type { CitationId } from "./registry"

export const LESSON_GLOSSARY_SOURCES: Record<LessonGlossaryWord, CitationId> = {
  axis: "nasa-earth-facts",
  "axial tilt": "nasa-earth-facts",
  equator: "nasa-earth-facts",
  hemisphere: "nasa-earth-facts",
  "direct sunlight": "nasa-space-place-seasons",
  "indirect sunlight": "nasa-space-place-seasons",
  waxing: "nasa-space-place-moon-phases",
  waning: "nasa-space-place-moon-phases",
  "solar eclipse": "nasa-eclipses",
  "lunar eclipse": "nasa-moon-eclipses",
  phase: "nasa-space-place-moon-phases",
  crescent: "nasa-space-place-moon-phases",
  gibbous: "nasa-space-place-moon-phases",
  degree: "nasa-earth-facts",
  counterclockwise: "nasa-earth-facts",
  orbit: "nasa-orbits",
}

export const CONCEPT_KEYWORD_SOURCES = {
  "solar day": "nasa-space-place-days",
  ellipse: "nasa-orbits",
  "semi-major axis": "jpl-glossary",
  perihelion: "jpl-glossary",
  aphelion: "jpl-glossary",
  periapsis: "jpl-glossary",
  apoapsis: "jpl-glossary",
} as const satisfies Record<string, CitationId>
