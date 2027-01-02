import keywordArtificialSatelliteSrc from "@/assets/diagrams/keyword-artificial-satellite.svg"
import keywordAstronomicalUnitSrc from "@/assets/diagrams/keyword-astronomical-unit.svg"
import keywordAxialTiltSrc from "@/assets/diagrams/keyword-axial-tilt.svg"
import keywordAxisSrc from "@/assets/diagrams/keyword-axis.svg"
import keywordBarycenterSrc from "@/assets/diagrams/keyword-barycenter.svg"
import keywordCounterclockwiseSrc from "@/assets/diagrams/keyword-counterclockwise.svg"
import keywordCrescentSrc from "@/assets/diagrams/keyword-crescent.svg"
import keywordDegreeSrc from "@/assets/diagrams/keyword-degree.svg"
import keywordDirectSunlightSrc from "@/assets/diagrams/keyword-direct-sunlight.svg"
import keywordEccentricitySrc from "@/assets/diagrams/keyword-eccentricity.svg"
import keywordEllipseSrc from "@/assets/diagrams/keyword-ellipse.svg"
import keywordEquatorSrc from "@/assets/diagrams/keyword-equator.svg"
import keywordGibbousSrc from "@/assets/diagrams/keyword-gibbous.svg"
import keywordHemisphereSrc from "@/assets/diagrams/keyword-hemisphere.svg"
import keywordIndirectSunlightSrc from "@/assets/diagrams/keyword-indirect-sunlight.svg"
import keywordLunarEclipseSrc from "@/assets/diagrams/keyword-lunar-eclipse.svg"
import keywordNaturalSatelliteSrc from "@/assets/diagrams/keyword-natural-satellite.svg"
import keywordOrbitSrc from "@/assets/diagrams/keyword-orbit.svg"
import keywordOrbitalPeriodSrc from "@/assets/diagrams/keyword-orbital-period.svg"
import keywordOrbitalSpeedSrc from "@/assets/diagrams/keyword-orbital-speed.svg"
import keywordPhaseSrc from "@/assets/diagrams/keyword-phase.svg"
import keywordResonanceSrc from "@/assets/diagrams/keyword-resonance.svg"
import keywordShepherdMoonSrc from "@/assets/diagrams/keyword-shepherd-moon.svg"
import keywordSolarDaySrc from "@/assets/diagrams/keyword-solar-day.svg"
import keywordSolarEclipseSrc from "@/assets/diagrams/keyword-solar-eclipse.svg"
import keywordTidalLockingSrc from "@/assets/diagrams/keyword-tidal-locking.svg"
import keywordWaningSrc from "@/assets/diagrams/keyword-waning.svg"
import keywordWaxingSrc from "@/assets/diagrams/keyword-waxing.svg"
import { MOON_PHASES } from "@/lib/solar-system/moon/moon-phase-model"
import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"
import { SYSTEM_REGISTRY } from "@/lib/solar-system/systems/system-registry"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  PERIHELION_DAY,
} from "@/lib/solar-system/tilt/tilt-model"

import type { ExportCatalogItem } from "./types"

