import { LIGHT_SPEED_KM_PER_S } from "@/lib/solar-system/distance/distance-units"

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

export type TravelSpeedPreset = {
  id: string
  label: string
  /** Short label for the speed menu. */
  shortLabel: string
  kmPerSecond: number
  /** True when this preset is faster than light. 1× c is false. */
  fasterThanLight: boolean
}

const LIGHT_PRESETS: TravelSpeedPreset[] = LIGHT_SPEED_MULTIPLIERS.map(
  (multiplier) => ({
    id: multiplier === 1 ? "c1" : `c${multiplier}`,
    label: multiplier === 1 ? "Speed of light" : `${multiplier}× light`,
    shortLabel: `${multiplier}× c`,
    kmPerSecond: LIGHT_SPEED_KM_PER_S * multiplier,
    fasterThanLight: multiplier > 1,
  })
)

/** Real craft first, then light and multiples. Default is 1× c (`c1`). */
export const TRAVEL_SPEED_PRESETS: readonly TravelSpeedPreset[] = [
  {
    id: "jet",
    label: "Commercial jet",
    shortLabel: "Jet",
    kmPerSecond: 0.25,
    fasterThanLight: false,
  },
  {
    id: "voyager",
    label: "Voyager 1",
    shortLabel: "Voyager 1",
    kmPerSecond: 17,
    fasterThanLight: false,
  },
  {
    id: "parker",
    label: "Parker Solar Probe",
    shortLabel: "Parker",
    kmPerSecond: 192,
    fasterThanLight: false,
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
