import { describe, expect, it } from "vite-plus/test"

import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import {
  applySatellitePreset,
  classifySatellitePreset,
  cycleSatellitePreset,
  satelliteCanvasItems,
  statsBySatelliteKind,
} from "./satellite-filter"
import { EMPTY_PLANETARY_SYSTEMS_CATALOG } from "./system-catalog"
import type { PlanetarySystemsCatalog } from "./system-catalog"
import { buildPlanetarySystemModel } from "./system-model"

function model() {
  const json: SolarSystemJson = {
    metadata: {},
    categories: {
      planets: [
        {
          id: "399",
          name: "Earth",
          category: "planet",
          physical: {
            diameter_km: 12_756,
            mean_radius_km: 6_378,
            mass_kg: 5.97e24,
          },
        },
      ],
      moons: [
        {
          id: "301",
          name: "Moon",
          category: "moon",
          parent_id: "399",
          elements: { a_au: 0.0025, period_days: 27.3 },
          physical: { diameter_km: 3474, mass_kg: 7e22 },
        },
        {
          id: "tiny",
          name: "Tiny",
          category: "moon",
          parent_id: "399",
          elements: { a_au: 0.001 },
          physical: { diameter_km: 10 },
        },
      ],
    },
  }
  const catalog: PlanetarySystemsCatalog = {
    systems: {
      "399": {
        artificialSatellites: [
          {
            id: "iss",
            name: "ISS",
            spanKm: 0.1,
            semiMajorAxisKm: 6800,
            periodHours: 1.5,
            description: "Station",
            referenceUrl: "https://example.com",
          },
        ],
        orbitalBands: [
          {
            id: "leo",
            name: "LEO",
            innerAltitudeKm: 160,
            outerAltitudeKm: 2000,
          },
        ],
      },
    },
  }
  return buildPlanetarySystemModel(json, catalog, "earth")!
}

describe("satellite display filter", () => {
  it("cycles Major, Natural, then All", () => {
    const major = applySatellitePreset("major")
    expect(classifySatellitePreset(major)).toBe("major")
    const natural = cycleSatellitePreset(major)
    expect(classifySatellitePreset(natural)).toBe("natural")
    const all = cycleSatellitePreset(natural)
    expect(classifySatellitePreset(all)).toBe("all")
    expect(classifySatellitePreset(cycleSatellitePreset(all))).toBe("major")
  })

  it("hides spacecraft on Major and shows every kind on All", () => {
    const built = model()
    const pxSize = 1
    const pxDist = 1
    const majorStats = statsBySatelliteKind(
      built,
      applySatellitePreset("major"),
      pxSize,
      pxDist
    )
    expect(majorStats.host.renderable).toBe(1)
    expect(majorStats.majorMoon.renderable).toBe(2)
    expect(majorStats.innerMoon.total).toBe(0)
    expect(majorStats.outerMoon.total).toBe(0)
    expect(majorStats.artificial.renderable).toBe(0)
    expect(majorStats.artificial.total).toBe(1)
    expect(majorStats.orbitalBand.renderable).toBe(0)

    const allItems = satelliteCanvasItems(
      built,
      applySatellitePreset("all"),
      pxSize,
      pxDist
    )
    const iss = allItems.find((item) => item.localId === "craft:iss")!
    expect(iss.onCanvas).toBe(true)
    expect(iss.reasonLabel).toBe("Marker only")
    const moon = allItems.find((item) => item.localId === "moon:301")!
    expect(moon.reasonLabel).toBe("On canvas")
    const band = allItems.find((item) => item.localId === "band:leo")!
    expect(band.onCanvas).toBe(true)
  })

  it("marks a hidden kind and ignores an empty catalog", () => {
    const json: SolarSystemJson = {
      metadata: {},
      categories: {
        planets: [
          {
            id: "499",
            name: "Mars",
            category: "planet",
            physical: { diameter_km: 6792, mean_radius_km: 3390 },
          },
        ],
        moons: [],
      },
    }
    const mars = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "mars"
    )!
    const items = satelliteCanvasItems(
      mars,
      applySatellitePreset("major"),
      0.001,
      0.001
    )
    expect(items.find((item) => item.kind === "artificial")).toBeUndefined()
    expect(items.find((item) => item.localId === "host")?.onCanvas).toBe(true)
  })
})
