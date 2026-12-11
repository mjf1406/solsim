import {
  bodyWorldKm,
  parentKmByCatalogId,
} from "@/lib/solar-system/distance/distance-measure"
import {
  DISTANCE_STORY_BEATS,
  storyBeatVisibleAtLightSpeed,
} from "@/lib/solar-system/distance/distance-story"
import type { LightSpeedMultiplier } from "@/lib/solar-system/distance/light-speed"
import type { DistanceBody } from "@/routes/_app/solar-system/distance/-data"
import type { SizeBodyKind } from "@/routes/_app/solar-system/size/-data"

/** Which body kinds stop a light-speed trip. All off means travel does not auto-pause. */
export type TravelAutoPauseConfig = {
  planets: boolean
  dwarfs: boolean
  moons: boolean
  asteroids: boolean
  comets: boolean
  story: boolean
}

export const TRAVEL_AUTO_PAUSE_OFF: TravelAutoPauseConfig = {
  planets: false,
  dwarfs: false,
  moons: false,
  asteroids: false,
  comets: false,
  story: false,
}

export type TravelAutoPausePresetId =
  | "off"
  | "planets"
  | "planetsAndDwarfs"
  | "planetsAndMoons"
  | "story"
  | "planetsAndStory"

export const TRAVEL_AUTO_PAUSE_PRESETS: readonly {
  id: TravelAutoPausePresetId
  label: string
}[] = [
  { id: "off", label: "Off" },
  { id: "planets", label: "Planets" },
  { id: "planetsAndDwarfs", label: "Planets + dwarfs" },
  { id: "planetsAndMoons", label: "Planets + moons" },
  { id: "story", label: "Story" },
  { id: "planetsAndStory", label: "Planets + story" },
]

export type TravelAutoPauseStop = {
  canvasId: string
  name: string
  kind: SizeBodyKind | "story"
  worldKm: number
  /** Body diameter in km. Story notes use 0. Used to keep the nose clear of a disk. */
  diameterKm: number
}

/**
 * Gap between the ship nose and the target's near edge, in CSS px.
 * Wide enough that the craft glow does not sit on the disk.
 */
export const TRAVEL_AUTO_PAUSE_GAP_PX = 80

/**
 * On-screen diameter. Matches the distance canvas: under 1px draws as a 1px proxy.
 */
export function bodyDrawDiameterPx(
  diameterKm: number,
  pxPerKmSize: number
): number {
  if (!(pxPerKmSize > 0) || !Number.isFinite(diameterKm) || !(diameterKm > 0)) {
    return 1
  }
  const raw = diameterKm * pxPerKmSize
  if (!(raw >= 1)) return 1
  return raw
}

/** Pixels to stop short of the body center. */
export function travelAutoPauseLeadPx(
  drawDiameterPx: number,
  frontInsetPx: number
): number {
  const inset =
    Number.isFinite(frontInsetPx) && frontInsetPx > 0 ? frontInsetPx : 0
  const radius =
    Number.isFinite(drawDiameterPx) && drawDiameterPx > 0
      ? drawDiameterPx / 2
      : 0
  return TRAVEL_AUTO_PAUSE_GAP_PX + radius + inset
}

/** Kilometers to stop short of the body center at the current scales. */
export function travelAutoPauseLeadKm(args: {
  diameterKm: number
  pxPerKmSize: number
  pxPerKmDistance: number
  frontInsetPx: number
}): number {
  const { diameterKm, pxPerKmSize, pxPerKmDistance, frontInsetPx } = args
  if (!(pxPerKmDistance > 0)) return 0
  const draw = bodyDrawDiameterPx(diameterKm, pxPerKmSize)
  return travelAutoPauseLeadPx(draw, frontInsetPx) / pxPerKmDistance
}

/**
 * Kilometers to stop short of a target.
 * Story notes stop with the note centered on the ship. Bodies keep a gap.
 */
export function travelStopLeadKm(
  stop: TravelAutoPauseStop,
  args: {
    pxPerKmSize: number
    pxPerKmDistance: number
    frontInsetPx: number
  }
): number {
  if (stop.kind === "story") return 0
  return travelAutoPauseLeadKm({
    diameterKm: stop.diameterKm,
    pxPerKmSize: args.pxPerKmSize,
    pxPerKmDistance: args.pxPerKmDistance,
    frontInsetPx: args.frontInsetPx,
  })
}

/** Camera km where the nose should stop for this body. */
export function travelAutoPauseApproachKm(
  worldKm: number,
  leadKm: number
): number {
  const lead = Number.isFinite(leadKm) && leadKm > 0 ? leadKm : 0
  return worldKm - lead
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
    case "story":
      return { ...TRAVEL_AUTO_PAUSE_OFF, story: true }
    case "planetsAndStory":
      return { ...TRAVEL_AUTO_PAUSE_OFF, planets: true, story: true }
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
    a.comets === b.comets &&
    a.story === b.story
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
    config.comets ||
    config.story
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
  config: TravelAutoPauseConfig,
  lightMultiple: LightSpeedMultiplier | null = null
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
      diameterKm: body.row.diameterKm,
    })
  }
  if (config.story) {
    for (const beat of DISTANCE_STORY_BEATS) {
      if (!storyBeatVisibleAtLightSpeed(beat.lightSpeeds, lightMultiple)) {
        continue
      }
      stops.push({
        canvasId: beat.id,
        name: "Story note",
        kind: "story",
        worldKm: beat.km,
        diameterKm: 0,
      })
    }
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
  lastPausedStopId: string | null,
  leadKmForStop: (stop: TravelAutoPauseStop) => number = () => 0
): TravelAutoPauseStop | null {
  if (
    !(Number.isFinite(prevKm) && Number.isFinite(nextKm)) ||
    !(nextKm > prevKm)
  ) {
    return null
  }
  let best: TravelAutoPauseStop | null = null
  let bestApproach = Infinity
  for (const stop of stops) {
    const approachKm = travelAutoPauseApproachKm(
      stop.worldKm,
      leadKmForStop(stop)
    )
    if (!(approachKm > prevKm) || approachKm > nextKm) continue
    if (lastPausedStopId != null && stop.canvasId === lastPausedStopId) continue
    if (approachKm < bestApproach) {
      best = stop
      bestApproach = approachKm
    }
  }
  return best
}
