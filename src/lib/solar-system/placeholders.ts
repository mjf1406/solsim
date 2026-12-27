import type { SizeBodyKind } from "@/routes/_app/concepts/size/-data"

const PLACEHOLDER_BASE = "/assets/placeholders"
const STARS_BASE = "/assets/stars"
const PLANETS_BASE = "/assets/planets"
const NATURAL_SATELLITES_BASE = "/assets/natural-satellites"

/** Display names with real disk SVGs under `public/assets/stars/`. */
const STAR_DISK_NAMES = new Set(["Sun"])

/** Display names with real disk SVGs under `public/assets/planets/`. */
const PLANET_DISK_NAMES = new Set([
  "Earth",
  "Mars",
  "Mercury",
  "Uranus",
  "Venus",
  "Jupiter",
  "Saturn",
  "Neptune",
])

/** Display names with real disk SVGs under `public/assets/natural-satellites/`. */
const MOON_DISK_NAMES = new Set(["Moon"])

/** Earth disk seen from above the north pole, for top-down and spin views. */
export const EARTH_NORTH_POLE_SRC = `${PLANETS_BASE}/Earth_north-pole.svg`

/** Mars disk seen from above the north pole, for top-down and spin views. */
export const MARS_NORTH_POLE_SRC = `${PLANETS_BASE}/Mars_north-pole.svg`

/** Mercury disk seen from above the north pole, for top-down and spin views. */
export const MERCURY_NORTH_POLE_SRC = `${PLANETS_BASE}/Mercury_north-pole.svg`

/** Venus disk seen from above the north pole, for top-down and spin views. */
export const VENUS_NORTH_POLE_SRC = `${PLANETS_BASE}/Venus_north-pole.svg`

/** Jupiter disk seen from above the north pole, for top-down and spin views. */
export const JUPITER_NORTH_POLE_SRC = `${PLANETS_BASE}/Jupiter_north-pole.svg`

/** Saturn disk seen from above the north pole, for top-down and spin views. */
export const SATURN_NORTH_POLE_SRC = `${PLANETS_BASE}/Saturn_north-pole.svg`

/** Neptune disk seen from above the north pole, for top-down and spin views. */
export const NEPTUNE_NORTH_POLE_SRC = `${PLANETS_BASE}/Neptune_north-pole.svg`

/** Disk image URL for a solar-system body; prefers real art when available. */
export function bodyDiskSrc(name: string, kind: SizeBodyKind): string {
  const displayName = name.trim()
  if (kind === "star" && STAR_DISK_NAMES.has(displayName)) {
    return `${STARS_BASE}/${displayName}.svg`
  }
  if (kind === "planet" && PLANET_DISK_NAMES.has(displayName)) {
    return `${PLANETS_BASE}/${displayName}.svg`
  }
  if (kind === "moon" && MOON_DISK_NAMES.has(displayName)) {
    return `${NATURAL_SATELLITES_BASE}/${displayName}.svg`
  }
  return placeholderSrc(name, kind)
}

/**
 * Disk for a from-above or spin-around-the-axis view.
 * Earth, Mars, Mercury, Venus, Jupiter, Saturn, and Neptune use the north-pole art; every other body keeps `bodyDiskSrc`.
 */
export function fromAboveDiskSrc(name: string, kind: SizeBodyKind): string {
  if (kind === "planet") {
    const displayName = name.trim()
    if (displayName === "Earth") return EARTH_NORTH_POLE_SRC
    if (displayName === "Mars") return MARS_NORTH_POLE_SRC
    if (displayName === "Mercury") return MERCURY_NORTH_POLE_SRC
    if (displayName === "Venus") return VENUS_NORTH_POLE_SRC
    if (displayName === "Jupiter") return JUPITER_NORTH_POLE_SRC
    if (displayName === "Saturn") return SATURN_NORTH_POLE_SRC
    if (displayName === "Neptune") return NEPTUNE_NORTH_POLE_SRC
  }
  return bodyDiskSrc(name, kind)
}

/** Placeholder disk image for a solar-system body on canvas views. */
export function placeholderSrc(name: string, kind: SizeBodyKind): string {
  const n = name.trim().toLowerCase()
  if (kind === "star" || n === "sun") return `${PLACEHOLDER_BASE}/sun.svg`
  if (kind === "scifi") return `${PLACEHOLDER_BASE}/asteroid.svg`
  if (kind === "asteroid") return `${PLACEHOLDER_BASE}/asteroid.svg`
  if (kind === "comet") return `${PLACEHOLDER_BASE}/comet.svg`
  if (kind === "dwarf") return `${PLACEHOLDER_BASE}/dwarf-planet.svg`
  if (kind === "planet") {
    const map: Record<string, string> = {
      mercury: "mercury",
      venus: "venus",
      earth: "earth",
      mars: "mars",
      jupiter: "jupiter",
      saturn: "saturn",
      uranus: "uranus",
      neptune: "neptune",
    }
    const file = map[n]
    if (file) return `${PLACEHOLDER_BASE}/${file}.svg`
    return `${PLACEHOLDER_BASE}/dwarf-planet.svg`
  }
  return `${PLACEHOLDER_BASE}/natural-satellite.svg`
}
