export const EXPORT_TOPICS = [
  "size",
  "distance",
  "orbits",
  "tilt",
  "seasons",
  "moon-phases",
  "day-length",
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
  systems: "Systems",
  art: "Art",
}

export type ExportLicense = "by-nc-4.0" | "by-sa-4.0"

export type StillFormat = "png" | "jpg" | "webp"
export type AnimationFormat = "mp4" | "gif" | "webm"
export type ExportScale = 1 | 2 | 4
export type AnimationScale = 1 | 2
export type AnimationSpeed = 0.5 | 1 | 2
export type AnimationFps = 12 | 24 | 30

export const DEFAULT_STILL_SCALE: ExportScale = 2
export const DEFAULT_ANIMATION_SCALE: AnimationScale = 1
export const DEFAULT_ANIMATION_FPS: AnimationFps = 24
export const DEFAULT_ANIMATION_SPEED: AnimationSpeed = 1
export const STILL_LOSSY_QUALITY = 0.95

export type StillExportSettings = {
  format: StillFormat
  background: boolean
  scale: ExportScale
}

export type AnimationExportSettings = {
  format: AnimationFormat
  background: boolean
  scale: AnimationScale
  speed: AnimationSpeed
  fps: AnimationFps
}

export type SceneId =
  | "size"
  | "distance"
  | "orbits"
  | "tilt"
  | "seasons"
  | "sunlight-compare"
  | "sunlight-angle"
  | "equinox-globe"
  | "equinox-pair"
  | "moon-phases"
  | "day-length"
  | "system"
  | "art"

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
  animation?: {
    durationSec: number
    fps: number
  }
}

export type ExportData = {
  json: import("@/routes/_app/solar-system/size/-data").SolarSystemJson
  sizeModel: import("@/routes/_app/solar-system/size/-data").SizePageModel
  tiltBodies: import("@/lib/solar-system/tilt/tilt-model").TiltBody[]
  dayLengthBodies: import("@/lib/solar-system/day-length/day-length-model").DayLengthBody[]
  systemsCatalog: import("@/lib/solar-system/systems/system-catalog").PlanetarySystemsCatalog
}
