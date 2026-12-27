import {
  KM_PER_MILE,
  LIGHT_SPEED_KM_PER_S,
} from "@/lib/solar-system/distance/distance-units"

/** Visualizer speed multiplier options (sidebar / control). */
export const LIGHT_SPEED_MULTIPLIERS = [1, 2, 4, 8, 16, 32, 64, 128] as const

export type LightSpeedMultiplier = (typeof LIGHT_SPEED_MULTIPLIERS)[number]

export function isLightSpeedMultiplier(n: number): n is LightSpeedMultiplier {
  return (LIGHT_SPEED_MULTIPLIERS as readonly number[]).includes(n)
}

/** Photon disc diameter in CSS px (exaggerated for visibility). */
export const LIGHT_SPEED_PHOTON_DIAMETER_PX = 10

/** Kilometers per second at `multiplier` × c. */
export function lightSpeedKmPerSecond(multiplier: number): number {
  return LIGHT_SPEED_KM_PER_S * multiplier
}

/** Number of streak particles in the light-speed overlay. */
export const LIGHT_SPEED_PARTICLE_COUNT = 48

/** Base horizontal streak length in CSS px (before per-particle jitter). */
export function lightSpeedParticleStreakLengthPx(multiplier: number): number {
  return travelStreakLengthPx(lightSpeedKmPerSecond(multiplier))
}

/** Horizontal drift speed for streak particles in CSS px/s. */
export function lightSpeedParticleSpeedPxPerSec(multiplier: number): number {
  return travelParticleSpeedPxPerSec(lightSpeedKmPerSecond(multiplier))
}

/** Square canvas used by the fleet SVG ships. */
export const FLEET_CRAFT_CANVAS_PX = 512

/** Source crop inside a square fleet SVG. */
export type TravelCraftCrop = {
  x: number
  y: number
  width: number
  height: number
  canvasPx: number
}

/** Bitmap drawn at the travel cursor. Sizes are declared so layout does not wait on the file. */
export type TravelCraftSprite = {
  /** Public path. The glowing disc is used when this file is missing. */
  src: string
  widthPx: number
  heightPx: number
  /**
   * Pixels of the bitmap that sit to the right of the nose.
   * 0 means the right edge of the image is the nose.
   */
  frontInsetPx: number
  /** Present when the file is a square fleet SVG that must be cropped to the ship. */
  crop?: TravelCraftCrop
}

export type TravelSpeedPreset = {
  id: string
  label: string
  /** Short label for the speed menu. */
  shortLabel: string
  kmPerSecond: number
  /** True when this preset is faster than light. 1× c is false. */
  fasterThanLight: boolean
  craft: TravelCraftSprite
}

function travelCraft(
  id: string,
  widthPx: number,
  heightPx: number
): TravelCraftSprite {
  return {
    src: `/assets/travel/${id}.png`,
    widthPx,
    heightPx,
    frontInsetPx: 0,
  }
}

/** Extra source pixels around the drawn ship so antialiased edges stay inside the crop. */
const FLEET_CROP_PAD_PX = 6

type FleetShipId =
  | "diver"
  | "rocket"
  | "ringship"
  | "glider"
  | "sailer"
  | "scout"
  | "freighter"

/** Visible pixel bounds of each fleet SVG, measured on the 512 canvas. */
const FLEET_SHIP_BOUNDS: Record<
  FleetShipId,
  { minX: number; minY: number; maxX: number; maxY: number }
> = {
  diver: { minX: 28, minY: 73, maxX: 461, maxY: 379 },
  rocket: { minX: 8, minY: 112, maxX: 469, maxY: 399 },
  ringship: { minX: 18, minY: 117, maxX: 477, maxY: 394 },
  glider: { minX: 58, minY: 119, maxX: 481, maxY: 386 },
  sailer: { minX: 58, minY: 92, maxX: 419, maxY: 411 },
  scout: { minX: 12, minY: 103, maxX: 455, maxY: 382 },
  freighter: { minX: 8, minY: 194, maxX: 481, maxY: 317 },
}

/** FTL multiple → fleet ship. 1× stays the photon disc. */
const FTL_FLEET_SHIPS: Record<Exclude<LightSpeedMultiplier, 1>, FleetShipId> = {
  2: "diver",
  4: "rocket",
  8: "ringship",
  16: "glider",
  32: "sailer",
  64: "scout",
  128: "freighter",
}

function fleetCraft(ship: FleetShipId, widthPx: number): TravelCraftSprite {
  const bounds = FLEET_SHIP_BOUNDS[ship]
  const x = Math.max(0, bounds.minX - FLEET_CROP_PAD_PX)
  const y = Math.max(0, bounds.minY - FLEET_CROP_PAD_PX)
  const right = Math.min(
    FLEET_CRAFT_CANVAS_PX,
    bounds.maxX + 1 + FLEET_CROP_PAD_PX
  )
  const bottom = Math.min(
    FLEET_CRAFT_CANVAS_PX,
    bounds.maxY + 1 + FLEET_CROP_PAD_PX
  )
  const cropWidth = right - x
  const cropHeight = bottom - y
  const scale = widthPx / cropWidth
  return {
    src: `/assets/spacecraft/fleet/${ship}.svg`,
    widthPx,
    heightPx: Math.max(1, Math.round(cropHeight * scale)),
    frontInsetPx: Math.max(0, Math.round((right - (bounds.maxX + 1)) * scale)),
    crop: {
      x,
      y,
      width: cropWidth,
      height: cropHeight,
      canvasPx: FLEET_CRAFT_CANVAS_PX,
    },
  }
}

