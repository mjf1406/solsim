import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import {
  buildSizePageModel,
  collectDistanceBodies,
  type SolarSystemJson,
} from "@/routes/_app/solar-system/distance/-data"

import { withOrbitsAsteroidExtras } from "./orbits-page-model"
import {
  buildOrbitPathForBody,
  epochMeanAnomalyRad,
  keplerOrbitPath,
} from "./orbit-path-sample"

const json = JSON.parse(solarText) as SolarSystemJson

describe("keplerOrbitPath", () => {
  it("keeps the host at the focus and passes 90 degrees before a quarter of the period", () => {
    const path = keplerOrbitPath({
      semiMajorAxisKm: 100,
      eccentricity: 0.5,
      phaseRad: 0,
    })
    const peri = path.positionAtFractionKm(0)
    const apo = path.positionAtFractionKm(0.5)
    expect(Math.hypot(peri.xKm, peri.yKm)).toBeCloseTo(50, 4)
    expect(Math.hypot(apo.xKm, apo.yKm)).toBeCloseTo(150, 4)

    const start = path.positionAtFractionKm(0.02)
    expect(start.yKm).toBeLessThan(0)

    const quarter = path.positionAtFractionKm(0.25)
    const swept = Math.atan2(quarter.yKm, quarter.xKm)
    expect(swept).toBeLessThan(-Math.PI / 2)
  })

  it("rotates periapsis by the argument of periapsis plus the node", () => {
    const path = keplerOrbitPath({
      semiMajorAxisKm: 100,
      eccentricity: 0.5,
      argOfPerihelionRad: Math.PI / 2,
      longitudeOfAscendingNodeRad: 0,
      phaseRad: 0,
    })
    const peri = path.positionAtFractionKm(0)
    expect(peri.xKm).toBeCloseTo(0, 4)
    expect(peri.yKm).toBeCloseTo(-50, 4)
  })
})

describe("buildOrbitPathForBody", () => {
  it("places Venus near perihelion from the snapshot mean anomaly", () => {
    const model = withOrbitsAsteroidExtras(buildSizePageModel(json), json)
    const venus = collectDistanceBodies(model, json).find(
      (body) => body.row.name === "Venus"
    )
    expect(venus).toBeTruthy()
    const path = buildOrbitPathForBody(venus!, "kepler")
    expect(path).toBeTruthy()
    const mean = epochMeanAnomalyRad(venus!)
    expect(mean).toBeTruthy()
    const fraction = mean! / (Math.PI * 2)
    const pos = path!.positionAtFractionKm(fraction)
    const dist = Math.hypot(pos.xKm, pos.yKm)
    expect(dist / venus!.perihelionKm!).toBeGreaterThan(0.98)
    expect(dist / venus!.aphelionKm!).toBeLessThan(1.02)
  })
})
