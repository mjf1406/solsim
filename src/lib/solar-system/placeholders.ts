import type { SizeBodyKind } from "@/routes/_app/concepts/size/-data"

const PLACEHOLDER_BASE = "/assets/placeholders"
const GENERICS_BASE = "/assets/generics"
const STARS_BASE = "/assets/stars"
const PLANETS_BASE = "/assets/planets"
const DWARF_PLANETS_BASE = "/assets/dwarf-planets"
const NATURAL_SATELLITES_BASE = "/assets/natural-satellites"

const GENERIC_MOON_SRCS = [
  `${GENERICS_BASE}/Moon_1.svg`,
  `${GENERICS_BASE}/Moon_2.svg`,
  `${GENERICS_BASE}/Moon_3.svg`,
] as const

const GENERIC_ASTEROID_SRCS = [
  `${GENERICS_BASE}/Asteroid_1.svg`,
  `${GENERICS_BASE}/Asteroid_2.svg`,
  `${GENERICS_BASE}/Asteroid_3.svg`,
] as const

const GENERIC_COMET_SRCS = [
  `${GENERICS_BASE}/Comet_1.svg`,
  `${GENERICS_BASE}/Comet_2.svg`,
  `${GENERICS_BASE}/Comet_3.svg`,
] as const

const GENERIC_DWARF_SRCS = [
  `${DWARF_PLANETS_BASE}/DwarfPlanet_1.svg`,
  `${DWARF_PLANETS_BASE}/DwarfPlanet_2.svg`,
  `${DWARF_PLANETS_BASE}/DwarfPlanet_3.svg`,
] as const

/** Stable index from a body name so the same world always gets the same generic drawing. */
function genericDiskSrc(name: string, srcs: readonly string[]): string {
  const key = name.trim().toLowerCase()
  let hash = 2166136261
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return srcs[(hash >>> 0) % srcs.length]!
}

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

/**
 * Dwarf-planet side art. Pluto files live under `planets/` even though Pluto
 * is catalogued as a dwarf.
 */
const DWARF_DISK_SRC: Record<string, string> = {
  Ceres: `${DWARF_PLANETS_BASE}/Ceres.svg`,
  Pluto: `${PLANETS_BASE}/Pluto.svg`,
  Haumea: `${DWARF_PLANETS_BASE}/Haumea.svg`,
  Makemake: `${DWARF_PLANETS_BASE}/Makemake.svg`,
  Eris: `${DWARF_PLANETS_BASE}/Eris.svg`,
  Gonggong: `${DWARF_PLANETS_BASE}/Gonggong.svg`,
}

/** Display names with real disk SVGs under `public/assets/natural-satellites/`. */
const MOON_DISK_NAMES = new Set([
  "Moon",
  "Phobos",
  "Deimos",
  "Charon",
  "Io",
  "Europa",
  "Ganymede",
  "Callisto",
  "Tethys",
  "Dione",
  "Rhea",
  "Titan",
  "Iapetus",
  "Miranda",
  "Ariel",
  "Umbriel",
  "Titania",
  "Oberon",
  "Triton",
  "Proteus",
])

/** Irregular moons whose drawings are not circular. */
const IRREGULAR_MOON_DISK_NAMES = new Set(["Phobos", "Deimos", "Proteus"])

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

/** Uranus disk seen from above the north pole, for top-down and spin views. */
export const URANUS_NORTH_POLE_SRC = `${PLANETS_BASE}/Uranus_north-pole.svg`

/** Neptune disk seen from above the north pole, for top-down and spin views. */
export const NEPTUNE_NORTH_POLE_SRC = `${PLANETS_BASE}/Neptune_north-pole.svg`

/** Pluto disk seen from above the north pole, for top-down and spin views. */
export const PLUTO_NORTH_POLE_SRC = `${PLANETS_BASE}/Pluto_north-pole.svg`

/** Ceres disk seen from above the north pole, for top-down and spin views. */
export const CERES_NORTH_POLE_SRC = `${DWARF_PLANETS_BASE}/Ceres_north-pole.svg`

