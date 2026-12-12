import type { CanvasScaleExtraStopInput } from "@/lib/solar-system/scale/scale-presets"

import type { PlanetarySystemModel } from "./system-model"

/**
 * Scale that puts `radiusKm` at `fraction` of the viewport width.
 * Used for the opening Earth–Moon view and the Fit ticks.
 */
export function pxPerKmToFitRadius(
  radiusKm: number,
  viewportPx: number,
  fraction = 0.36
): number {
  if (!(radiusKm > 0) || !(viewportPx > 0) || !(fraction > 0)) return 0
  return (viewportPx * fraction) / radiusKm
}

/** Opening scale: the widest major-moon orbit, or a few host radii when there is no moon. */
export function initialSystemPxPerKm(
  model: PlanetarySystemModel,
  viewportPx: number
): number {
  let radiusKm = model.host.radiusKm * 6
  for (const satellite of model.satellites) {
    if (satellite.category !== "majorMoon") continue
    if (satellite.semiMajorAxisKm > radiusKm)
      radiusKm = satellite.semiMajorAxisKm
  }
  return pxPerKmToFitRadius(radiusKm, viewportPx)
}

export function systemScaleFitStops(
  model: PlanetarySystemModel,
  viewportPx: number
): CanvasScaleExtraStopInput[] {
  const stops: CanvasScaleExtraStopInput[] = []
  const add = (key: string, label: string, radiusKm: number) => {
    const pxPerKm = pxPerKmToFitRadius(radiusKm, viewportPx)
    if (pxPerKm > 0) stops.push({ key, label, pxPerKm })
  }

  add("fit_host", "Fit host", model.host.radiusKm)

  const leo = model.bands.find((band) => band.id === "leo")
  if (leo) add("fit_leo", "Fit LEO", leo.outerRadiusKm)

  const geo = model.bands.find((band) => band.id === "geo")
  if (geo) add("fit_geo", "Fit GEO", geo.outerRadiusKm)

  const moon = model.satellites
    .filter((satellite) => satellite.category === "majorMoon")
    .sort((a, b) => b.semiMajorAxisKm - a.semiMajorAxisKm)[0]
  if (moon) add("fit_moon", `Fit ${moon.name}`, moon.semiMajorAxisKm)

  const farCraft = model.satellites
    .filter((satellite) => satellite.category === "artificial")
    .sort((a, b) => b.semiMajorAxisKm - a.semiMajorAxisKm)[0]
  if (farCraft && farCraft.semiMajorAxisKm > (moon?.semiMajorAxisKm ?? 0)) {
    add("fit_far", `Fit ${farCraft.name}`, farCraft.semiMajorAxisKm)
  }

  return stops
}
