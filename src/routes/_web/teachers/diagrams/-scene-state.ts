import {
  applyBodyTypePreset,
  classifyBodyTypePreset,
  SIZE_BODY_KIND_ORDER,
  type BodyTypePresetId,
  type MoonParentPolicy,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import {
  DISTANCE_UNITS,
  type DistanceUnitOrAll,
} from "@/lib/solar-system/distance/distance-units"
import { findTravelSpeedPreset } from "@/lib/solar-system/distance/light-speed"
import type { DayLengthSort } from "@/lib/solar-system/day-length/day-length-model"
import type { DayLengthPreset } from "@/lib/solar-system/tilt/day-length"
import type { MoonSkyView } from "@/lib/solar-system/moon/moon-phase-model"
import type { OrbitPathModel } from "@/lib/solar-system/orbits/orbit-path-sample"
import { pxPerKmForMoonOnePx } from "@/lib/solar-system/scale/scale-presets"
import type { SizeLayoutMode } from "@/lib/solar-system/size/size-layout"
import {
  applySatellitePreset,
  classifySatellitePreset,
  SATELLITE_KIND_ORDER,
  type SatelliteDisplayFilter,
  type SatellitePresetId,
} from "@/lib/solar-system/systems/satellite-filter"
import {
  isSystemSlug,
  type SystemSlug,
} from "@/lib/solar-system/systems/system-registry"
import {
  DECEMBER_SOLSTICE_DAY,
  parseTiltOverrides,
  PERIHELION_DAY,
  serializeTiltOverrides,
  type TiltBodyKind,
  type TiltOverrides,
  type TiltSort,
} from "@/lib/solar-system/tilt/tilt-model"
import { DIRECT_SUN_DEG } from "@/lib/solar-system/tilt/sunlight-spread"
import type { MoonPhasesCanvasView } from "@/routes/_app/concepts/moon-phases/-components/moon-phases-canvas"
import type { SizeCanvasLabelMode } from "@/routes/_app/concepts/size/-data"
import type { CompareMode } from "@/routes/_app/solar-system/systems/-components/planetary-system-canvas"

import type { ExportCatalogItem, SceneId } from "@/lib/export/types"

const BODY_PRESETS = new Set<BodyTypePresetId>([
  "planets",
  "planetsAndMoons",
  "auto",
])
const SATELLITE_PRESETS = new Set<SatellitePresetId>([
  "major",
  "natural",
  "all",
])
const LABEL_MODES = new Set<SizeCanvasLabelMode>(["on", "auto", "off"])
const LAYOUT_MODES = new Set<SizeLayoutMode>(["orbit", "size", "stack"])
const ORBIT_MODELS = new Set<OrbitPathModel>(["circle", "kepler"])
const MOON_VIEWS = new Set<MoonPhasesCanvasView>([
  "overview",
  "orbit",
  "space",
  "earth-closeup",
  "shape-teach",
  "direction-teach",
  "compare-shadow",
  "place",
])
const SKY_VIEWS = new Set<MoonSkyView>(["both", "north", "south"])
const DISTANCE_UNIT_SET = new Set<DistanceUnitOrAll>([...DISTANCE_UNITS, "all"])
const TILT_KINDS: TiltBodyKind[] = ["planet", "dwarf", "moon"]

export type SizeSceneState = {
  scene: "size"
  layout: SizeLayoutMode
  labels: SizeCanvasLabelMode
  filter: SizeBodyDisplayFilter
  pxPerKm: number
  selectedBodyId: string | null
}

export type DistanceSceneState = {
  scene: "distance"
  filter: SizeBodyDisplayFilter
  pxPerKmSize: number | null
  pxPerKmDistance: number | null
  storyOn: boolean
  orbitOn: boolean
  selectedBodyId: string | null
  travel: boolean
  travelPresetId: string
  rulerUnit: DistanceUnitOrAll
}

export type OrbitsSceneState = {
  scene: "orbits"
  filter: SizeBodyDisplayFilter
  pxPerKmSize: number | null
  pxPerKmDistance: number | null
  orbitModel: OrbitPathModel
  playing: boolean
  speed: number
  simTimeSec: number
  selectedBodyId: string | null
}

export type TiltSceneState = {
  scene: "tilt"
  kinds: Record<TiltBodyKind, boolean>
  sort: TiltSort
  selectedId: string | null
  overrides: TiltOverrides
}

export type SeasonsSceneState = {
  scene: "seasons"
  day: number
  playing: boolean
  pair: boolean
  spreadRays: boolean
  stationaryQuarters: boolean
  showSeasonLabels: boolean
  showTiltLabels: boolean
  caption: string
  pairLeftCaption: string
  pairRightCaption: string
  bodyId: string | null
  omitSun: boolean
  hideNight: boolean
  tiltDeg: number | null
  colorizeFocusBeams: boolean
  labelRays: boolean
  pairSharedSun: boolean
  pairRightDay: number
}

export type SunlightCompareSceneState = {
  scene: "sunlight-compare"
  compact: boolean
}

export type SunlightAngleSceneState = {
  scene: "sunlight-angle"
  angleDeg: number
  showChrome: boolean
}

export type SeasonsDayLengthSceneState = {
  scene: "seasons-day-length"
  preset: DayLengthPreset
}

export type EquinoxGlobeSceneState = {
  scene: "equinox-globe"
  tip: "toward" | "away"
  sunOnRight: boolean
  showLabels: boolean
  hideSunDisk: boolean
}

export type EquinoxPairSceneState = {
  scene: "equinox-pair"
  showLabels: boolean
}

export type MoonPhasesSceneState = {
  scene: "moon-phases"
  view: MoonPhasesCanvasView
  day: number
  playing: boolean
  skyView: MoonSkyView
  showEarthView: boolean
  showPhaseName: boolean
  showLitPercent: boolean
  showWaxingWaning: boolean
  caption: string
}

export type DayLengthSceneState = {
  scene: "day-length"
  planets: boolean
  dwarfs: boolean
  earthMoon: boolean
  majorMoons: boolean
  innerMoons: boolean
  outerMoons: boolean
  dwarfMoons: boolean
  sort: DayLengthSort
  playing: boolean
  speed: number
  lineupToken: number
  simTimeSec: number
}

export type SystemSceneState = {
  scene: "system"
  slug: string
  filter: SatelliteDisplayFilter
  pxPerKmSize: number | null
  pxPerKmDistance: number | null
  orbitModel: OrbitPathModel
  barycenterEnabled: boolean
  rotationEnabled: boolean
  revolutionEnabled: boolean
  playing: boolean
  speed: number
  simTimeSec: number
  compareSlugs: SystemSlug[]
  compareMode: CompareMode
}

export type ArtSceneState = {
  scene: "art"
}

export type WorksheetSunSceneState = {
  scene: "worksheet-sun"
  variant: "size-edge" | "distance-dot"
  art: "outline" | "full"
}

export type SolarWalkSceneState = {
  scene: "solar-walk"
  art: "outline" | "full"
}

export type DayNightSceneState = {
  scene: "day-night"
  pinAngleDeg: number
  spinning: boolean
  showPin: boolean
  fromAbove: boolean
  pair: boolean
}

export type TiltEarthAxisSceneState = {
  scene: "tilt-earth-axis"
  tiltDeg: number
  showUpright: boolean
  spinning: boolean
  sides: boolean
}

export type SceneState =
  | SizeSceneState
  | DistanceSceneState
  | OrbitsSceneState
  | TiltSceneState
  | SeasonsSceneState
  | SunlightCompareSceneState
  | SunlightAngleSceneState
  | SeasonsDayLengthSceneState
  | EquinoxGlobeSceneState
  | EquinoxPairSceneState
  | MoonPhasesSceneState
  | DayLengthSceneState
  | DayNightSceneState
  | TiltEarthAxisSceneState
  | SystemSceneState
  | ArtSceneState
  | WorksheetSunSceneState
  | SolarWalkSceneState

export type DiagramEditorSearch = {
  layout?: SizeLayoutMode
  labels?: SizeCanvasLabelMode
  preset?: string
  k?: string
  moon?: MoonParentPolicy
  zoom?: number
  zoom_size?: number
  zoom_dist?: number
  body?: string
  story?: boolean
  orbit?: boolean
  travel?: boolean
  travel_preset?: string
  unit?: DistanceUnitOrAll
  orbit_model?: OrbitPathModel
  playing?: boolean
  speed?: number
  time?: number
  sort?: string
  kinds?: string
  tilts?: string
  day?: number
  pair?: boolean
  spread?: boolean
  quarters?: boolean
  season_labels?: boolean
  tilt_labels?: boolean
  caption?: string
  pair_left?: string
  pair_right?: string
  omit_sun?: boolean
  hide_night?: boolean
  tilt?: number
  color_beams?: boolean
  ray_labels?: boolean
  pair_sun?: boolean
  pair_right_day?: number
  compact?: boolean
  angle?: number
  chrome?: boolean
  daylight?: DayLengthPreset
  tip?: "toward" | "away"
  sun?: "left" | "right"
  globe_labels?: boolean
  hide_sun?: boolean
  view?: string
  sky?: MoonSkyView
  earth_view?: boolean
  phase_name?: boolean
  lit?: boolean
  waxing?: boolean
  planets?: boolean
  dwarfs?: boolean
  moons?: boolean
  earthMoon?: boolean
  majorMoons?: boolean
  innerMoons?: boolean
  outerMoons?: boolean
  dwarfMoons?: boolean
  lineup?: number
  barycenter?: boolean
  spin?: boolean
  revolve?: boolean
  compare?: string
  compare_mode?: CompareMode
}

function presetRecord(
  item: ExportCatalogItem
): Record<string, string | number | boolean> {
  return item.preset ?? {}
}

function presetNumber(
  preset: Record<string, string | number | boolean>,
  key: string,
  fallback: number
): number {
  const value = preset[key]
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function presetString(
  preset: Record<string, string | number | boolean>,
  key: string,
  fallback: string
): string {
  const value = preset[key]
  return typeof value === "string" && value.trim() !== "" ? value : fallback
}

function presetBool(
  preset: Record<string, string | number | boolean>,
  key: string,
  fallback: boolean
): boolean {
  const value = preset[key]
  return typeof value === "boolean" ? value : fallback
}

export function encodeBodyFilter(filter: SizeBodyDisplayFilter): string {
  return SIZE_BODY_KIND_ORDER.map((kind) =>
    filter.kindVisibility[kind] === "visible" ? "v" : "h"
  ).join("")
}

export function decodeBodyFilter(
  k: string | undefined,
  moon: MoonParentPolicy | undefined,
  fallback: SizeBodyDisplayFilter
): SizeBodyDisplayFilter {
  if (!k || k.length !== SIZE_BODY_KIND_ORDER.length) return fallback
  const kindVisibility = { ...fallback.kindVisibility }
  for (let index = 0; index < SIZE_BODY_KIND_ORDER.length; index += 1) {
    const ch = k[index]
    if (ch !== "v" && ch !== "h") return fallback
    kindVisibility[SIZE_BODY_KIND_ORDER[index]!] =
      ch === "v" ? "visible" : "hidden"
  }
  return {
    kindVisibility,
    moonParentPolicy: moon ?? fallback.moonParentPolicy,
  }
}

export function encodeSatelliteFilter(filter: SatelliteDisplayFilter): string {
  return SATELLITE_KIND_ORDER.map((kind) =>
    filter.kindVisibility[kind] === "visible" ? "v" : "h"
  ).join("")
}

export function decodeSatelliteFilter(
  k: string | undefined,
  fallback: SatelliteDisplayFilter
): SatelliteDisplayFilter {
  if (!k || k.length !== SATELLITE_KIND_ORDER.length) return fallback
  const kindVisibility = { ...fallback.kindVisibility }
  for (let index = 0; index < SATELLITE_KIND_ORDER.length; index += 1) {
    const ch = k[index]
    if (ch !== "v" && ch !== "h") return fallback
    kindVisibility[SATELLITE_KIND_ORDER[index]!] =
      ch === "v" ? "visible" : "hidden"
  }
  return { kindVisibility }
}

function parseString(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim() !== "") return value.trim()
  return undefined
}

function parseNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "") {
    const next = Number(value)
    if (Number.isFinite(next)) return next
  }
  return undefined
}

