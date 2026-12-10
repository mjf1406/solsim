import { describe, expect, it } from "vite-plus/test"

import type { DistanceBody } from "@/routes/_app/solar-system/distance/-data"

import {
  bodyWorldKm,
  computeBodyDistanceMeasure,
  parentKmByCatalogId,
} from "./distance-measure"

function body(
  partial: Pick<DistanceBody, "kind" | "distanceFromSunKm" | "moonOrbitKm"> & {
    canvasId: string
    id: string
    name: string
    diameterKm: number
    parentPlanetId?: string | null
  }
): DistanceBody {
  return {
    canvasId: partial.canvasId,
    kind: partial.kind,
    parentPlanetId: partial.parentPlanetId ?? null,
    distanceFromSunKm: partial.distanceFromSunKm,
    moonOrbitKm: partial.moonOrbitKm,
    semiMajorAxisKm: null,
    perihelionKm: null,
    aphelionKm: null,
    raw: null,
    row: {
      id: partial.id,
      name: partial.name,
      diameterKm: partial.diameterKm,
    },
  } as DistanceBody
}

describe("body distance measure", () => {
  const sun = body({
    canvasId: "star:10",
    id: "10",
    name: "Sun",
    kind: "star",
    diameterKm: 1_391_400,
    distanceFromSunKm: 0,
    moonOrbitKm: null,
  })
  const earth = body({
    canvasId: "planet:399",
    id: "399",
    name: "Earth",
    kind: "planet",
    diameterKm: 12_756,
    distanceFromSunKm: 149_597_870.7,
    moonOrbitKm: null,
  })
  const moon = body({
    canvasId: "moon:301",
    id: "301",
    name: "Moon",
    kind: "moon",
    diameterKm: 3474.8,
    distanceFromSunKm: earth.distanceFromSunKm,
    moonOrbitKm: 384_400,
    parentPlanetId: "399",
  })

  it("places a moon beyond its parent", () => {
    const parents = parentKmByCatalogId([sun, earth, moon])
    expect(bodyWorldKm(moon, parents)).toBeCloseTo(
      earth.distanceFromSunKm + 384_400,
      3
    )
  })

  it("reports the gap, light time, and how many Earths or Suns fit", () => {
    const measure = computeBodyDistanceMeasure(earth, moon, [sun, earth, moon])
    expect(measure).not.toBeNull()
    expect(measure!.gapKm).toBeCloseTo(384_400, 3)
    expect(measure!.earthsAcross).toBeCloseTo(384_400 / 12_756, 4)
    expect(measure!.sunsAcross).toBeCloseTo(384_400 / 1_391_400, 4)
    expect(measure!.lightTimeLabel.length).toBeGreaterThan(0)
    expect(measure!.leftKm).toBeLessThan(measure!.rightKm)
  })
})
