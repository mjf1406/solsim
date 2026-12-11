import {
  bodyWorldKm,
  parentKmByCatalogId,
} from "@/lib/solar-system/distance/distance-measure"
import type { DistanceBody } from "@/routes/_app/solar-system/distance/-data"
import type { SizeBodyKind } from "@/routes/_app/solar-system/size/-data"

/** Which body kinds stop a light-speed trip. All off means travel does not auto-pause. */
export type TravelAutoPauseConfig = {
  planets: boolean
  dwarfs: boolean
  moons: boolean
  asteroids: boolean
  comets: boolean
}

export const TRAVEL_AUTO_PAUSE_OFF: TravelAutoPauseConfig = {
  planets: false,
  dwarfs: false,
  moons: false,
  asteroids: false,
  comets: false,
}

export type TravelAutoPausePresetId =
  | "off"
  | "planets"
  | "planetsAndDwarfs"
  | "planetsAndMoons"

export const TRAVEL_AUTO_PAUSE_PRESETS: readonly {
  id: TravelAutoPausePresetId
  label: string
}[] = [
  { id: "off", label: "Off" },
  { id: "planets", label: "Planets" },
  { id: "planetsAndDwarfs", label: "Planets + dwarfs" },
  { id: "planetsAndMoons", label: "Planets + moons" },
]

export type TravelAutoPauseStop = {
  canvasId: string
  name: string
  kind: SizeBodyKind
  worldKm: number
}

export function travelAutoPausePreset(
  id: TravelAutoPausePresetId
): TravelAutoPauseConfig {
  switch (id) {
    case "off":
      return { ...TRAVEL_AUTO_PAUSE_OFF }
    case "planets":
      return { ...TRAVEL_AUTO_PAUSE_OFF, planets: true }
    case "planetsAndDwarfs":
      return { ...TRAVEL_AUTO_PAUSE_OFF, planets: true, dwarfs: true }
    case "planetsAndMoons":
      return { ...TRAVEL_AUTO_PAUSE_OFF, planets: true, moons: true }
  }
}

export function sameTravelAutoPauseConfig(
  a: TravelAutoPauseConfig,
  b: TravelAutoPauseConfig
): boolean {
  return (
    a.planets === b.planets &&
    a.dwarfs === b.dwarfs &&
    a.moons === b.moons &&
    a.asteroids === b.asteroids &&
    a.comets === b.comets
  )
}

export function classifyTravelAutoPausePreset(
  config: TravelAutoPauseConfig
): TravelAutoPausePresetId | "custom" {
  for (const preset of TRAVEL_AUTO_PAUSE_PRESETS) {
    if (sameTravelAutoPauseConfig(config, travelAutoPausePreset(preset.id))) {
      return preset.id
    }
  }
  return "custom"
}

export function travelAutoPauseIsActive(
  config: TravelAutoPauseConfig
): boolean {
  return (
    config.planets ||
    config.dwarfs ||
    config.moons ||
    config.asteroids ||
    config.comets
  )
}

function moonParentKind(
  body: DistanceBody,
  bodies: readonly DistanceBody[]
): "planet" | "dwarf" | null {
  if (body.kind !== "moon" || !body.parentPlanetId) return null
  const parent = bodies.find(
    (item) =>
      (item.kind === "planet" || item.kind === "dwarf") &&
      item.row.id === body.parentPlanetId
  )
  if (parent?.kind === "planet" || parent?.kind === "dwarf") return parent.kind
  return null
}

/**
 * Moons follow the planet toggles:
 * - planets on, dwarfs off: moons of major planets
 * - dwarfs on, planets off: moons of dwarf planets
 * - both on, or both off: every moon
 */
function moonMatchesAutoPause(
  body: DistanceBody,
  config: TravelAutoPauseConfig,
  bodies: readonly DistanceBody[]
): boolean {
  if (!config.moons) return false
  const parentKind = moonParentKind(body, bodies)
  if (config.planets && !config.dwarfs) return parentKind === "planet"
  if (config.dwarfs && !config.planets) return parentKind === "dwarf"
  return true
}

function bodyMatchesAutoPause(
  body: DistanceBody,
  config: TravelAutoPauseConfig,
  bodies: readonly DistanceBody[]
): boolean {
  switch (body.kind) {
    case "planet":
      return config.planets
    case "dwarf":
      return config.dwarfs
    case "asteroid":
      return config.asteroids
    case "comet":
      return config.comets
    case "moon":
      return moonMatchesAutoPause(body, config, bodies)
    default:
      return false
  }
}

/** Bodies the trip should stop at, nearest to the Sun first. */
export function collectAutoPauseStops(
  bodies: readonly DistanceBody[],
  config: TravelAutoPauseConfig
): TravelAutoPauseStop[] {
  if (!travelAutoPauseIsActive(config)) return []
  const parents = parentKmByCatalogId(bodies)
  const stops: TravelAutoPauseStop[] = []
  for (const body of bodies) {
    if (!bodyMatchesAutoPause(body, config, bodies)) continue
    const worldKm = bodyWorldKm(body, parents)
    if (worldKm == null || !Number.isFinite(worldKm)) continue
    stops.push({
      canvasId: body.canvasId,
      name: body.row.name,
      kind: body.kind,
      worldKm,
    })
  }
  stops.sort(
    (a, b) => a.worldKm - b.worldKm || a.canvasId.localeCompare(b.canvasId)
  )
  return stops
}

/**
 * First stop the camera crosses while moving outward.
 * `lastPausedStopId` is skipped so Play does not stop on the same body again.
 */
export function findCrossedAutoPauseStop(
  stops: readonly TravelAutoPauseStop[],
  prevKm: number,
  nextKm: number,
  lastPausedStopId: string | null
): TravelAutoPauseStop | null {
  if (
    !(Number.isFinite(prevKm) && Number.isFinite(nextKm)) ||
    !(nextKm > prevKm)
  ) {
    return null
  }
  let best: TravelAutoPauseStop | null = null
  for (const stop of stops) {
    if (!(stop.worldKm > prevKm) || stop.worldKm > nextKm) continue
    if (lastPausedStopId != null && stop.canvasId === lastPausedStopId) continue
    if (best == null || stop.worldKm < best.worldKm) best = stop
  }
  return best
}
