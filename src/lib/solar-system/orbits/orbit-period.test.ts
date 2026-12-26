import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import {
  buildSizePageModel,
  collectDistanceBodies,
  type SolarSystemJson,
} from "@/routes/_app/solar-system/distance/-data"

import { withOrbitsAsteroidExtras } from "./orbits-page-model"
import {
  angularVelocityRadPerSimSec,
  bodyOrbitalPeriodSeconds,
} from "./orbit-period"

const json = JSON.parse(solarText) as SolarSystemJson

describe("orbit period", () => {
  it("uses the snapshot year length for Venus", () => {
    const model = withOrbitsAsteroidExtras(buildSizePageModel(json), json)
    const venus = collectDistanceBodies(model, json).find(
      (body) => body.row.name === "Venus"
    )
    expect(venus).toBeTruthy()
    const periodSec = bodyOrbitalPeriodSeconds(venus!)
    expect(periodSec).toBeCloseTo(224.7005 * 86_400, 0)
    expect(angularVelocityRadPerSimSec(venus!)).toBeCloseTo(
      (2 * Math.PI) / (224.7005 * 86_400),
      10
    )
  })
})