const ART_DISKS: Array<{ id: string; title: string; src: string }> = [
  { id: "art-sun", title: "Sun", src: "/assets/stars/Sun.svg" },
  { id: "art-mercury", title: "Mercury", src: "/assets/planets/Mercury.svg" },
  {
    id: "art-mercury-north-pole",
    title: "Mercury, north pole",
    src: "/assets/planets/Mercury_north-pole.svg",
  },
  { id: "art-venus", title: "Venus", src: "/assets/planets/Venus.svg" },
  {
    id: "art-venus-north-pole",
    title: "Venus, north pole",
    src: "/assets/planets/Venus_north-pole.svg",
  },
  { id: "art-earth", title: "Earth", src: "/assets/planets/Earth.svg" },
  {
    id: "art-earth-north-pole",
    title: "Earth, north pole",
    src: "/assets/planets/Earth_north-pole.svg",
  },
  { id: "art-mars", title: "Mars", src: "/assets/planets/Mars.svg" },
  {
    id: "art-mars-north-pole",
    title: "Mars, north pole",
    src: "/assets/planets/Mars_north-pole.svg",
  },
  { id: "art-jupiter", title: "Jupiter", src: "/assets/planets/Jupiter.svg" },
  {
    id: "art-jupiter-north-pole",
    title: "Jupiter, north pole",
    src: "/assets/planets/Jupiter_north-pole.svg",
  },
  { id: "art-saturn", title: "Saturn", src: "/assets/planets/Saturn.svg" },
  {
    id: "art-saturn-north-pole",
    title: "Saturn, north pole",
    src: "/assets/planets/Saturn_north-pole.svg",
  },
  { id: "art-uranus", title: "Uranus", src: "/assets/planets/Uranus.svg" },
  {
    id: "art-uranus-north-pole",
    title: "Uranus, north pole",
    src: "/assets/planets/Uranus_north-pole.svg",
  },
  { id: "art-neptune", title: "Neptune", src: "/assets/planets/Neptune.svg" },
  {
    id: "art-neptune-north-pole",
    title: "Neptune, north pole",
    src: "/assets/planets/Neptune_north-pole.svg",
  },
  { id: "art-pluto", title: "Pluto", src: "/assets/dwarf-planets/Pluto.svg" },
  {
    id: "art-pluto-north-pole",
    title: "Pluto, north pole",
    src: "/assets/dwarf-planets/Pluto_north-pole.svg",
  },
  { id: "art-ceres", title: "Ceres", src: "/assets/dwarf-planets/Ceres.svg" },
  {
    id: "art-ceres-north-pole",
    title: "Ceres, north pole",
    src: "/assets/dwarf-planets/Ceres_north-pole.svg",
  },
  {
    id: "art-haumea",
    title: "Haumea",
    src: "/assets/dwarf-planets/Haumea.svg",
  },
  {
    id: "art-haumea-north-pole",
    title: "Haumea, north pole",
    src: "/assets/dwarf-planets/Haumea_north-pole.svg",
  },
  {
    id: "art-makemake",
    title: "Makemake",
    src: "/assets/dwarf-planets/Makemake.svg",
  },
  { id: "art-eris", title: "Eris", src: "/assets/dwarf-planets/Eris.svg" },
  {
    id: "art-gonggong",
    title: "Gonggong",
    src: "/assets/dwarf-planets/Gonggong.svg",
  },
  { id: "art-moon", title: "Moon", src: "/assets/natural-satellites/Moon.svg" },
  {
    id: "art-phobos",
    title: "Phobos",
    src: "/assets/natural-satellites/Phobos.svg",
  },
  {
    id: "art-deimos",
    title: "Deimos",
    src: "/assets/natural-satellites/Deimos.svg",
  },
  {
    id: "art-charon",
    title: "Charon",
    src: "/assets/natural-satellites/Charon.svg",
  },
  { id: "art-io", title: "Io", src: "/assets/natural-satellites/Io.svg" },
  {
    id: "art-europa",
    title: "Europa",
    src: "/assets/natural-satellites/Europa.svg",
  },
  {
    id: "art-ganymede",
    title: "Ganymede",
    src: "/assets/natural-satellites/Ganymede.svg",
  },
  {
    id: "art-callisto",
    title: "Callisto",
    src: "/assets/natural-satellites/Callisto.svg",
  },
  {
    id: "art-tethys",
    title: "Tethys",
    src: "/assets/natural-satellites/Tethys.svg",
  },
  {
    id: "art-dione",
    title: "Dione",
    src: "/assets/natural-satellites/Dione.svg",
  },
  { id: "art-rhea", title: "Rhea", src: "/assets/natural-satellites/Rhea.svg" },
  {
    id: "art-titan",
    title: "Titan",
    src: "/assets/natural-satellites/Titan.svg",
  },
  {
    id: "art-iapetus",
    title: "Iapetus",
    src: "/assets/natural-satellites/Iapetus.svg",
  },
  {
    id: "art-miranda",
    title: "Miranda",
    src: "/assets/natural-satellites/Miranda.svg",
  },
  {
    id: "art-ariel",
    title: "Ariel",
    src: "/assets/natural-satellites/Ariel.svg",
  },
  {
    id: "art-umbriel",
    title: "Umbriel",
    src: "/assets/natural-satellites/Umbriel.svg",
  },
  {
    id: "art-titania",
    title: "Titania",
    src: "/assets/natural-satellites/Titania.svg",
  },
  {
    id: "art-oberon",
    title: "Oberon",
    src: "/assets/natural-satellites/Oberon.svg",
  },
  {
    id: "art-triton",
    title: "Triton",
    src: "/assets/natural-satellites/Triton.svg",
  },
  {
    id: "art-proteus",
    title: "Proteus",
    src: "/assets/natural-satellites/Proteus.svg",
  },
]

const RINGED_ART_DISKS: Array<{ id: string; title: string; src: string }> = [
  {
    id: "art-jupiter-rings",
    title: "Jupiter with rings",
    src: "/assets/planets/Jupiter.svg",
  },
  {
    id: "art-jupiter-north-pole-rings",
    title: "Jupiter, north pole with rings",
    src: "/assets/planets/Jupiter_north-pole.svg",
  },
  {
    id: "art-saturn-rings",
    title: "Saturn with rings",
    src: "/assets/planets/Saturn.svg",
  },
  {
    id: "art-saturn-north-pole-rings",
    title: "Saturn, north pole with rings",
    src: "/assets/planets/Saturn_north-pole.svg",
  },
  {
    id: "art-uranus-rings",
    title: "Uranus with rings",
    src: "/assets/planets/Uranus.svg",
  },
  {
    id: "art-uranus-north-pole-rings",
    title: "Uranus, north pole with rings",
    src: "/assets/planets/Uranus_north-pole.svg",
  },
  {
    id: "art-neptune-rings",
    title: "Neptune with rings",
    src: "/assets/planets/Neptune.svg",
  },
  {
    id: "art-neptune-north-pole-rings",
    title: "Neptune, north pole with rings",
    src: "/assets/planets/Neptune_north-pole.svg",
  },
]

