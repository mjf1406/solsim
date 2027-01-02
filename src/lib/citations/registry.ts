export type CitationAudience = "student" | "teacher" | "data"

export type CitationGroupId =
  | "lessons"
  | "solar-system"
  | "safety"
  | "data"
  | "maps"

export type Citation = {
  id: string
  title: string
  publisher: string
  url: string
  audience: CitationAudience
  group: CitationGroupId
  asOf?: string
  note?: string
}

export const CITATION_GROUPS: readonly {
  id: CitationGroupId
  title: string
}[] = [
  { id: "lessons", title: "Lessons and science explainers" },
  { id: "solar-system", title: "Solar System worlds and far places" },
  { id: "safety", title: "Eclipse eye safety" },
  { id: "data", title: "Data and ephemerides" },
  { id: "maps", title: "Maps" },
]

export const CITATIONS = {
  "nasa-space-place-earth": {
    id: "nasa-space-place-earth",
    title: "All About Earth",
    publisher: "NASA Space Place",
    url: "https://spaceplace.nasa.gov/all-about-earth/en/",
    audience: "student",
    group: "lessons",
    note: "Earth's day, year, and place in the Solar System.",
  },
  "nasa-space-place-days": {
    id: "nasa-space-place-days",
    title: "How Long Is One Day on Other Planets?",
    publisher: "NASA Space Place",
    url: "https://spaceplace.nasa.gov/days/en/",
    audience: "student",
    group: "lessons",
    note: "Solar day versus one spin compared with the stars.",
  },
  "nasa-space-place-seasons": {
    id: "nasa-space-place-seasons",
    title: "What Causes the Seasons?",
    publisher: "NASA Space Place",
    url: "https://spaceplace.nasa.gov/seasons/en/",
    audience: "student",
    group: "lessons",
    note: "Tilt, not distance, causes the seasons. Earth is closest to the Sun in January.",
  },
  "nasa-space-place-moon-phases": {
    id: "nasa-space-place-moon-phases",
    title: "What Are the Moon's Phases?",
    publisher: "NASA Space Place",
    url: "https://spaceplace.nasa.gov/moon-phases/en/",
    audience: "student",
    group: "lessons",
    note: "The eight phases, and the 29.5-day cycle from new moon to new moon.",
  },
  "nasa-earth-facts": {
    id: "nasa-earth-facts",
    title: "Earth Facts",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/earth/facts/",
    audience: "teacher",
    group: "lessons",
    note: "Earth's 23.4 degree tilt, day length, and year.",
  },
  "nasa-moon": {
    id: "nasa-moon",
    title: "Earth's Moon",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/moon/",
    audience: "teacher",
    group: "lessons",
  },
  "nasa-moon-phases": {
    id: "nasa-moon-phases",
    title: "Moon Phases",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/moon/moon-phases/",
    audience: "teacher",
    group: "lessons",
    note: "The cycle repeats about every 29.5 days.",
  },
  "nasa-eclipses": {
    id: "nasa-eclipses",
    title: "Eclipses",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/eclipses/",
    audience: "teacher",
    group: "lessons",
  },
  "nasa-moon-eclipses": {
    id: "nasa-moon-eclipses",
    title: "The Moon and Eclipses",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/moon/eclipses/",
    audience: "teacher",
    group: "lessons",
    note: "Why the Moon can look red, and why the Moon's orbit is tilted about 5 degrees.",
  },
  "nasa-eclipse-safety": {
    id: "nasa-eclipse-safety",
    title: "Eclipse Viewing Safety",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/eclipses/safety/",
    audience: "teacher",
    group: "safety",
    note: "Regular sunglasses are not safe. Use certified eclipse glasses or a pinhole projector.",
  },
  "aas-eclipse-safety": {
    id: "aas-eclipse-safety",
    title: "How to View a Solar Eclipse Safely",
    publisher: "American Astronomical Society",
    url: "https://eclipse.aas.org/eye-safety",
    audience: "teacher",
    group: "safety",
    note: "ISO 12312-2 solar viewers, and why ordinary sunglasses are not safe.",
  },
  "nasa-solar-system": {
    id: "nasa-solar-system",
    title: "Solar System Exploration",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/solar-system/",
    audience: "student",
    group: "solar-system",
  },
  "nasa-sun-facts": {
    id: "nasa-sun-facts",
    title: "Our Sun: Facts",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/sun/facts/",
    audience: "teacher",
    group: "solar-system",
    note: "Proxima Centauri is about 4.24 light-years away.",
  },
  "nasa-jupiter-moons": {
    id: "nasa-jupiter-moons",
    title: "Jupiter Moons",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/jupiter/jupiter-moons/",
    audience: "teacher",
    group: "solar-system",
    asOf: "2026",
    note: "Jupiter has more than 100 known moons.",
  },
  "nasa-voyager": {
    id: "nasa-voyager",
    title: "Voyager",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/mission/voyager/",
    audience: "teacher",
    group: "solar-system",
    asOf: "2026",
    note: "Voyager 1 is still flying outward. Distances change over time.",
  },
  "nasa-oort-cloud": {
    id: "nasa-oort-cloud",
    title: "Oort Cloud",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/solar-system/oort-cloud/",
    audience: "teacher",
    group: "solar-system",
    note: "Scientists think the Oort Cloud is a giant shell. NASA has no direct images of it.",
  },
  "nasa-kuiper-belt": {
    id: "nasa-kuiper-belt",
    title: "The Kuiper Belt",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/solar-system/kuiper-belt/",
    audience: "teacher",
    group: "solar-system",
  },
  "nasa-heliosphere": {
    id: "nasa-heliosphere",
    title: "Heliosphere",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/heliosphere/",
    audience: "teacher",
    group: "solar-system",
  },
  "nasa-orbits": {
    id: "nasa-orbits",
    title: "Basics of Space Flight, Chapter 3: Gravity and Mechanics",
    publisher: "NASA Science",
    url: "https://science.nasa.gov/learn/basics-of-space-flight/chapter3-2/",
    audience: "teacher",
    group: "data",
    note: "Why planets follow ellipses around the Sun.",
  },
  "jpl-horizons": {
    id: "jpl-horizons",
    title: "Horizons System",
    publisher: "NASA JPL Solar System Dynamics",
    url: "https://ssd.jpl.nasa.gov/horizons/",
    audience: "data",
    group: "data",
    note: "Positions and orbits used for the simulation snapshot.",
  },
  "jpl-approx-pos": {
    id: "jpl-approx-pos",
    title: "Approximate Positions of the Planets",
    publisher: "NASA JPL Solar System Dynamics",
    url: "https://ssd.jpl.nasa.gov/planets/approx_pos.html",
    audience: "data",
    group: "data",
    note: "Keplerian orbit formulas used for classroom-scale motion.",
  },
  "jpl-phys-par": {
    id: "jpl-phys-par",
    title: "Planetary Physical Parameters",
    publisher: "NASA JPL Solar System Dynamics",
    url: "https://ssd.jpl.nasa.gov/planets/phys_par.html",
    audience: "data",
    group: "data",
    note: "Sizes, masses, and rotation periods.",
  },
  "jpl-sbdb": {
    id: "jpl-sbdb",
    title: "Small-Body Database Lookup",
    publisher: "NASA JPL Solar System Dynamics",
    url: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html",
    audience: "data",
    group: "data",
  },
  "jpl-glossary": {
    id: "jpl-glossary",
    title: "Solar System Dynamics Glossary",
    publisher: "NASA JPL Solar System Dynamics",
    url: "https://ssd.jpl.nasa.gov/glossary/",
    audience: "teacher",
    group: "data",
    note: "Orbit words such as perihelion, aphelion, and semi-major axis.",
  },
  "nasa-orbital-debris": {
    id: "nasa-orbital-debris",
    title: "Orbital Debris Program Office",
    publisher: "NASA",
    url: "https://orbitaldebris.jsc.nasa.gov/",
    audience: "teacher",
    group: "solar-system",
    asOf: "2026",
    note: "Counts of satellites and debris in Earth orbit change over time.",
  },
  "natural-earth": {
    id: "natural-earth",
    title: "Natural Earth",
    publisher: "Natural Earth",
    url: "https://www.naturalearthdata.com/",
    audience: "data",
    group: "maps",
    note: "Public-domain coastlines used on the lesson globes.",
  },
} as const satisfies Record<string, Citation>

export type CitationId = keyof typeof CITATIONS

export const ALLOWED_CITATION_HOSTS = [
  "nasa.gov",
  "aas.org",
  "naturalearthdata.com",
  "gps.gov",
  "noaa.gov",
  "goes-r.gov",
] as const

export function citationById(id: CitationId): Citation {
  return CITATIONS[id]
}

export function citationsFor(ids: readonly CitationId[]): Citation[] {
  return ids.map((id) => citationById(id))
}

export function citationHostAllowed(url: string): boolean {
  let host: string
  try {
    host = new URL(url).hostname.toLowerCase()
  } catch {
    return false
  }
  return ALLOWED_CITATION_HOSTS.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  )
}

export function citationsInGroup(group: CitationGroupId): Citation[] {
  return Object.values(CITATIONS).filter((citation) => citation.group === group)
}

export function citationIdsInGroup(group: CitationGroupId): CitationId[] {
  return citationsInGroup(group).map((citation) => citation.id as CitationId)
}
