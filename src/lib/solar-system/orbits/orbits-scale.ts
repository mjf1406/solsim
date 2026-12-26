import {
  DISTANCE_FIT_ORBIT_PX_OPTIONS,
  pxPerKmForFitDistance,
} from "@/hooks/use-distance-scale"
import {
  ASTEROID_BELT_REGION,
  KUIPER_BELT_REGION,
  OORT_CLOUD_REGION,
} from "@/lib/solar-system/distance-regions"
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import type { CanvasScaleExtraStopInput } from "@/lib/solar-system/scale/scale-presets"

/** Mars aphelion in the Horizons snapshot, AU. */
export const MARS_APHELION_AU = 1.666006613113982

/** Neptune aphelion in the Horizons snapshot, AU. */
export const NEPTUNE_APHELION_AU = 30.41843403013705

export type OrbitsScalePresetKey =
  | "fit_inner"
  | "fit_asteroid_belt"
  | "fit_outer"
  | "fit_kuiper_belt"
  | "fit_oort_cloud"

export type OrbitsScalePreset = {
  key: OrbitsScalePresetKey
  label: string
  /** Outer radius that must fit on both sides of the Sun, AU. */
  outerAu: number
}

export const ORBITS_SCALE_PRESETS: readonly OrbitsScalePreset[] = [
  {
    key: "fit_inner",
    label: "Fit inner solar system",
    outerAu: MARS_APHELION_AU,
  },
  {
    key: "fit_asteroid_belt",
    label: "Fit asteroid belt",
    outerAu: ASTEROID_BELT_REGION.outerAu,
  },
  {
    key: "fit_outer",
    label: "Fit outer solar system",
    outerAu: NEPTUNE_APHELION_AU,
  },
  {
    key: "fit_kuiper_belt",
    label: "Fit Kuiper belt",
    outerAu: KUIPER_BELT_REGION.outerAu,
  },
  {
    key: "fit_oort_cloud",
    label: "Fit Oort cloud",
    outerAu: OORT_CLOUD_REGION.innerAu,
  },
]

export const DEFAULT_ORBITS_SCALE_PRESET_KEY: OrbitsScalePresetKey = "fit_outer"

/**
 * Polar fit: the Sun sits in the center, so the full diameter `2 * radius`
 * must fit in the viewport.
 */
export function pxPerKmForFitPolarRadius(
  radiusKm: number,
  viewportPx: number
): number {
  return pxPerKmForFitDistance(
    radiusKm * 2,
    viewportPx,
    DISTANCE_FIT_ORBIT_PX_OPTIONS
  )
}

export function orbitsScaleExtraStops(
  viewportPx: number
): CanvasScaleExtraStopInput[] {
  return ORBITS_SCALE_PRESETS.map((preset) => ({
    key: preset.key,
    label: preset.label,
    pxPerKm: pxPerKmForFitPolarRadius(preset.outerAu * KM_PER_AU, viewportPx),
  }))
}

export function defaultOrbitsDistancePxPerKm(viewportPx: number): number {
  const preset =
    ORBITS_SCALE_PRESETS.find(
      (item) => item.key === DEFAULT_ORBITS_SCALE_PRESET_KEY
    ) ?? ORBITS_SCALE_PRESETS[2]!
  return pxPerKmForFitPolarRadius(preset.outerAu * KM_PER_AU, viewportPx)
}