const GENERIC_DISKS: Array<{ id: string; title: string; src: string }> = [
  {
    id: "art-generic-moon-1",
    title: "Generic moon 1",
    src: "/assets/generics/Moon_1.svg",
  },
  {
    id: "art-generic-moon-2",
    title: "Generic moon 2",
    src: "/assets/generics/Moon_2.svg",
  },
  {
    id: "art-generic-moon-3",
    title: "Generic moon 3",
    src: "/assets/generics/Moon_3.svg",
  },
  {
    id: "art-generic-asteroid-1",
    title: "Generic asteroid 1",
    src: "/assets/generics/Asteroid_1.svg",
  },
  {
    id: "art-generic-asteroid-2",
    title: "Generic asteroid 2",
    src: "/assets/generics/Asteroid_2.svg",
  },
  {
    id: "art-generic-asteroid-3",
    title: "Generic asteroid 3",
    src: "/assets/generics/Asteroid_3.svg",
  },
  {
    id: "art-generic-comet-1",
    title: "Generic comet 1",
    src: "/assets/generics/Comet_1.svg",
  },
  {
    id: "art-generic-comet-2",
    title: "Generic comet 2",
    src: "/assets/generics/Comet_2.svg",
  },
  {
    id: "art-generic-comet-3",
    title: "Generic comet 3",
    src: "/assets/generics/Comet_3.svg",
  },
  {
    id: "art-generic-dwarf-1",
    title: "Generic dwarf planet 1",
    src: "/assets/dwarf-planets/DwarfPlanet_1.svg",
  },
  {
    id: "art-generic-dwarf-2",
    title: "Generic dwarf planet 2",
    src: "/assets/dwarf-planets/DwarfPlanet_2.svg",
  },
  {
    id: "art-generic-dwarf-3",
    title: "Generic dwarf planet 3",
    src: "/assets/dwarf-planets/DwarfPlanet_3.svg",
  },
]

const PLACEHOLDERS: Array<{ id: string; title: string; src: string }> = [
  {
    id: "art-placeholder-sun",
    title: "Sun placeholder",
    src: "/assets/placeholders/sun.svg",
  },
  {
    id: "art-placeholder-mercury",
    title: "Mercury placeholder",
    src: "/assets/placeholders/mercury.svg",
  },
  {
    id: "art-placeholder-venus",
    title: "Venus placeholder",
    src: "/assets/placeholders/venus.svg",
  },
  {
    id: "art-placeholder-earth",
    title: "Earth placeholder",
    src: "/assets/placeholders/earth.svg",
  },
  {
    id: "art-placeholder-mars",
    title: "Mars placeholder",
    src: "/assets/placeholders/mars.svg",
  },
  {
    id: "art-placeholder-jupiter",
    title: "Jupiter placeholder",
    src: "/assets/placeholders/jupiter.svg",
  },
  {
    id: "art-placeholder-saturn",
    title: "Saturn placeholder",
    src: "/assets/placeholders/saturn.svg",
  },
  {
    id: "art-placeholder-uranus",
    title: "Uranus placeholder",
    src: "/assets/placeholders/uranus.svg",
  },
  {
    id: "art-placeholder-neptune",
    title: "Neptune placeholder",
    src: "/assets/placeholders/neptune.svg",
  },
  {
    id: "art-placeholder-dwarf",
    title: "Dwarf planet placeholder",
    src: "/assets/placeholders/dwarf-planet.svg",
  },
  {
    id: "art-placeholder-asteroid",
    title: "Asteroid placeholder",
    src: "/assets/placeholders/asteroid.svg",
  },
  {
    id: "art-placeholder-comet",
    title: "Comet placeholder",
    src: "/assets/placeholders/comet.svg",
  },
  {
    id: "art-placeholder-moon",
    title: "Moon placeholder",
    src: "/assets/placeholders/natural-satellite.svg",
  },
]

const EARTH_ART: Array<{ id: string; title: string; src: string }> = [
  {
    id: "art-earth-north-toward",
    title: "Earth, north toward",
    src: "/assets/misc/Earth-north-toward.svg",
  },
  {
    id: "art-earth-north-away",
    title: "Earth, north away",
    src: "/assets/misc/Earth-north-away.svg",
  },
]

const SYMBOL_NAMES = [
  "Sun",
  "Mercury",
  "Venus",
  "Earth",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
  "Ceres",
  "Eris",
  "Haumea",
  "Makemake",
  "Gonggong",
  "Sedna",
] as const

function still(
  item: Omit<ExportCatalogItem, "kind" | "license"> & {
    license?: ExportCatalogItem["license"]
  }
): ExportCatalogItem {
  return { kind: "still", license: "by-nc-4.0", ...item }
}

function animation(
  item: Omit<ExportCatalogItem, "kind" | "license" | "customizable"> & {
    customizable?: boolean
  }
): ExportCatalogItem {
  return {
    kind: "animation",
    license: "by-nc-4.0",
    customizable: item.customizable ?? true,
    ...item,
  }
}

const moonPhaseStills: ExportCatalogItem[] = MOON_PHASES.map((phase) =>
  still({
    id: `moon-phase-${phase.id}`,
    title: phase.name,
    topic: "moon-phases",
    scene: "moon-phases",
    customizable: true,
    keywords: ["moon", "phase", phase.name.toLowerCase()],
    preset: { view: "orbit", day: phase.day },
  })
)

