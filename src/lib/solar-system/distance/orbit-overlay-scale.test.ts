import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import { parentKmByCatalogId } from "@/lib/solar-system/distance/distance-measure"
import { computeOrbitRangeFitView } from "@/lib/solar-system/distance/orbit-overlay-scale"
import {
  buildSizePageModel,
  collectDistanceBodies,
  KM_PER_AU,
  type SolarSystemJson,
} from "@/routes/_app/solar-system/distance/-data"

const json = JSON.parse(solarText) as SolarSystemJson
const model = buildSizePageModel(json)
const bodies = collectDistanceBodies(model, json)
const parents = parentKmByCatalogId(bodies)
const FIT_WIDTH_PX = 1000

function viewFor(name: string) {
  const body = bodies.find((item) => item.row.name === name)
  expect(body, name).toBeTruthy()
  expect(body!.perihelionKm, name).not.toBeNull()
  expect(body!.aphelionKm, name).not.toBeNull()
  const parentWorld =
    body!.kind === "moon" && body!.parentPlanetId
      ? (parents.get(body!.parentPlanetId) ?? null)
      : 0
  expect(parentWorld, name).not.toBeNull()
  return computeOrbitRangeFitView({
    parentWorldKm: parentWorld!,
    periKm: body!.perihelionKm!,
    apoKm: body!.aphelionKm!,
    fitWidthPx: FIT_WIDTH_PX,
    minPxPerKm: 1e-15,
    maxPxPerKm: 1,
  })!
}

describe("computeOrbitRangeFitView", () => {
  it("fits Earth's closest and farthest points across about half the width", () => {
    const view = viewFor("Earth")
    expect(view.spanPx).toBeCloseTo(FIT_WIDTH_PX * 0.55, 4)
    expect(view.centerKm / KM_PER_AU).toBeGreaterThan(0.9)
    expect(view.centerKm / KM_PER_AU).toBeLessThan(1.1)
    expect(view.nearlyCircular).toBe(false)
  })

  it("fits Mercury, which swings farther from a circle than Earth", () => {
    const earth = viewFor("Earth")
    const mercury = viewFor("Mercury")
    expect(mercury.spanPx).toBeCloseTo(FIT_WIDTH_PX * 0.55, 4)
    expect(mercury.pxPerKm).toBeLessThan(earth.pxPerKm)
    expect(mercury.nearlyCircular).toBe(false)
  })

  it("centers a moon on its planet, not on the Sun", () => {
    const moon = viewFor("Moon")
    const earth = bodies.find((item) => item.row.name === "Earth")!
    expect(moon.spanPx).toBeCloseTo(FIT_WIDTH_PX * 0.55, 4)
    expect(moon.centerKm).toBeGreaterThan(earth.distanceFromSunKm)
    expect(moon.centerKm - earth.distanceFromSunKm).toBeLessThan(500_000)
    expect(moon.nearlyCircular).toBe(false)
  })

  it("fits a wide orbit such as Sedna without clamping", () => {
    const view = viewFor("Sedna")
    expect(view.spanPx).toBeCloseTo(FIT_WIDTH_PX * 0.55, 4)
    expect(view.centerKm / KM_PER_AU).toBeGreaterThan(100)
    expect(view.nearlyCircular).toBe(false)
  })

  it("flags an orbit that stays one point even at the largest zoom", () => {
    const view = computeOrbitRangeFitView({
      parentWorldKm: 0,
      periKm: 1_000_000,
      apoKm: 1_000_001,
      fitWidthPx: FIT_WIDTH_PX,
      minPxPerKm: 1e-8,
      maxPxPerKm: 1e-4,
    })
    expect(view).not.toBeNull()
    expect(view!.pxPerKm).toBe(1e-4)
    expect(view!.spanPx).toBeLessThan(24)
    expect(view!.nearlyCircular).toBe(true)
    expect(view!.centerKm).toBeCloseTo(1_000_000.5, 4)
  })

  it("returns null when the distances are missing", () => {
    expect(
      computeOrbitRangeFitView({
        parentWorldKm: 0,
        periKm: Number.NaN,
        apoKm: 2,
        fitWidthPx: 800,
        minPxPerKm: 1e-8,
        maxPxPerKm: 1,
      })
    ).toBeNull()
  })
})
