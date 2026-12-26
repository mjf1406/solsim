import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import { JUPITER_TROJAN_IDS } from "@/lib/solar-system/orbits/jupiter-trojans"
import {
  buildSizePageModel,
  collectDistanceBodies,
  type SolarSystemJson,
} from "@/routes/_app/solar-system/distance/-data"

import { withOrbitsAsteroidExtras } from "./orbits-page-model"

const json = JSON.parse(solarText) as SolarSystemJson

function wrapDeg(delta: number): number {
  let value = delta % 360
  if (value > 180) value -= 360
  if (value < -180) value += 360
  return value
}

function longitudeDeg(body: {
  raw: {
    elements?: {
      node_deg?: number | null
      peri_deg?: number | null
      true_anomaly_deg?: number | null
    } | null
  } | null
}): number {
  const node = body.raw?.elements?.node_deg ?? 0
  const peri = body.raw?.elements?.peri_deg ?? 0
  const anomaly = body.raw?.elements?.true_anomaly_deg ?? 0
  return node + peri + anomaly
}

describe("orbits page model", () => {
  it("keeps the size-page asteroid slice at five bodies", () => {
    const model = buildSizePageModel(json)
    expect(model.asteroids).toHaveLength(5)
    expect(model.asteroids.map((row) => row.name)).not.toContain("Hektor")
  })

  it("adds the named Jupiter Trojans for the Orbits page", () => {
    const model = withOrbitsAsteroidExtras(buildSizePageModel(json), json)
    const ids = new Set(model.asteroids.map((row) => row.id))
    for (const id of JUPITER_TROJAN_IDS) {
      expect(ids.has(id)).toBe(true)
    }
    const bodies = collectDistanceBodies(model, json)
    expect(bodies.some((body) => body.row.name === "Achilles")).toBe(true)
    expect(bodies.some((body) => body.row.name === "Patroclus")).toBe(true)
    expect(bodies.some((body) => body.row.name === "Sedna")).toBe(true)
  })

  it("places L4 Trojans ahead of Jupiter and L5 Trojans behind", () => {
    const model = withOrbitsAsteroidExtras(buildSizePageModel(json), json)
    const bodies = collectDistanceBodies(model, json)
    const jupiter = bodies.find((body) => body.row.name === "Jupiter")
    expect(jupiter).toBeTruthy()
    const jupiterLon = longitudeDeg(jupiter!)

    for (const name of ["Achilles", "Hektor", "Agamemnon", "Odysseus"]) {
      const trojan = bodies.find((body) => body.row.name === name)
      expect(trojan).toBeTruthy()
      const delta = wrapDeg(longitudeDeg(trojan!) - jupiterLon)
      expect(delta).toBeGreaterThan(30)
      expect(delta).toBeLessThan(90)
    }

    for (const name of ["Patroclus", "Priamus", "Aneas", "Anchises"]) {
      const trojan = bodies.find((body) => body.row.name === name)
      expect(trojan).toBeTruthy()
      const delta = wrapDeg(longitudeDeg(trojan!) - jupiterLon)
      expect(delta).toBeLessThan(-30)
      expect(delta).toBeGreaterThan(-90)
    }
  })
})