function parseBool(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value
  if (value === "true" || value === "1") return true
  if (value === "false" || value === "0") return false
  return undefined
}

function parsePositive(value: unknown): number | undefined {
  const next = parseNumber(value)
  return next != null && next > 0 ? next : undefined
}

export function sceneStateFromItem(item: ExportCatalogItem): SceneState {
  const preset = presetRecord(item)
  switch (item.scene) {
    case "size":
      return {
        scene: "size",
        layout: "orbit",
        labels: "on",
        filter: applyBodyTypePreset("planets"),
        pxPerKm: pxPerKmForMoonOnePx(),
        selectedBodyId: null,
      }
    case "distance":
      return {
        scene: "distance",
        filter: applyBodyTypePreset("planets"),
        pxPerKmSize: null,
        pxPerKmDistance: null,
        storyOn: presetBool(preset, "storyOn", false),
        orbitOn: false,
        selectedBodyId: null,
        travel: presetBool(preset, "travel", false),
        travelPresetId: "c8",
        rulerUnit: "km",
      }
    case "orbits":
      return {
        scene: "orbits",
        filter: applyBodyTypePreset("planets"),
        pxPerKmSize: null,
        pxPerKmDistance: null,
        orbitModel: "kepler",
        playing: presetBool(preset, "playing", false),
        speed: 31_557_600,
        simTimeSec: 0,
        selectedBodyId: null,
      }
    case "tilt":
      return {
        scene: "tilt",
        kinds: { planet: true, dwarf: false, moon: false },
        sort: "sun",
        selectedId: null,
        overrides: {},
      }
    case "seasons": {
      const stationary = presetBool(preset, "stationaryQuarters", false)
      const orbit = presetBool(preset, "orbit", false)
      return {
        scene: "seasons",
        day: presetNumber(preset, "day", 79),
        playing: presetBool(preset, "playing", false),
        pair: presetBool(preset, "pair", false),
        spreadRays: presetBool(preset, "spreadRays", false),
        stationaryQuarters: orbit ? false : stationary,
        showSeasonLabels: orbit ? true : stationary,
        showTiltLabels: presetBool(preset, "showTiltLabels", false),
        caption: "",
        pairLeftCaption: "June",
        pairRightCaption: "January",
        bodyId: null,
        omitSun: presetBool(preset, "omitSun", false),
        hideNight: presetBool(preset, "hideNight", false),
        tiltDeg:
          typeof preset.tiltDeg === "number" && Number.isFinite(preset.tiltDeg)
            ? preset.tiltDeg
            : null,
        colorizeFocusBeams: presetBool(preset, "colorizeFocusBeams", false),
        labelRays: presetBool(preset, "labelRays", false),
        pairSharedSun: presetBool(preset, "pairSharedSun", false),
        pairRightDay: presetNumber(
          preset,
          "pairRightDay",
          presetBool(preset, "pairSharedSun", false)
            ? PERIHELION_DAY
            : DECEMBER_SOLSTICE_DAY
        ),
      }
    }
    case "sunlight-compare":
      return { scene: "sunlight-compare", compact: false }
    case "sunlight-angle":
      return {
        scene: "sunlight-angle",
        angleDeg: DIRECT_SUN_DEG,
        showChrome: false,
      }
    case "seasons-day-length": {
      const daylight = presetString(preset, "daylight", "june")
      return {
        scene: "seasons-day-length",
        preset:
          daylight === "december" || daylight === "flat" ? daylight : "june",
      }
    }
    case "equinox-globe":
      return {
        scene: "equinox-globe",
        tip: preset.tip === "away" ? "away" : "toward",
        sunOnRight: preset.sunOnRight !== false,
        showLabels: true,
        hideSunDisk: false,
      }
    case "equinox-pair":
      return {
        scene: "equinox-pair",
        showLabels: true,
      }
    case "moon-phases": {
      const viewRaw = presetString(preset, "view", "overview")
      const view = MOON_VIEWS.has(viewRaw as MoonPhasesCanvasView)
        ? (viewRaw as MoonPhasesCanvasView)
        : "overview"
      return {
        scene: "moon-phases",
        view,
        day: presetNumber(preset, "day", 0),
        playing: presetBool(preset, "playing", false),
        skyView: "both",
        showEarthView: true,
        showPhaseName: true,
        showLitPercent: true,
        showWaxingWaning: true,
        caption: "",
      }
    }
    case "day-night":
      return {
        scene: "day-night",
        pinAngleDeg: presetNumber(preset, "pinAngle", 0),
        spinning: presetBool(preset, "playing", false),
        showPin: presetBool(preset, "showPin", false),
        fromAbove: presetBool(preset, "fromAbove", false),
        pair: presetBool(preset, "pair", false),
      }
    case "tilt-earth-axis":
      return {
        scene: "tilt-earth-axis",
        tiltDeg: presetNumber(preset, "tiltDeg", 23.4),
        showUpright: presetBool(preset, "showUpright", true),
        spinning: presetBool(preset, "playing", false),
        sides: presetBool(preset, "sides", false),
      }
    case "day-length":
      return {
        scene: "day-length",
        planets: true,
        dwarfs: false,
        earthMoon: false,
        majorMoons: false,
        innerMoons: false,
        outerMoons: false,
        dwarfMoons: false,
        sort: "sun",
        playing: presetBool(preset, "playing", false),
        speed: 86_400,
        lineupToken: 0,
        simTimeSec: 0,
      }
    case "system":
      return {
        scene: "system",
        slug: presetString(preset, "slug", "earth"),
        filter: applySatellitePreset("major"),
        pxPerKmSize: null,
        pxPerKmDistance: null,
        orbitModel: "kepler",
        barycenterEnabled: false,
        rotationEnabled: true,
        revolutionEnabled: true,
        playing: presetBool(preset, "playing", false),
        speed: 86_400,
        simTimeSec: 0,
        compareSlugs: [],
        compareMode: "sideBySide",
      }
    case "art":
      return { scene: "art" }
    case "worksheet-sun":
      return {
        scene: "worksheet-sun",
        variant:
          presetString(preset, "variant", "size-edge") === "distance-dot"
            ? "distance-dot"
            : "size-edge",
        art:
          presetString(preset, "art", "outline") === "full"
            ? "full"
            : "outline",
      }
    case "solar-walk":
      return {
        scene: "solar-walk",
        art:
          presetString(preset, "art", "outline") === "full"
            ? "full"
            : "outline",
      }
  }
}