const systemStills: ExportCatalogItem[] = SYSTEM_REGISTRY.map((entry) =>
  still({
    id: `system-${entry.slug}`,
    title: `${entry.name} system`,
    topic: "systems",
    scene: "system",
    customizable: true,
    keywords: [entry.name.toLowerCase(), "moons", "system"],
    preset: { slug: entry.slug },
  })
)

const systemAnimations: ExportCatalogItem[] = SYSTEM_REGISTRY.map((entry) =>
  animation({
    id: `system-${entry.slug}-motion`,
    title: `${entry.name} system in motion`,
    topic: "systems",
    scene: "system",
    keywords: [entry.name.toLowerCase(), "moons", "animation"],
    preset: { slug: entry.slug, playing: true },
    animation: { durationSec: 6, fps: 24 },
  })
)

const artItems: ExportCatalogItem[] = [
  ...ART_DISKS.map((art) =>
    still({
      id: art.id,
      title: art.title,
      topic: "art",
      scene: "art",
      customizable: false,
      keywords: [art.title.toLowerCase(), "disk", "art"],
      artSrc: art.src,
    })
  ),
  ...RINGED_ART_DISKS.map((art) =>
    still({
      id: art.id,
      title: art.title,
      topic: "art",
      scene: "art",
      customizable: false,
      keywords: [art.title.toLowerCase(), "rings", "disk", "art"],
      artSrc: art.src,
      artRings: true,
    })
  ),
  ...PLACEHOLDERS.map((art) =>
    still({
      id: art.id,
      title: art.title,
      topic: "art",
      scene: "art",
      customizable: false,
      keywords: [art.title.toLowerCase(), "placeholder", "art"],
      artSrc: art.src,
    })
  ),
  ...GENERIC_DISKS.map((art) =>
    still({
      id: art.id,
      title: art.title,
      topic: "art",
      scene: "art",
      customizable: false,
      keywords: [art.title.toLowerCase(), "generic", "invented", "art"],
      artSrc: art.src,
    })
  ),
  ...EARTH_ART.map((art) =>
    still({
      id: art.id,
      title: art.title,
      topic: "art",
      scene: "art",
      customizable: false,
      keywords: ["earth", "art"],
      artSrc: art.src,
    })
  ),
  still({
    id: "art-diameter",
    title: "Radius and diameter diagram",
    topic: "art",
    scene: "art",
    customizable: false,
    keywords: ["diameter", "radius", "education"],
    artSrc: "/assets/education/radius-diameter.svg",
  }),
  still({
    id: "art-volume",
    title: "Volume diagram",
    topic: "art",
    scene: "art",
    customizable: false,
    keywords: ["volume", "education"],
    artSrc: "/assets/education/volume.svg",
  }),
  still({
    id: "art-circumference",
    title: "Circumference diagram",
    topic: "art",
    scene: "art",
    customizable: false,
    keywords: ["circumference", "education"],
    artSrc: "/assets/education/circumference.svg",
  }),
  still({
    id: "art-semi-major-axis",
    title: "Semi-major axis diagram",
    topic: "art",
    scene: "art",
    customizable: false,
    keywords: ["semi-major axis", "orbit", "education"],
    artSrc: "/assets/education/semi-major-axis.svg",
  }),
  still({
    id: "art-perihelion",
    title: "Perihelion diagram",
    topic: "art",
    scene: "art",
    customizable: false,
    keywords: ["perihelion", "orbit", "education"],
    artSrc: "/assets/education/perihelion.svg",
  }),
  still({
    id: "art-aphelion",
    title: "Aphelion diagram",
    topic: "art",
    scene: "art",
    customizable: false,
    keywords: ["aphelion", "orbit", "education"],
    artSrc: "/assets/education/aphelion.svg",
  }),
  still({
    id: "art-periapsis",
    title: "Periapsis diagram",
    topic: "art",
    scene: "art",
    customizable: false,
    keywords: ["periapsis", "orbit", "education"],
    artSrc: "/assets/education/periapsis.svg",
  }),
  still({
    id: "art-apoapsis",
    title: "Apoapsis diagram",
    topic: "art",
    scene: "art",
    customizable: false,
    keywords: ["apoapsis", "orbit", "education"],
    artSrc: "/assets/education/apoapsis.svg",
  }),
  ...SYMBOL_NAMES.flatMap((name) => {
    const src = planetSymbolHrefForDisplayName(name)
    if (!src) return []
    return [
      still({
        id: `art-symbol-${name.toLowerCase()}`,
        title: `${name} symbol`,
        topic: "art",
        scene: "art",
        customizable: false,
        license: "by-sa-4.0",
        keywords: [name.toLowerCase(), "symbol"],
        artSrc: src,
      }),
    ]
  }),
]

