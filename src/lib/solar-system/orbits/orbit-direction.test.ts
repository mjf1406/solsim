import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import {
  buildSizePageModel,
  collectDistanceBodies,
  type SolarSystemJson,
} from "@/routes/_app/solar-system/distance/-data"

import { withOrbitsAsteroidExtras } from "./orbits-page-model"
import {
  orbitIsRetrograde,
  retrogradeMoonCatalogIds,
  sunOrbiterIsRetrograde,
} from "./orbit-direction"

const json = JSON.parse(solarText) as SolarSystemJson

describe("orbit direction", () => {
  it("treats Halley as a retrograde Sun-orbiter and Earth as prograde", () => {
    const model = withOrbitsAsteroidExtras(buildSizePageModel(json), json)
    const bodies = collectDistanceBodies(model, json)
    const earth = bodies.find((body) => body.row.name === "Earth")
    const halley = bodies.find((body) => body.row.name === "Halley")
    expect(earth).toBeTruthy()
    expect(halley).toBeTruthy()
    expect(sunOrbiterIsRetrograde(earth!)).toBe(false)
    expect(sunOrbiterIsRetrograde(halley!)).toBe(true)
  })

  it("marks Triton retrograde and leaves Uranus moons prograde", () => {
    const retrograde = retrogradeMoonCatalogIds(json)
    const model = withOrbitsAsteroidExtras(buildSizePageModel(json), json)
    const bodies = collectDistanceBodies(model, json)
    const triton = bodies.find((body) => body.row.name === "Triton")
    const titania = bodies.find((body) => body.row.name === "Titania")
    const moon = bodies.find((body) => body.row.name === "Moon")
    expect(triton).toBeTruthy()
    expect(titania).toBeTruthy()
    expect(moon).toBeTruthy()
    expect(orbitIsRetrograde(triton!, retrograde)).toBe(true)
    expect(orbitIsRetrograde(titania!, retrograde)).toBe(false)
    expect(orbitIsRetrograde(moon!, retrograde)).toBe(false)
  })
})