function bodyFilterFromSearch(
  search: DiagramEditorSearch,
  fallback: SizeBodyDisplayFilter
): SizeBodyDisplayFilter {
  const preset = parseString(search.preset)
  if (preset && BODY_PRESETS.has(preset as BodyTypePresetId)) {
    return applyBodyTypePreset(preset as BodyTypePresetId)
  }
  return decodeBodyFilter(search.k, search.moon, fallback)
}

function satelliteFilterFromSearch(
  search: DiagramEditorSearch,
  fallback: SatelliteDisplayFilter
): SatelliteDisplayFilter {
  const preset = parseString(search.preset)
  if (preset && SATELLITE_PRESETS.has(preset as SatellitePresetId)) {
    return applySatellitePreset(preset as SatellitePresetId)
  }
  return decodeSatelliteFilter(search.k, fallback)
}

function serializeBodyFilter(
  filter: SizeBodyDisplayFilter,
  fallback: SizeBodyDisplayFilter
): Pick<DiagramEditorSearch, "preset" | "k" | "moon"> {
  const classified = classifyBodyTypePreset(filter)
  const fallbackClass = classifyBodyTypePreset(fallback)
  if (classified === fallbackClass && classified !== "custom") return {}
  if (classified !== "custom") return { preset: classified }
  const out: Pick<DiagramEditorSearch, "preset" | "k" | "moon"> = {
    k: encodeBodyFilter(filter),
  }
  if (filter.moonParentPolicy !== "any") out.moon = filter.moonParentPolicy
  return out
}

