import type { SourceBundle } from "./lesson-sources"

export type ConceptSourceId =
  | "size"
  | "distance"
  | "orbits"
  | "tilt"
  | "seasons"
  | "moon-phases"
  | "day-length"
  | "systems"

export const CONCEPT_SOURCES: Record<ConceptSourceId, SourceBundle> = {
  size: {
    citationIds: ["jpl-phys-par", "nasa-solar-system", "jpl-sbdb"],
    simplifications: [
      "Circles on the Size page are drawn to scale by width. Distances between worlds are not to scale on this page.",
    ],
  },
  distance: {
    citationIds: [
      "jpl-horizons",
      "nasa-solar-system",
      "nasa-voyager",
      "nasa-heliosphere",
      "nasa-kuiper-belt",
      "nasa-oort-cloud",
      "nasa-sun-facts",
    ],
    simplifications: [
      "Voyager 1's place on the map is a snapshot. The spacecraft keeps moving, so check NASA for a current distance.",
      "The Oort Cloud is a scientific idea built from comet paths. Its edges are approximate, and NASA has no direct pictures of it.",
    ],
  },
  orbits: {
    citationIds: [
      "jpl-horizons",
      "jpl-approx-pos",
      "nasa-orbits",
      "jpl-glossary",
    ],
    simplifications: [
      "Orbits on this site use Keplerian paths. They are good enough for classroom models, and they are simpler than a full mission ephemeris.",
    ],
  },
  tilt: {
    citationIds: [
      "nasa-earth-facts",
      "jpl-phys-par",
      "nasa-space-place-seasons",
    ],
  },
  seasons: {
    citationIds: [
      "nasa-space-place-seasons",
      "nasa-earth-facts",
      "jpl-phys-par",
    ],
    simplifications: [
      "The seasons sandbox uses a 364-day teaching year so the equinoxes and solstices land on whole days.",
    ],
  },
  "moon-phases": {
    citationIds: [
      "nasa-space-place-moon-phases",
      "nasa-moon-phases",
      "nasa-moon",
    ],
    simplifications: [
      "The Moon sandbox uses a 30-day teaching month. The real cycle from new moon to new moon is about 29.5 days.",
    ],
  },
  "day-length": {
    citationIds: ["nasa-space-place-days", "nasa-earth-facts", "jpl-phys-par"],
    simplifications: [
      "This page compares how long each world takes to spin. A solar day, from noon to noon, can be a little different from one spin compared with the stars.",
    ],
  },
  systems: {
    citationIds: [
      "nasa-solar-system",
      "jpl-phys-par",
      "jpl-horizons",
      "nasa-orbital-debris",
    ],
  },
}

export const TEACHING_SIMPLIFICATIONS: readonly {
  title: string
  detail: string
}[] = [
  {
    title: "Moon phase month",
    detail:
      "Moon lessons and the Moon sandbox use a 30-day teaching month. The real cycle from new moon to new moon is about 29.5 days.",
  },
  {
    title: "Seasons year",
    detail:
      "Seasons lessons and the seasons sandbox use a 364-day teaching year so March, June, September, and December land on whole days.",
  },
  {
    title: "Sunlight angle drawings",
    detail:
      "Some seasons drawings spread sunlight angles a little more than a true scale drawing, so direct and slanted light are easier to compare.",
  },
  {
    title: "Keplerian orbits",
    detail:
      "The simulation uses Keplerian orbits from JPL data. They are simpler than a full Horizons ephemeris, and they are accurate enough for classroom models.",
  },
  {
    title: "Not to scale",
    detail:
      "Many diagrams enlarge small tilts, moons, or spacecraft so students can see them. Pages that do this say when sizes or distances are not to scale.",
  },
]