/** Haumea disk seen from above the north pole, for top-down and spin views. */
export const HAUMEA_NORTH_POLE_SRC = `${DWARF_PLANETS_BASE}/Haumea_north-pole.svg`

const NORTH_POLE_SRC: Record<string, string> = {
  Earth: EARTH_NORTH_POLE_SRC,
  Mars: MARS_NORTH_POLE_SRC,
  Mercury: MERCURY_NORTH_POLE_SRC,
  Venus: VENUS_NORTH_POLE_SRC,
  Jupiter: JUPITER_NORTH_POLE_SRC,
  Saturn: SATURN_NORTH_POLE_SRC,
  Uranus: URANUS_NORTH_POLE_SRC,
  Neptune: NEPTUNE_NORTH_POLE_SRC,
  Pluto: PLUTO_NORTH_POLE_SRC,
  Ceres: CERES_NORTH_POLE_SRC,
  Haumea: HAUMEA_NORTH_POLE_SRC,
}

/** Disk image URL for a solar-system body; prefers real art when available. */
export function bodyDiskSrc(name: string, kind: SizeBodyKind): string {
  const displayName = name.trim()
  if (kind === "star" && STAR_DISK_NAMES.has(displayName)) {
    return `${STARS_BASE}/${displayName}.svg`
  }
  if (kind === "planet" && PLANET_DISK_NAMES.has(displayName)) {
    return `${PLANETS_BASE}/${displayName}.svg`
  }
  if (kind === "dwarf") {
    const dwarfSrc = DWARF_DISK_SRC[displayName]
    if (dwarfSrc) return dwarfSrc
  }
  if (kind === "moon" && MOON_DISK_NAMES.has(displayName)) {
    return `${NATURAL_SATELLITES_BASE}/${displayName}.svg`
  }
  return placeholderSrc(name, kind)
}

/**
 * Disk for a from-above or spin-around-the-axis view.
 * Bodies with north-pole art use that drawing. Every other body keeps `bodyDiskSrc`.
 */
export function fromAboveDiskSrc(name: string, kind: SizeBodyKind): string {
  if (kind === "planet" || kind === "dwarf") {
    const polar = NORTH_POLE_SRC[name.trim()]
    if (polar) return polar
  }
  return bodyDiskSrc(name, kind)
}

/** True when a from-above view is showing the side drawing instead of polar art. */
export function isSideViewOnFromAbove(
  name: string,
  kind: SizeBodyKind
): boolean {
  if (kind === "star") return false
  return fromAboveDiskSrc(name, kind) === bodyDiskSrc(name, kind)
}

/**
 * Haumea is drawn as an ellipse, and Phobos, Deimos, and Proteus are irregular,
 * so circular crops would hide their outlines.
 */
export function diskKeepsRoundClip(name: string): boolean {
  const displayName = name.trim()
  if (displayName === "Haumea") return false
  if (IRREGULAR_MOON_DISK_NAMES.has(displayName)) return false
  return true
}

/** Same outline rule, keyed by the disk URL used on canvas sprites. */
export function diskSrcKeepsRoundClip(src: string): boolean {
  if (src.includes("/dwarf-planets/Haumea")) return false
  if (src.includes("/assets/generics/Asteroid_")) return false
  if (src.includes("/assets/generics/Comet_")) return false
  if (src.includes("/natural-satellites/Phobos")) return false
  if (src.includes("/natural-satellites/Deimos")) return false
  if (src.includes("/natural-satellites/Proteus")) return false
  return true
}

/** Placeholder disk image for a solar-system body on canvas views. */
export function placeholderSrc(name: string, kind: SizeBodyKind): string {
  const n = name.trim().toLowerCase()
  if (kind === "star" || n === "sun") return `${PLACEHOLDER_BASE}/sun.svg`
  if (kind === "scifi" || kind === "asteroid") {
    return genericDiskSrc(name, GENERIC_ASTEROID_SRCS)
  }
  if (kind === "comet") return genericDiskSrc(name, GENERIC_COMET_SRCS)
  if (kind === "dwarf") return genericDiskSrc(name, GENERIC_DWARF_SRCS)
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
  return genericDiskSrc(name, GENERIC_MOON_SRCS)
}