function serializeSatelliteFilter(
  filter: SatelliteDisplayFilter
): Pick<DiagramEditorSearch, "preset" | "k"> {
  const classified = classifySatellitePreset(filter)
  if (classified === "major") return {}
  if (classified !== "custom") return { preset: classified }
  return { k: encodeSatelliteFilter(filter) }
}

function parseCompareSlugs(value: unknown): SystemSlug[] {
  const raw = parseString(value)
  if (!raw) return []
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part): part is SystemSlug => isSystemSlug(part))
}

function parseTiltKinds(
  value: unknown,
  fallback: Record<TiltBodyKind, boolean>
): Record<TiltBodyKind, boolean> {
  const raw = parseString(value)
  if (!raw) return fallback
  const shown = new Set(raw.split(",").map((part) => part.trim()))
  return {
    planet: shown.has("planet"),
    dwarf: shown.has("dwarf"),
    moon: shown.has("moon"),
  }
}

function serializeTiltKinds(kinds: Record<TiltBodyKind, boolean>): string {
  return TILT_KINDS.filter((kind) => kinds[kind]).join(",")
}

export function parseDiagramEditorSearch(
  search: Record<string, unknown>
): DiagramEditorSearch {
  const out: DiagramEditorSearch = {}
  const layout = parseString(search.layout)
  if (layout && LAYOUT_MODES.has(layout as SizeLayoutMode)) {
    out.layout = layout as SizeLayoutMode
  }
  const labels = parseString(search.labels)
  if (labels && LABEL_MODES.has(labels as SizeCanvasLabelMode)) {
    out.labels = labels as SizeCanvasLabelMode
  }
  const preset = parseString(search.preset)
  if (preset) out.preset = preset
  const k = parseString(search.k)
  if (k) out.k = k
  if (search.moon === "planetsOnly" || search.moon === "any") {
    out.moon = search.moon
  }
  const zoom = parsePositive(search.zoom)
  if (zoom != null) out.zoom = zoom
  const zoomSize = parsePositive(search.zoom_size)
  if (zoomSize != null) out.zoom_size = zoomSize
  const zoomDist = parsePositive(search.zoom_dist)
  if (zoomDist != null) out.zoom_dist = zoomDist
  const body = parseString(search.body)
  if (body) out.body = body
  const story = parseBool(search.story)
  if (story != null) out.story = story
  const orbit = parseBool(search.orbit)
  if (orbit != null) out.orbit = orbit
  const travel = parseBool(search.travel)
  if (travel != null) out.travel = travel
  const travelPreset = parseString(search.travel_preset)
  if (travelPreset) out.travel_preset = travelPreset
  const unit = parseString(search.unit)
  if (unit && DISTANCE_UNIT_SET.has(unit as DistanceUnitOrAll)) {
    out.unit = unit as DistanceUnitOrAll
  }
  const orbitModel = parseString(search.orbit_model)
  if (orbitModel && ORBIT_MODELS.has(orbitModel as OrbitPathModel)) {
    out.orbit_model = orbitModel as OrbitPathModel
  }
  const playing = parseBool(search.playing)
  if (playing != null) out.playing = playing
  const speed = parsePositive(search.speed)
  if (speed != null) out.speed = speed
  const time = parseNumber(search.time)
  if (time != null) out.time = time
  const sort = parseString(search.sort)
  if (sort) out.sort = sort
  const kinds = parseString(search.kinds)
  if (kinds) out.kinds = kinds
  const tilts = parseString(search.tilts)
  if (tilts) out.tilts = tilts
  const day = parseNumber(search.day)
  if (day != null) out.day = day
  const pair = parseBool(search.pair)
  if (pair != null) out.pair = pair
  const spread = parseBool(search.spread)
  if (spread != null) out.spread = spread
  const quarters = parseBool(search.quarters)
  if (quarters != null) out.quarters = quarters
  const seasonLabels = parseBool(search.season_labels)
  if (seasonLabels != null) out.season_labels = seasonLabels
  const tiltLabels = parseBool(search.tilt_labels)
  if (tiltLabels != null) out.tilt_labels = tiltLabels
  const caption = parseString(search.caption)
  if (caption) out.caption = caption
  const pairLeft = parseString(search.pair_left)
  if (pairLeft) out.pair_left = pairLeft
  const pairRight = parseString(search.pair_right)
  if (pairRight) out.pair_right = pairRight
  const omitSun = parseBool(search.omit_sun)
  if (omitSun != null) out.omit_sun = omitSun
  const hideNight = parseBool(search.hide_night)
  if (hideNight != null) out.hide_night = hideNight
  const tilt = parseNumber(search.tilt)
  if (tilt != null) out.tilt = tilt
  const colorBeams = parseBool(search.color_beams)
  if (colorBeams != null) out.color_beams = colorBeams
  const rayLabels = parseBool(search.ray_labels)
  if (rayLabels != null) out.ray_labels = rayLabels
  const pairSun = parseBool(search.pair_sun)
  if (pairSun != null) out.pair_sun = pairSun
  const pairRightDay = parseNumber(search.pair_right_day)
  if (pairRightDay != null) out.pair_right_day = pairRightDay
  const compact = parseBool(search.compact)
  if (compact != null) out.compact = compact
  const angle = parseNumber(search.angle)
  if (angle != null) out.angle = angle
  const chrome = parseBool(search.chrome)
  if (chrome != null) out.chrome = chrome
  if (
    search.daylight === "june" ||
    search.daylight === "december" ||
    search.daylight === "flat"
  ) {
    out.daylight = search.daylight
  }
  if (search.tip === "toward" || search.tip === "away") out.tip = search.tip
  if (search.sun === "left" || search.sun === "right") out.sun = search.sun
  const globeLabels = parseBool(search.globe_labels)
  if (globeLabels != null) out.globe_labels = globeLabels
  const hideSun = parseBool(search.hide_sun)
  if (hideSun != null) out.hide_sun = hideSun
  const view = parseString(search.view)
  if (view) out.view = view
  const sky = parseString(search.sky)
  if (sky && SKY_VIEWS.has(sky as MoonSkyView)) out.sky = sky as MoonSkyView
  const earthView = parseBool(search.earth_view)
  if (earthView != null) out.earth_view = earthView
  const phaseName = parseBool(search.phase_name)
  if (phaseName != null) out.phase_name = phaseName
  const lit = parseBool(search.lit)
  if (lit != null) out.lit = lit
  const waxing = parseBool(search.waxing)
  if (waxing != null) out.waxing = waxing
  const planets = parseBool(search.planets)
  if (planets != null) out.planets = planets
  const dwarfs = parseBool(search.dwarfs)
  if (dwarfs != null) out.dwarfs = dwarfs
  const moons = parseBool(search.moons)
  if (moons != null) out.moons = moons
  const earthMoon = parseBool(search.earthMoon)
  if (earthMoon != null) out.earthMoon = earthMoon
  const majorMoons = parseBool(search.majorMoons)
  if (majorMoons != null) out.majorMoons = majorMoons
  const innerMoons = parseBool(search.innerMoons)
  if (innerMoons != null) out.innerMoons = innerMoons
  const outerMoons = parseBool(search.outerMoons)
  if (outerMoons != null) out.outerMoons = outerMoons
  const dwarfMoons = parseBool(search.dwarfMoons)
  if (dwarfMoons != null) out.dwarfMoons = dwarfMoons
  const lineup = parseNumber(search.lineup)
  if (lineup != null) out.lineup = lineup
  const barycenter = parseBool(search.barycenter)
  if (barycenter != null) out.barycenter = barycenter
  const spin = parseBool(search.spin)
  if (spin != null) out.spin = spin
  const revolve = parseBool(search.revolve)
  if (revolve != null) out.revolve = revolve
  const compare = parseString(search.compare)
  if (compare) out.compare = compare
  if (
    search.compare_mode === "sideBySide" ||
    search.compare_mode === "concentric"
  ) {
    out.compare_mode = search.compare_mode
  }
  return out
}

