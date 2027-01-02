export const EXPORT_TOPICS = [
  "size",
  "distance",
  "orbits",
  "tilt",
  "seasons",
  "moon-phases",
  "day-length",
  "eclipses",
  "systems",
  "art",
] as const

export type ExportTopic = (typeof EXPORT_TOPICS)[number]

export const EXPORT_TOPIC_LABEL: Record<ExportTopic, string> = {
  size: "Size",
  distance: "Distance",
  orbits: "Orbits",
  tilt: "Tilt",
  seasons: "Seasons",
  "moon-phases": "Moon phases",
  "day-length": "Day length",
  eclipses: "Eclipses",
  systems: "Systems",
  art: "Art",
}

export type ExportLicense = "by-nc-4.0" | "by-sa-4.0"

export type StillFormat = "png" | "jpg" | "webp"
export type AnimationFormat = "mp4" | "gif" | "webm"
export type ExportWidth = 1280 | 1920 | 2560 | 3840
export type AnimationSpeed = 0.5 | 1 | 2
export type AnimationFps = 12 | 24 | 30 | 60
export type ExportTheme = "light" | "dark"

export const EXPORT_STAGE_WIDTH = 1280
export const EXPORT_STAGE_HEIGHT = 720
export const EXPORT_WIDTHS: readonly ExportWidth[] = [1280, 1920, 2560, 3840]
export const DEFAULT_STILL_WIDTH: ExportWidth = 2560
export const DEFAULT_ANIMATION_WIDTH: ExportWidth = 1280
export const DEFAULT_ANIMATION_FPS: AnimationFps = 24
export const DEFAULT_ANIMATION_SPEED: AnimationSpeed = 1
export const STILL_LOSSY_QUALITY = 0.95

export type StillExportSettings = {
  format: StillFormat
  background: boolean
  width: ExportWidth
  theme: ExportTheme
}

export type AnimationExportSettings = {
  format: AnimationFormat
  background: boolean
  width: ExportWidth
  speed: AnimationSpeed
  fps: AnimationFps
  theme: ExportTheme
}

export type SceneId =
  | "size"
  | "distance"
  | "orbits"
  | "tilt"
  | "seasons"
  | "sunlight-compare"
  | "sunlight-angle"
  | "seasons-day-length"
  | "equinox-globe"
  | "equinox-pair"
  | "moon-phases"
  | "day-length"
  | "day-night"
  | "tilt-earth-axis"
  | "system"
  | "art"
  | "worksheet-sun"
  | "solar-walk"

export type ExportCatalogItem = {
  id: string
  title: string
  topic: ExportTopic
  kind: "still" | "animation"
  scene: SceneId
  customizable: boolean
  license: ExportLicense
  keywords: string[]
  /** Scene-specific preset, such as moon day or system slug. */
  preset?: Record<string, string | number | boolean>
  artSrc?: string
  /** Compose dedicated ring layers around `artSrc`. */
  artRings?: boolean
  animation?: {
    durationSec: number
    fps: number
  }
}

export type ExportData = {
  json: import("@/routes/_app/concepts/size/-data").SolarSystemJson
  sizeModel: import("@/routes/_app/concepts/size/-data").SizePageModel
  tiltBodies: import("@/lib/solar-system/tilt/tilt-model").TiltBody[]
  dayLengthBodies: import("@/lib/solar-system/day-length/day-length-model").DayLengthBody[]
  systemsCatalog: import("@/lib/solar-system/systems/system-catalog").PlanetarySystemsCatalog
}