/** Layout width for each light multiple. 1× stays the 10px disc until its image exists. */
const LIGHT_CRAFT_PX: Record<
  LightSpeedMultiplier,
  { widthPx: number; heightPx: number }
> = {
  1: { widthPx: 10, heightPx: LIGHT_SPEED_PHOTON_DIAMETER_PX },
  2: { widthPx: 40, heightPx: 16 },
  4: { widthPx: 52, heightPx: 20 },
  8: { widthPx: 64, heightPx: 24 },
  16: { widthPx: 80, heightPx: 28 },
  32: { widthPx: 96, heightPx: 32 },
  64: { widthPx: 112, heightPx: 36 },
  128: { widthPx: 136, heightPx: 44 },
}

const LIGHT_PRESETS: TravelSpeedPreset[] = LIGHT_SPEED_MULTIPLIERS.map(
  (multiplier) => {
    const id = multiplier === 1 ? "c1" : `c${multiplier}`
    const size = LIGHT_CRAFT_PX[multiplier]
    return {
      id,
      label: multiplier === 1 ? "Speed of light" : `${multiplier}× light`,
      shortLabel: `${multiplier}× c`,
      kmPerSecond: LIGHT_SPEED_KM_PER_S * multiplier,
      fasterThanLight: multiplier > 1,
      craft:
        multiplier === 1
          ? travelCraft(id, size.widthPx, size.heightPx)
          : fleetCraft(FTL_FLEET_SHIPS[multiplier], size.widthPx),
    }
  }
)

/** Real craft first, then light and multiples. Default is 1× c (`c1`). */
export const TRAVEL_SPEED_PRESETS: readonly TravelSpeedPreset[] = [
  {
    id: "jet",
    label: "Commercial jet",
    shortLabel: "Jet",
    kmPerSecond: 0.25,
    fasterThanLight: false,
    craft: travelCraft("jet", 72, 28),
  },
  {
    id: "voyager",
    label: "Voyager 1",
    shortLabel: "Voyager 1",
    kmPerSecond: 17,
    fasterThanLight: false,
    craft: travelCraft("voyager", 96, 32),
  },
  {
    id: "parker",
    label: "Parker Solar Probe",
    shortLabel: "Parker",
    kmPerSecond: 192,
    fasterThanLight: false,
    craft: travelCraft("parker", 112, 36),
  },
  ...LIGHT_PRESETS,
]

export const DEFAULT_TRAVEL_PRESET_ID = "c1"

export function findTravelSpeedPreset(
  id: string | null | undefined
): TravelSpeedPreset {
  return (
    TRAVEL_SPEED_PRESETS.find((preset) => preset.id === id) ??
    TRAVEL_SPEED_PRESETS.find(
      (preset) => preset.id === DEFAULT_TRAVEL_PRESET_ID
    )!
  )
}

export function travelSpeedRatioToC(kmPerSecond: number): number {
  if (!(LIGHT_SPEED_KM_PER_S > 0) || !(kmPerSecond > 0)) return 0
  return kmPerSecond / LIGHT_SPEED_KM_PER_S
}

/** Light multiple for this preset, or null for jet, Voyager, Parker, and anything slower than 1× c. */
export function lightSpeedMultiplierFromPreset(
  preset: TravelSpeedPreset
): LightSpeedMultiplier | null {
  const ratio = travelSpeedRatioToC(preset.kmPerSecond)
  const rounded = Math.round(ratio)
  if (Math.abs(ratio - rounded) > 1e-6) return null
  return isLightSpeedMultiplier(rounded) ? rounded : null
}

/**
 * 0..1 streak strength. Real-world craft stay faint. Light and above ramp up.
 */
export function travelParticleIntensity(kmPerSecond: number): number {
  const ratio = travelSpeedRatioToC(kmPerSecond)
  if (ratio >= 1) {
    return Math.min(1, 0.55 + (0.45 * Math.log2(ratio)) / 7)
  }
  return Math.max(0.08, 0.08 + 0.35 * Math.sqrt(ratio))
}

/** Streak length in CSS px for any travel speed. */
export function travelStreakLengthPx(kmPerSecond: number): number {
  const ratio = travelSpeedRatioToC(kmPerSecond)
  if (ratio < 1) return Math.min(48, 4 + 20 * Math.sqrt(ratio))
  return Math.min(220, 6 + 18 * Math.log2(Math.max(1, ratio)))
}

/** Streak drift in CSS px/s for any travel speed. */
export function travelParticleSpeedPxPerSec(kmPerSecond: number): number {
  const ratio = travelSpeedRatioToC(kmPerSecond)
  if (ratio < 1) return 16 + 80 * Math.sqrt(ratio)
  return 120 + 90 * Math.log2(Math.max(1, ratio))
}

export type TravelSpeedUnit = "km" | "mi"

/** Human-readable travel speed in km/s or mi/s. */
export function formatTravelSpeed(
  kmPerSecond: number,
  unit: TravelSpeedUnit
): string {
  const value = unit === "km" ? kmPerSecond : kmPerSecond / KM_PER_MILE
  const maximumFractionDigits = value >= 100 ? 0 : value >= 10 ? 1 : 2
  const formatted = new Intl.NumberFormat(undefined, {
    maximumFractionDigits,
  }).format(value)
  return `${formatted} ${unit}/s`
}