export function sceneStateFromSearch(
  item: ExportCatalogItem,
  search: DiagramEditorSearch
): SceneState {
  const defaults = sceneStateFromItem(item)
  switch (defaults.scene) {
    case "size":
      return {
        ...defaults,
        layout: search.layout ?? defaults.layout,
        labels: search.labels ?? defaults.labels,
        filter: bodyFilterFromSearch(search, defaults.filter),
        pxPerKm: search.zoom ?? defaults.pxPerKm,
        selectedBodyId: search.body ?? defaults.selectedBodyId,
      }
    case "distance":
      return {
        ...defaults,
        filter: bodyFilterFromSearch(search, defaults.filter),
        pxPerKmSize: search.zoom_size ?? defaults.pxPerKmSize,
        pxPerKmDistance: search.zoom_dist ?? defaults.pxPerKmDistance,
        storyOn: search.story ?? defaults.storyOn,
        orbitOn: search.orbit ?? defaults.orbitOn,
        selectedBodyId: search.body ?? defaults.selectedBodyId,
        travel: search.travel ?? defaults.travel,
        travelPresetId: search.travel_preset
          ? findTravelSpeedPreset(search.travel_preset).id
          : defaults.travelPresetId,
        rulerUnit: search.unit ?? defaults.rulerUnit,
      }
    case "orbits":
      return {
        ...defaults,
        filter: bodyFilterFromSearch(search, defaults.filter),
        pxPerKmSize: search.zoom_size ?? defaults.pxPerKmSize,
        pxPerKmDistance: search.zoom_dist ?? defaults.pxPerKmDistance,
        orbitModel: search.orbit_model ?? defaults.orbitModel,
        playing: search.playing ?? defaults.playing,
        speed: search.speed ?? defaults.speed,
        simTimeSec: search.time ?? defaults.simTimeSec,
        selectedBodyId: search.body ?? defaults.selectedBodyId,
      }
    case "tilt":
      return {
        ...defaults,
        kinds: parseTiltKinds(search.kinds, defaults.kinds),
        sort: search.sort === "tilt" ? "tilt" : defaults.sort,
        selectedId: search.body ?? defaults.selectedId,
        overrides: search.tilts
          ? parseTiltOverrides(search.tilts)
          : defaults.overrides,
      }
    case "seasons":
      return {
        ...defaults,
        day: search.day ?? defaults.day,
        playing: search.playing ?? defaults.playing,
        pair: search.pair ?? defaults.pair,
        spreadRays: search.spread ?? defaults.spreadRays,
        stationaryQuarters: search.quarters ?? defaults.stationaryQuarters,
        showSeasonLabels: search.season_labels ?? defaults.showSeasonLabels,
        showTiltLabels: search.tilt_labels ?? defaults.showTiltLabels,
        caption: search.caption ?? defaults.caption,
        pairLeftCaption: search.pair_left ?? defaults.pairLeftCaption,
        pairRightCaption: search.pair_right ?? defaults.pairRightCaption,
        bodyId: search.body ?? defaults.bodyId,
        omitSun: search.omit_sun ?? defaults.omitSun,
        hideNight: search.hide_night ?? defaults.hideNight,
        tiltDeg: search.tilt ?? defaults.tiltDeg,
        colorizeFocusBeams: search.color_beams ?? defaults.colorizeFocusBeams,
        labelRays: search.ray_labels ?? defaults.labelRays,
        pairSharedSun: search.pair_sun ?? defaults.pairSharedSun,
        pairRightDay: search.pair_right_day ?? defaults.pairRightDay,
      }
    case "sunlight-compare":
      return {
        ...defaults,
        compact: search.compact ?? defaults.compact,
      }
    case "sunlight-angle":
      return {
        ...defaults,
        angleDeg: search.angle ?? defaults.angleDeg,
        showChrome: search.chrome ?? defaults.showChrome,
      }
    case "seasons-day-length":
      return {
        ...defaults,
        preset: search.daylight ?? defaults.preset,
      }
    case "equinox-globe":
      return {
        ...defaults,
        tip: search.tip ?? defaults.tip,
        sunOnRight:
          search.sun == null ? defaults.sunOnRight : search.sun === "right",
        showLabels: search.globe_labels ?? defaults.showLabels,
        hideSunDisk: search.hide_sun ?? defaults.hideSunDisk,
      }
    case "equinox-pair":
      return {
        ...defaults,
        showLabels: search.globe_labels ?? defaults.showLabels,
      }
    case "moon-phases": {
      const viewRaw = search.view ?? defaults.view
      const view = MOON_VIEWS.has(viewRaw as MoonPhasesCanvasView)
        ? (viewRaw as MoonPhasesCanvasView)
        : defaults.view
      return {
        ...defaults,
        view,
        day: search.day ?? defaults.day,
        playing: search.playing ?? defaults.playing,
        skyView: search.sky ?? defaults.skyView,
        showEarthView: search.earth_view ?? defaults.showEarthView,
        showPhaseName: search.phase_name ?? defaults.showPhaseName,
        showLitPercent: search.lit ?? defaults.showLitPercent,
        showWaxingWaning: search.waxing ?? defaults.showWaxingWaning,
        caption: search.caption ?? defaults.caption,
      }
    }
    case "day-night":
      return {
        ...defaults,
        pinAngleDeg: search.angle ?? defaults.pinAngleDeg,
        spinning: search.playing ?? defaults.spinning,
      }
    case "tilt-earth-axis":
      return {
        ...defaults,
        tiltDeg: search.tilt ?? defaults.tiltDeg,
      }
    case "day-length":
      return {
        ...defaults,
        planets: search.planets ?? defaults.planets,
        dwarfs: search.dwarfs ?? defaults.dwarfs,
        earthMoon:
          search.moons === true
            ? true
            : (search.earthMoon ?? defaults.earthMoon),
        majorMoons:
          search.moons === true
            ? true
            : (search.majorMoons ?? defaults.majorMoons),
        innerMoons:
          search.moons === true
            ? true
            : (search.innerMoons ?? defaults.innerMoons),
        outerMoons:
          search.moons === true
            ? true
            : (search.outerMoons ?? defaults.outerMoons),
        dwarfMoons:
          search.moons === true
            ? true
            : (search.dwarfMoons ?? defaults.dwarfMoons),
        sort: search.sort === "rotation" ? "rotation" : defaults.sort,
        playing: search.playing ?? defaults.playing,
        speed: search.speed ?? defaults.speed,
        lineupToken: search.lineup ?? defaults.lineupToken,
        simTimeSec: search.time ?? defaults.simTimeSec,
      }
    case "system":
      return {
        ...defaults,
        filter: satelliteFilterFromSearch(search, defaults.filter),
        pxPerKmSize: search.zoom_size ?? defaults.pxPerKmSize,
        pxPerKmDistance: search.zoom_dist ?? defaults.pxPerKmDistance,
        orbitModel: search.orbit_model ?? defaults.orbitModel,
        barycenterEnabled: search.barycenter ?? defaults.barycenterEnabled,
        rotationEnabled: search.spin ?? defaults.rotationEnabled,
        revolutionEnabled: search.revolve ?? defaults.revolutionEnabled,
        playing: search.playing ?? defaults.playing,
        speed: search.speed ?? defaults.speed,
        simTimeSec: search.time ?? defaults.simTimeSec,
        compareSlugs: parseCompareSlugs(search.compare),
        compareMode: search.compare_mode ?? defaults.compareMode,
      }
    case "art":
      return defaults
    case "worksheet-sun":
      return defaults
    case "solar-walk":
      return defaults
  }
}

