import { describe, expect, it } from "vite-plus/test"

import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import {
  applySatellitePreset,
  classifySatellitePreset,
  cycleSatellitePreset,
  limitFilterForSparseTopic,
  satelliteCanvasItems,
  statsBySatelliteKind,
  visibleOrbitRadiiKm,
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

  it("keeps major moons and hides inner and outer groups for a sparse topic", () => {
    const natural = applySatellitePreset("natural")
    const limited = limitFilterForSparseTopic(natural)
    expect(limited.kindVisibility.host).toBe("visible")
    expect(limited.kindVisibility.majorMoon).toBe("visible")
    expect(limited.kindVisibility.innerMoon).toBe("hidden")
    expect(limited.kindVisibility.outerMoon).toBe("hidden")
    expect(limited.kindVisibility.artificial).toBe("hidden")
    expect(limited.kindVisibility.orbitalBand).toBe("hidden")
    expect(limitFilterForSparseTopic(limited)).toBe(limited)

    const all = limitFilterForSparseTopic(applySatellitePreset("all"))
    expect(all.kindVisibility.artificial).toBe("visible")
    expect(all.kindVisibility.orbitalBand).toBe("visible")
    expect(all.kindVisibility.innerMoon).toBe("hidden")
    expect(all.kindVisibility.outerMoon).toBe("hidden")
  })

  it("draws only the named outer moon when that group is hidden", () => {
    const json: SolarSystemJson = {
      metadata: {},
      categories: {
        planets: [
          {
            id: "599",
            name: "Jupiter",
            category: "planet",
            physical: {
              diameter_km: 142_984,
              mean_radius_km: 69_911,
              mass_kg: 1.9e27,
            },
          },
        ],
        moons: [
          ...["a", "b", "c", "d", "e"].map((id) => ({
            id,
            name: id,
            category: "moon" as const,
            parent_id: "599",
            elements: { a_au: 0.001, period_days: 2 },
            physical: { diameter_km: 100 },
          })),
          {
            id: "inner",
            name: "Inner",
            category: "moon",
            parent_id: "599",
            elements: { a_au: 0.0004, period_days: 0.5 },
            physical: { diameter_km: 1 },
          },
          {
            id: "outer",
            name: "Outer",
            category: "moon",
            parent_id: "599",
            elements: { a_au: 0.08, period_days: 700 },
            physical: { diameter_km: 1 },
          },
        ],
      },
    }
    const jupiter = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "jupiter"
    )!
    const filter = limitFilterForSparseTopic(applySatellitePreset("natural"))
    const items = satelliteCanvasItems(jupiter, filter, 1, 1, ["moon:outer"])
    const outer = items.find((item) => item.localId === "moon:outer")!
    const inner = items.find((item) => item.localId === "moon:inner")!
    expect(outer.onCanvas).toBe(true)
    expect(outer.reasonLabel).toBe("Shown for this topic")
    expect(inner.onCanvas).toBe(false)
    expect(inner.reasonLabel).toBe("Kind hidden")
    const stats = statsBySatelliteKind(jupiter, filter, 1, 1, ["moon:outer"])
    expect(stats.majorMoon.renderable).toBe(5)
    expect(stats.outerMoon.renderable).toBe(1)
    expect(stats.outerMoon.total).toBe(1)
    expect(stats.innerMoon.renderable).toBe(0)
    const radii = visibleOrbitRadiiKm(jupiter, filter, ["moon:outer"])
    const outerRadius = jupiter.satellites.find(
      (satellite) => satellite.id === "outer"
    )!.semiMajorAxisKm
    const innerRadius = jupiter.satellites.find(
      (satellite) => satellite.id === "inner"
    )!.semiMajorAxisKm
    expect(radii).toContain(outerRadius)
    expect(radii).not.toContain(innerRadius)
  })
})