export const EXPORT_CATALOG: readonly ExportCatalogItem[] = [
  still({
    id: "size-default",
    title: "Solar System size",
    topic: "size",
    scene: "size",
    customizable: true,
    keywords: ["size", "planets", "scale"],
  }),
  still({
    id: "distance-default",
    title: "Solar System distance",
    topic: "distance",
    scene: "distance",
    customizable: true,
    keywords: ["distance", "planets"],
    preset: { storyOn: false },
  }),
  still({
    id: "orbits-default",
    title: "Solar System orbits",
    topic: "orbits",
    scene: "orbits",
    customizable: true,
    keywords: ["orbits", "planets"],
  }),
  still({
    id: "tilt-default",
    title: "Axial tilt comparison",
    topic: "tilt",
    scene: "tilt",
    customizable: true,
    keywords: ["tilt", "axis"],
  }),
  still({
    id: "seasons-earth",
    title: "Earth seasons",
    topic: "seasons",
    scene: "seasons",
    customizable: true,
    keywords: ["seasons", "earth", "equinox", "solstice"],
    preset: { day: MARCH_EQUINOX_DAY, stationaryQuarters: true },
  }),
  still({
    id: "seasons-zero-tilt",
    title: "Earth with no tilt",
    topic: "seasons",
    scene: "seasons",
    customizable: true,
    keywords: ["seasons", "tilt", "intro", "lesson"],
    preset: {
      omitSun: true,
      hideNight: true,
      tiltDeg: 0,
      showTiltLabels: true,
      spreadRays: true,
    },
  }),
  still({
    id: "seasons-sunlight-compare",
    title: "Direct and indirect sunlight",
    topic: "seasons",
    scene: "sunlight-compare",
    customizable: true,
    keywords: ["sunlight", "direct", "indirect"],
  }),
  still({
    id: "seasons-sunlight-angle",
    title: "Sunlight angle",
    topic: "seasons",
    scene: "sunlight-angle",
    customizable: true,
    keywords: ["sunlight", "angle"],
  }),
  still({
    id: "seasons-day-length",
    title: "Daylight hours through the year",
    topic: "seasons",
    scene: "seasons-day-length",
    customizable: true,
    keywords: ["daylight", "day length", "june", "december", "tilt"],
    preset: { daylight: "june" },
  }),
  still({
    id: "seasons-june-closeup",
    title: "June close-up",
    topic: "seasons",
    scene: "seasons",
    customizable: true,
    keywords: ["june", "close-up", "tilt"],
    preset: { day: JUNE_SOLSTICE_DAY, spreadRays: true },
  }),
  still({
    id: "seasons-december-closeup",
    title: "December close-up",
    topic: "seasons",
    scene: "seasons",
    customizable: true,
    keywords: ["december", "close-up", "tilt"],
    preset: { day: DECEMBER_SOLSTICE_DAY, spreadRays: true },
  }),
  still({
    id: "seasons-june-january-pair",
    title: "June and January Earth",
    topic: "seasons",
    scene: "seasons",
    customizable: true,
    keywords: ["june", "january", "pair"],
    preset: {
      pair: true,
      pairSharedSun: true,
      pairRightDay: PERIHELION_DAY,
    },
  }),
  still({
    id: "seasons-equinox-pair",
    title: "March and September",
    topic: "seasons",
    scene: "equinox-pair",
    customizable: true,
    keywords: ["equinox", "march", "september", "pair"],
  }),
  still({
    id: "moon-overview",
    title: "Eight moon phases",
    topic: "moon-phases",
    scene: "moon-phases",
    customizable: true,
    keywords: ["moon", "phases", "overview"],
    preset: { view: "overview", day: 0 },
  }),
  still({
    id: "moon-space",
    title: "Eight phases",
    topic: "moon-phases",
    scene: "moon-phases",
    customizable: true,
    keywords: ["moon", "phases", "eight"],
    preset: { view: "overview", day: 0 },
  }),
  ...moonPhaseStills,
  still({
    id: "moon-shape-teach",
    title: "Moon phase shapes",
    topic: "moon-phases",
    scene: "moon-phases",
    customizable: true,
    keywords: ["moon", "shape", "lesson"],
    preset: { view: "shape-teach", day: 0 },
  }),
  still({
    id: "moon-compare-shadow",
    title: "Phase or shadow",
    topic: "moon-phases",
    scene: "moon-phases",
    customizable: true,
    keywords: ["moon", "shadow", "lesson"],
    preset: { view: "compare-shadow", day: 0 },
  }),
  still({
    id: "moon-direction-teach",
    title: "Waxing and waning",
    topic: "moon-phases",
    scene: "moon-phases",
    customizable: true,
    keywords: ["moon", "waxing", "waning"],
    preset: { view: "direction-teach", day: 7.5 },
  }),
  still({
    id: "moon-place",
    title: "Place the moon phases",
    topic: "moon-phases",
    scene: "moon-phases",
    customizable: true,
    keywords: ["moon", "place", "lesson"],
    preset: { view: "place", day: 0 },
  }),
  still({
    id: "day-length-default",
    title: "Day length",
    topic: "day-length",
    scene: "day-length",
    customizable: true,
    keywords: ["day", "rotation", "spin"],
  }),
  still({
    id: "day-night-earth",
    title: "Day and night on Earth",
    topic: "day-length",
    scene: "day-night",
    customizable: true,
    keywords: ["day", "night", "earth", "lesson"],
    preset: { showPin: true, pinAngle: 0 },
  }),
  still({
    id: "tilt-earth-axis",
    title: "Earth's axis and tilt",
    topic: "tilt",
    scene: "tilt-earth-axis",
    customizable: true,
    keywords: ["tilt", "axis", "earth", "lesson"],
    preset: { tiltDeg: 23.4, showUpright: true },
  }),
  ...systemStills,
  ...artItems,
  animation({
    id: "moon-month",
    title: "Moon phases over a month",
    topic: "moon-phases",
    scene: "moon-phases",
    customizable: true,
    keywords: ["moon", "animation", "month"],
    preset: { view: "orbit", day: 0, playing: true },
    animation: { durationSec: 8, fps: 24 },
  }),
  animation({
    id: "moon-direction-teach-loop",
    title: "Waxing and waning animation",
    topic: "moon-phases",
    scene: "moon-phases",
    keywords: ["moon", "waxing", "waning", "animation"],
    preset: { view: "direction-teach", day: 0, playing: true },
    animation: { durationSec: 6, fps: 24 },
  }),
  animation({
    id: "seasons-year",
    title: "Earth’s seasons",
    topic: "seasons",
    scene: "seasons",
    customizable: true,
    keywords: ["seasons", "year", "animation"],
    preset: { day: MARCH_EQUINOX_DAY, playing: true, orbit: true },
    animation: { durationSec: 8, fps: 24 },
  }),
  animation({
    id: "orbits-motion",
    title: "Planets orbiting",
    topic: "orbits",
    scene: "orbits",
    customizable: true,
    keywords: ["orbits", "animation"],
    preset: { playing: true },
    animation: { durationSec: 8, fps: 24 },
  }),
  ...systemAnimations,
  animation({
    id: "day-length-spin",
    title: "Planets spinning",
    topic: "day-length",
    scene: "day-length",
    customizable: true,
    keywords: ["day", "spin", "animation"],
    preset: { playing: true },
    animation: { durationSec: 6, fps: 24 },
  }),
  animation({
    id: "day-night-spin",
    title: "Earth spinning",
    topic: "day-length",
    scene: "day-night",
    customizable: true,
    keywords: ["day", "night", "spin", "animation"],
    preset: { playing: true, fromAbove: false, showPin: true },
    animation: { durationSec: 6, fps: 24 },
  }),
  animation({
    id: "day-night-spin-pair",
    title: "Earth spinning, side and pole views",
    topic: "day-length",
    scene: "day-night",
    customizable: true,
    keywords: ["day", "night", "spin", "pole", "animation"],
    preset: { playing: true, pair: true, showPin: true },
    animation: { durationSec: 6, fps: 24 },
  }),
  animation({
    id: "tilt-earth-spin",
    title: "Tilted Earth spinning",
    topic: "tilt",
    scene: "tilt-earth-axis",
    customizable: true,
    keywords: ["tilt", "axis", "spin", "animation"],
    preset: { tiltDeg: 23.4, showUpright: true, playing: true },
    animation: { durationSec: 6, fps: 24 },
  }),
  still({
    id: "tilt-sun-sides",
    title: "Earth toward and away from the Sun",
    topic: "tilt",
    scene: "tilt-earth-axis",
    customizable: true,
    keywords: ["tilt", "axis", "sun", "sides"],
    preset: { tiltDeg: 23.4, showUpright: true, sides: true },
  }),
  still({
    id: "diagram-sunrise-yard",
    title: "Sunrise in the east",
    topic: "day-length",
    scene: "art",
    customizable: false,
    keywords: ["sunrise", "east", "diagram"],
    artSrc: "/assets/diagrams/sunrise-yard.svg",
  }),
  still({
    id: "diagram-sunset-yard",
    title: "Sunset in the west",
    topic: "day-length",
    scene: "art",
    customizable: false,
    keywords: ["sunset", "west", "diagram"],
    artSrc: "/assets/diagrams/sunset-yard.svg",
  }),
  still({
    id: "diagram-axis-north-star",
    title: "The axis points toward the North Star",
    topic: "tilt",
    scene: "art",
    customizable: false,
    keywords: ["axis", "north star", "diagram"],
    artSrc: "/assets/diagrams/axis-north-star.svg",
  }),
  still({
    id: "diagram-earth-and-moon-shadows",
    title: "Earth and Moon shadows",
    topic: "eclipses",
    scene: "art",
    customizable: false,
    keywords: ["shadow", "eclipse", "diagram"],
    artSrc: "/assets/diagrams/earth-and-moon-shadows.svg",
  }),
  still({
    id: "diagram-solar-eclipse-geometry",
    title: "Solar eclipse geometry",
    topic: "eclipses",
    scene: "art",
    customizable: false,
    keywords: ["solar", "eclipse", "diagram"],
    artSrc: "/assets/diagrams/solar-eclipse-geometry.svg",
  }),
  still({
    id: "diagram-solar-eclipse-sky",
    title: "Total solar eclipse",
    topic: "eclipses",
    scene: "art",
    customizable: false,
    keywords: ["solar", "eclipse", "sky", "diagram"],
    artSrc: "/assets/diagrams/solar-eclipse-sky.svg",
  }),
  still({
    id: "diagram-lunar-eclipse-geometry",
    title: "Lunar eclipse geometry",
    topic: "eclipses",
    scene: "art",
    customizable: false,
    keywords: ["lunar", "eclipse", "diagram"],
    artSrc: "/assets/diagrams/lunar-eclipse-geometry.svg",
  }),
  still({
    id: "diagram-moon-orbit-tilt",
    title: "The Moon's path is tilted",
    topic: "eclipses",
    scene: "art",
    customizable: false,
    keywords: ["moon", "orbit", "tilt", "diagram"],
    artSrc: "/assets/diagrams/moon-orbit-tilt.svg",
  }),
  still({
    id: "keyword-axis",
    title: "Axis",
    topic: "tilt",
    scene: "art",
    customizable: false,
    keywords: ["axis", "keyword"],
    artSrc: keywordAxisSrc,
  }),
  still({
    id: "keyword-axial-tilt",
    title: "Axial tilt",
    topic: "tilt",
    scene: "art",
    customizable: false,
    keywords: ["axial tilt", "keyword"],
    artSrc: keywordAxialTiltSrc,
  }),
  still({
    id: "keyword-equator",
    title: "Equator",
    topic: "day-length",
    scene: "art",
    customizable: false,
    keywords: ["equator", "keyword"],
    artSrc: keywordEquatorSrc,
  }),
  still({
    id: "keyword-hemisphere",
    title: "Hemisphere",
    topic: "day-length",
    scene: "art",
    customizable: false,
    keywords: ["hemisphere", "keyword"],
    artSrc: keywordHemisphereSrc,
  }),
  still({
    id: "keyword-direct-sunlight",
    title: "Direct sunlight",
    topic: "seasons",
    scene: "art",
    customizable: false,
    keywords: ["direct", "sunlight", "keyword"],
    artSrc: keywordDirectSunlightSrc,
  }),
  still({
    id: "keyword-indirect-sunlight",
    title: "Indirect sunlight",
    topic: "seasons",
    scene: "art",
    customizable: false,
    keywords: ["indirect", "sunlight", "keyword"],
    artSrc: keywordIndirectSunlightSrc,
  }),
  still({
    id: "keyword-waxing",
    title: "Waxing",
    topic: "moon-phases",
    scene: "art",
    customizable: false,
    keywords: ["waxing", "keyword"],
    artSrc: keywordWaxingSrc,
  }),
  still({
    id: "keyword-waning",
    title: "Waning",
    topic: "moon-phases",
    scene: "art",
    customizable: false,
    keywords: ["waning", "keyword"],
    artSrc: keywordWaningSrc,
  }),
  still({
    id: "keyword-solar-eclipse",
    title: "Solar eclipse",
    topic: "eclipses",
    scene: "art",
    customizable: false,
    keywords: ["solar", "eclipse", "keyword"],
    artSrc: keywordSolarEclipseSrc,
  }),
  still({
    id: "keyword-lunar-eclipse",
    title: "Lunar eclipse",
    topic: "eclipses",
    scene: "art",
    customizable: false,
    keywords: ["lunar", "eclipse", "keyword"],
    artSrc: keywordLunarEclipseSrc,
  }),
  still({
    id: "keyword-phase",
    title: "Phase",
    topic: "moon-phases",
    scene: "art",
    customizable: false,
    keywords: ["phase", "keyword"],
    artSrc: keywordPhaseSrc,
  }),
  still({
    id: "keyword-crescent",
    title: "Crescent",
    topic: "moon-phases",
    scene: "art",
    customizable: false,
    keywords: ["crescent", "keyword"],
    artSrc: keywordCrescentSrc,
  }),
  still({
    id: "keyword-gibbous",
    title: "Gibbous",
    topic: "moon-phases",
    scene: "art",
    customizable: false,
    keywords: ["gibbous", "keyword"],
    artSrc: keywordGibbousSrc,
  }),
  still({
    id: "keyword-degree",
    title: "Degree",
    topic: "tilt",
    scene: "art",
    customizable: false,
    keywords: ["degree", "keyword"],
    artSrc: keywordDegreeSrc,
  }),
  still({
    id: "keyword-counterclockwise",
    title: "Counterclockwise",
    topic: "day-length",
    scene: "art",
    customizable: false,
    keywords: ["counterclockwise", "keyword"],
    artSrc: keywordCounterclockwiseSrc,
  }),
  still({
    id: "keyword-orbit",
    title: "Orbit",
    topic: "orbits",
    scene: "art",
    customizable: false,
    keywords: ["orbit", "keyword"],
    artSrc: keywordOrbitSrc,
  }),
  still({
    id: "keyword-ellipse",
    title: "Ellipse",
    topic: "orbits",
    scene: "art",
    customizable: false,
    keywords: ["ellipse", "keyword"],
    artSrc: keywordEllipseSrc,
  }),
  still({
    id: "keyword-solar-day",
    title: "Solar day",
    topic: "day-length",
    scene: "art",
    customizable: false,
    keywords: ["solar day", "keyword"],
    artSrc: keywordSolarDaySrc,
  }),
  still({
    id: "keyword-eccentricity",
    title: "Eccentricity",
    topic: "orbits",
    scene: "art",
    customizable: false,
    keywords: ["eccentricity", "keyword"],
    artSrc: keywordEccentricitySrc,
  }),
  still({
    id: "keyword-orbital-period",
    title: "Orbital period",
    topic: "orbits",
    scene: "art",
    customizable: false,
    keywords: ["orbital period", "keyword"],
    artSrc: keywordOrbitalPeriodSrc,
  }),
  still({
    id: "keyword-orbital-speed",
    title: "Orbital speed",
    topic: "systems",
    scene: "art",
    customizable: false,
    keywords: ["orbital speed", "keyword"],
    artSrc: keywordOrbitalSpeedSrc,
  }),
  still({
    id: "keyword-natural-satellite",
    title: "Natural satellite",
    topic: "systems",
    scene: "art",
    customizable: false,
    keywords: ["natural satellite", "moon", "keyword"],
    artSrc: keywordNaturalSatelliteSrc,
  }),
  still({
    id: "keyword-artificial-satellite",
    title: "Artificial satellite",
    topic: "systems",
    scene: "art",
    customizable: false,
    keywords: ["artificial satellite", "keyword"],
    artSrc: keywordArtificialSatelliteSrc,
  }),
  still({
    id: "keyword-resonance",
    title: "Resonance",
    topic: "systems",
    scene: "art",
    customizable: false,
    keywords: ["resonance", "keyword"],
    artSrc: keywordResonanceSrc,
  }),
  still({
    id: "keyword-tidal-locking",
    title: "Tidal locking",
    topic: "systems",
    scene: "art",
    customizable: false,
    keywords: ["tidal locking", "keyword"],
    artSrc: keywordTidalLockingSrc,
  }),
  still({
    id: "keyword-barycenter",
    title: "Barycenter",
    topic: "systems",
    scene: "art",
    customizable: false,
    keywords: ["barycenter", "keyword"],
    artSrc: keywordBarycenterSrc,
  }),
  still({
    id: "keyword-shepherd-moon",
    title: "Shepherd moon",
    topic: "systems",
    scene: "art",
    customizable: false,
    keywords: ["shepherd moon", "keyword"],
    artSrc: keywordShepherdMoonSrc,
  }),
  still({
    id: "keyword-astronomical-unit",
    title: "Astronomical unit",
    topic: "distance",
    scene: "art",
    customizable: false,
    keywords: ["astronomical unit", "au", "keyword"],
    artSrc: keywordAstronomicalUnitSrc,
  }),
  still({
    id: "worksheet-sun-size-outline",
    title: "Size worksheet Sun edge, outline",
    topic: "size",
    scene: "worksheet-sun",
    customizable: false,
    keywords: ["worksheet", "sun", "size", "outline", "scale"],
    preset: { variant: "size-edge", art: "outline" },
  }),
  still({
    id: "worksheet-sun-size-art",
    title: "Size worksheet Sun edge, art",
    topic: "size",
    scene: "worksheet-sun",
    customizable: false,
    keywords: ["worksheet", "sun", "size", "art", "scale"],
    preset: { variant: "size-edge", art: "full" },
  }),
  still({
    id: "worksheet-sun-distance-outline",
    title: "Distance worksheet Sun, outline",
    topic: "distance",
    scene: "worksheet-sun",
    customizable: false,
    keywords: ["worksheet", "sun", "distance", "outline", "scale"],
    preset: { variant: "distance-dot", art: "outline" },
  }),
  still({
    id: "worksheet-sun-distance-art",
    title: "Distance worksheet Sun, art",
    topic: "distance",
    scene: "worksheet-sun",
    customizable: false,
    keywords: ["worksheet", "sun", "distance", "art", "scale"],
    preset: { variant: "distance-dot", art: "full" },
  }),
  still({
    id: "solar-walk-stops-outline",
    title: "Walk the Solar System stops, outline",
    topic: "distance",
    scene: "solar-walk",
    customizable: false,
    keywords: ["walk", "solar system", "scale", "outline", "activity"],
    preset: { art: "outline" },
  }),
  still({
    id: "solar-walk-stops-art",
    title: "Walk the Solar System stops, art",
    topic: "distance",
    scene: "solar-walk",
    customizable: false,
    keywords: ["walk", "solar system", "scale", "art", "activity"],
    preset: { art: "full" },
  }),
  animation({
    id: "distance-travel",
    title: "Travel at light speed",
    topic: "distance",
    scene: "distance",
    customizable: true,
    keywords: ["distance", "light", "travel", "animation"],
    preset: { travel: true, storyOn: false },
    animation: { durationSec: 8, fps: 24 },
  }),
]

export function catalogItemById(id: string): ExportCatalogItem | undefined {
  return EXPORT_CATALOG.find((item) => item.id === id)
}

export function catalogMatchesQuery(
  item: ExportCatalogItem,
  query: string
): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  if (item.title.toLowerCase().includes(needle)) return true
  if (item.topic.includes(needle)) return true
  return item.keywords.some((keyword) => keyword.includes(needle))
}