function omitEqual<T>(value: T, fallback: T): T | undefined {
  return value === fallback ? undefined : value
}

export function serializeDiagramEditorSearch(
  item: ExportCatalogItem,
  state: SceneState
): DiagramEditorSearch {
  const defaults = sceneStateFromItem(item)
  const out: DiagramEditorSearch = {}
  if (state.scene !== defaults.scene) return out

  switch (state.scene) {
    case "size": {
      if (defaults.scene !== "size") return out
      const layout = omitEqual(state.layout, defaults.layout)
      if (layout) out.layout = layout
      const labels = omitEqual(state.labels, defaults.labels)
      if (labels) out.labels = labels
      Object.assign(out, serializeBodyFilter(state.filter, defaults.filter))
      if (
        Math.abs(state.pxPerKm - defaults.pxPerKm) / defaults.pxPerKm >
        1e-9
      ) {
        out.zoom = Number(state.pxPerKm.toPrecision(9))
      }
      if (state.selectedBodyId) out.body = state.selectedBodyId
      return out
    }
    case "distance": {
      if (defaults.scene !== "distance") return out
      Object.assign(out, serializeBodyFilter(state.filter, defaults.filter))
      if (state.pxPerKmSize != null) {
        out.zoom_size = Number(state.pxPerKmSize.toPrecision(9))
      }
      if (state.pxPerKmDistance != null) {
        out.zoom_dist = Number(state.pxPerKmDistance.toPrecision(9))
      }
      const story = omitEqual(state.storyOn, defaults.storyOn)
      if (story != null) out.story = story
      const orbit = omitEqual(state.orbitOn, defaults.orbitOn)
      if (orbit != null) out.orbit = orbit
      if (state.selectedBodyId) out.body = state.selectedBodyId
      const travel = omitEqual(state.travel, defaults.travel)
      if (travel != null) out.travel = travel
      const travelPreset = omitEqual(
        state.travelPresetId,
        defaults.travelPresetId
      )
      if (travelPreset) out.travel_preset = travelPreset
      const unit = omitEqual(state.rulerUnit, defaults.rulerUnit)
      if (unit) out.unit = unit
      return out
    }
    case "orbits": {
      if (defaults.scene !== "orbits") return out
      Object.assign(out, serializeBodyFilter(state.filter, defaults.filter))
      if (state.pxPerKmSize != null) {
        out.zoom_size = Number(state.pxPerKmSize.toPrecision(9))
      }
      if (state.pxPerKmDistance != null) {
        out.zoom_dist = Number(state.pxPerKmDistance.toPrecision(9))
      }
      const orbitModel = omitEqual(state.orbitModel, defaults.orbitModel)
      if (orbitModel) out.orbit_model = orbitModel
      const playing = omitEqual(state.playing, defaults.playing)
      if (playing != null) out.playing = playing
      const speed = omitEqual(state.speed, defaults.speed)
      if (speed != null) out.speed = speed
      const time = omitEqual(state.simTimeSec, defaults.simTimeSec)
      if (time != null) out.time = time
      if (state.selectedBodyId) out.body = state.selectedBodyId
      return out
    }
    case "tilt": {
      if (defaults.scene !== "tilt") return out
      const kinds = serializeTiltKinds(state.kinds)
      if (kinds !== serializeTiltKinds(defaults.kinds)) out.kinds = kinds
      if (state.sort !== defaults.sort) out.sort = state.sort
      if (state.selectedId) out.body = state.selectedId
      const tilts = serializeTiltOverrides(state.overrides)
      if (tilts) out.tilts = tilts
      return out
    }
    case "seasons": {
      if (defaults.scene !== "seasons") return out
      const day = omitEqual(state.day, defaults.day)
      if (day != null) out.day = day
      const playing = omitEqual(state.playing, defaults.playing)
      if (playing != null) out.playing = playing
      const pair = omitEqual(state.pair, defaults.pair)
      if (pair != null) out.pair = pair
      const spread = omitEqual(state.spreadRays, defaults.spreadRays)
      if (spread != null) out.spread = spread
      const quarters = omitEqual(
        state.stationaryQuarters,
        defaults.stationaryQuarters
      )
      if (quarters != null) out.quarters = quarters
      const seasonLabels = omitEqual(
        state.showSeasonLabels,
        defaults.showSeasonLabels
      )
      if (seasonLabels != null) out.season_labels = seasonLabels
      const tiltLabels = omitEqual(
        state.showTiltLabels,
        defaults.showTiltLabels
      )
      if (tiltLabels != null) out.tilt_labels = tiltLabels
      if (state.caption) out.caption = state.caption
      if (state.pairLeftCaption !== defaults.pairLeftCaption) {
        out.pair_left = state.pairLeftCaption
      }
      if (state.pairRightCaption !== defaults.pairRightCaption) {
        out.pair_right = state.pairRightCaption
      }
      if (state.bodyId) out.body = state.bodyId
      const omitSun = omitEqual(state.omitSun, defaults.omitSun)
      if (omitSun != null) out.omit_sun = omitSun
      const hideNight = omitEqual(state.hideNight, defaults.hideNight)
      if (hideNight != null) out.hide_night = hideNight
      if (state.tiltDeg !== defaults.tiltDeg && state.tiltDeg != null) {
        out.tilt = state.tiltDeg
      }
      const colorBeams = omitEqual(
        state.colorizeFocusBeams,
        defaults.colorizeFocusBeams
      )
      if (colorBeams != null) out.color_beams = colorBeams
      const rayLabels = omitEqual(state.labelRays, defaults.labelRays)
      if (rayLabels != null) out.ray_labels = rayLabels
      const pairSun = omitEqual(state.pairSharedSun, defaults.pairSharedSun)
      if (pairSun != null) out.pair_sun = pairSun
      const pairRightDay = omitEqual(state.pairRightDay, defaults.pairRightDay)
      if (pairRightDay != null) out.pair_right_day = pairRightDay
      return out
    }
    case "sunlight-compare": {
      if (defaults.scene !== "sunlight-compare") return out
      const compact = omitEqual(state.compact, defaults.compact)
      if (compact != null) out.compact = compact
      return out
    }
    case "sunlight-angle": {
      if (defaults.scene !== "sunlight-angle") return out
      const angle = omitEqual(state.angleDeg, defaults.angleDeg)
      if (angle != null) out.angle = angle
      const chrome = omitEqual(state.showChrome, defaults.showChrome)
      if (chrome != null) out.chrome = chrome
      return out
    }
    case "seasons-day-length": {
      if (defaults.scene !== "seasons-day-length") return out
      const daylight = omitEqual(state.preset, defaults.preset)
      if (daylight) out.daylight = daylight
      return out
    }
    case "equinox-globe": {
      if (defaults.scene !== "equinox-globe") return out
      const tip = omitEqual(state.tip, defaults.tip)
      if (tip) out.tip = tip
      if (state.sunOnRight !== defaults.sunOnRight) {
        out.sun = state.sunOnRight ? "right" : "left"
      }
      const labels = omitEqual(state.showLabels, defaults.showLabels)
      if (labels != null) out.globe_labels = labels
      const hideSun = omitEqual(state.hideSunDisk, defaults.hideSunDisk)
      if (hideSun != null) out.hide_sun = hideSun
      return out
    }
    case "equinox-pair": {
      if (defaults.scene !== "equinox-pair") return out
      const labels = omitEqual(state.showLabels, defaults.showLabels)
      if (labels != null) out.globe_labels = labels
      return out
    }
    case "moon-phases": {
      if (defaults.scene !== "moon-phases") return out
      const view = omitEqual(state.view, defaults.view)
      if (view) out.view = view
      const day = omitEqual(state.day, defaults.day)
      if (day != null) out.day = day
      const playing = omitEqual(state.playing, defaults.playing)
      if (playing != null) out.playing = playing
      const sky = omitEqual(state.skyView, defaults.skyView)
      if (sky) out.sky = sky
      const earthView = omitEqual(state.showEarthView, defaults.showEarthView)
      if (earthView != null) out.earth_view = earthView
      const phaseName = omitEqual(state.showPhaseName, defaults.showPhaseName)
      if (phaseName != null) out.phase_name = phaseName
      const lit = omitEqual(state.showLitPercent, defaults.showLitPercent)
      if (lit != null) out.lit = lit
      const waxing = omitEqual(
        state.showWaxingWaning,
        defaults.showWaxingWaning
      )
      if (waxing != null) out.waxing = waxing
      if (state.caption) out.caption = state.caption
      return out
    }
    case "day-night": {
      if (defaults.scene !== "day-night") return out
      const pin = omitEqual(state.pinAngleDeg, defaults.pinAngleDeg)
      if (pin != null) out.angle = pin
      const spinning = omitEqual(state.spinning, defaults.spinning)
      if (spinning != null) out.playing = spinning
      return out
    }
    case "tilt-earth-axis": {
      if (defaults.scene !== "tilt-earth-axis") return out
      const tilt = omitEqual(state.tiltDeg, defaults.tiltDeg)
      if (tilt != null) out.tilt = tilt
      return out
    }
    case "day-length": {
      if (defaults.scene !== "day-length") return out
      const planets = omitEqual(state.planets, defaults.planets)
      if (planets != null) out.planets = planets
      const dwarfs = omitEqual(state.dwarfs, defaults.dwarfs)
      if (dwarfs != null) out.dwarfs = dwarfs
      const allMoons =
        state.earthMoon &&
        state.majorMoons &&
        state.innerMoons &&
        state.outerMoons &&
        state.dwarfMoons
      if (allMoons) out.moons = true
      else {
        const earthMoon = omitEqual(state.earthMoon, defaults.earthMoon)
        if (earthMoon != null) out.earthMoon = earthMoon
        const majorMoons = omitEqual(state.majorMoons, defaults.majorMoons)
        if (majorMoons != null) out.majorMoons = majorMoons
        const innerMoons = omitEqual(state.innerMoons, defaults.innerMoons)
        if (innerMoons != null) out.innerMoons = innerMoons
        const outerMoons = omitEqual(state.outerMoons, defaults.outerMoons)
        if (outerMoons != null) out.outerMoons = outerMoons
        const dwarfMoons = omitEqual(state.dwarfMoons, defaults.dwarfMoons)
        if (dwarfMoons != null) out.dwarfMoons = dwarfMoons
      }
      if (state.sort !== defaults.sort) out.sort = state.sort
      const playing = omitEqual(state.playing, defaults.playing)
      if (playing != null) out.playing = playing
      const speed = omitEqual(state.speed, defaults.speed)
      if (speed != null) out.speed = speed
      const lineup = omitEqual(state.lineupToken, defaults.lineupToken)
      if (lineup != null) out.lineup = lineup
      const time = omitEqual(state.simTimeSec, defaults.simTimeSec)
      if (time != null) out.time = time
      return out
    }
    case "system": {
      if (defaults.scene !== "system") return out
      Object.assign(out, serializeSatelliteFilter(state.filter))
      if (state.pxPerKmSize != null) {
        out.zoom_size = Number(state.pxPerKmSize.toPrecision(9))
      }
      if (state.pxPerKmDistance != null) {
        out.zoom_dist = Number(state.pxPerKmDistance.toPrecision(9))
      }
      const orbitModel = omitEqual(state.orbitModel, defaults.orbitModel)
      if (orbitModel) out.orbit_model = orbitModel
      const barycenter = omitEqual(
        state.barycenterEnabled,
        defaults.barycenterEnabled
      )
      if (barycenter != null) out.barycenter = barycenter
      const spin = omitEqual(state.rotationEnabled, defaults.rotationEnabled)
      if (spin != null) out.spin = spin
      const revolve = omitEqual(
        state.revolutionEnabled,
        defaults.revolutionEnabled
      )
      if (revolve != null) out.revolve = revolve
      const playing = omitEqual(state.playing, defaults.playing)
      if (playing != null) out.playing = playing
      const speed = omitEqual(state.speed, defaults.speed)
      if (speed != null) out.speed = speed
      const time = omitEqual(state.simTimeSec, defaults.simTimeSec)
      if (time != null) out.time = time
      if (state.compareSlugs.length > 0)
        out.compare = state.compareSlugs.join(",")
      const compareMode = omitEqual(state.compareMode, defaults.compareMode)
      if (compareMode) out.compare_mode = compareMode
      return out
    }
    case "art":
      return out
    case "worksheet-sun":
      return out
    case "solar-walk":
      return out
  }
}

export function sceneIdOf(state: SceneState): SceneId {
  return state.scene
}
