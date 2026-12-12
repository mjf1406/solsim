import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"
import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import { EMPTY_PLANETARY_SYSTEMS_CATALOG } from "./system-catalog"
import type { PlanetarySystemsCatalog } from "./system-catalog"
import { buildPlanetarySystemModel } from "./system-model"
import type { SystemSlug } from "./system-registry"
import { analyzeSystem } from "./system-science"

const json = JSON.parse(solarText) as SolarSystemJson

function scienceFor(
  slug: SystemSlug,
  catalog: PlanetarySystemsCatalog = EMPTY_PLANETARY_SYSTEMS_CATALOG
) {
  const model = buildPlanetarySystemModel(json, catalog, slug)
  expect(model).not.toBeNull()
  return { model: model!, science: analyzeSystem(model!) }
}

describe("analyzeSystem", () => {
  it("treats Pluto's barycentric moons as round, usable orbits", () => {
    const { science } = scienceFor("pluto")
    expect(science.moons.every((moon) => !moon.hostFrameDistorted)).toBe(true)
    expect(science.usableMoons).toHaveLength(5)
    for (const moon of science.moons) {
      expect(moon.eccentricity, moon.name).toBeLessThan(0.05)
      expect(moon.moonClass, moon.name).toBe("regular")
    }
    const charon = science.moons.find((moon) => moon.name === "Charon")
    expect(charon?.circularSpeedKmS).toBeGreaterThan(0.15)
    expect(charon?.circularSpeedKmS).toBeLessThan(0.3)
    expect(science.resonances).toEqual([])
    expect(science.canClassifyDirection).toBe(false)
    expect(science.hostMutuallyLocked).toBe(true)
  })

  it("still flags host-centered moons when barycenter elements are absent", () => {
    const json: SolarSystemJson = {
      metadata: {},
      categories: {
        dwarf_planets: [
          {
            id: "999",
            name: "Pluto",
            category: "dwarf_planet",
            physical: {
              diameter_km: 2376.6,
              mean_radius_km: 1188.3,
              mass_kg: 1.303e22,
              barycenter_offset_km: null,
            },
          },
        ],
        moons: [
          {
            id: "901",
            name: "Charon",
            category: "moon",
            parent_id: "999",
            center: "500@999",
            elements: { a_au: 0.000131, e: 0.0002, period_days: 6.387 },
            physical: { diameter_km: 1212, mass_kg: 1.519e21 },
          },
          {
            id: "905",
            name: "Styx",
            category: "moon",
            parent_id: "999",
            center: "500@999",
            elements: { a_au: 0.00068, e: 0.56, period_days: 80 },
            physical: { diameter_km: 10, mass_kg: 7e14 },
          },
        ],
      },
    }
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "pluto"
    )
    expect(model).not.toBeNull()
    const science = analyzeSystem(model!)
    const styx = science.moons.find((moon) => moon.name === "Styx")
    const charon = science.moons.find((moon) => moon.name === "Charon")
    expect(styx?.hostFrameDistorted).toBe(true)
    expect(styx?.periapsisKm).toBeNull()
    expect(charon?.hostFrameDistorted).toBe(false)
    expect(science.usableMoons.map((moon) => moon.name)).toEqual(["Charon"])
  })

  it("does not call Uranus moons retrograde just because their ecliptic tilt is past 90", () => {
    const { science } = scienceFor("uranus")
    expect(science.planesMatchEquator).toBe(true)
    expect(science.canClassifyDirection).toBe(false)
    expect(science.moons.every((moon) => moon.direction === "unknown")).toBe(
      true
    )
    expect(science.resonances).toEqual([])
    const titania = science.moons.find((moon) => moon.name === "Titania")
    expect(titania?.moonClass).toBe("regular")
  })

  it("separates Jupiter's round prograde moons from backward irregular moons", () => {
    const { science } = scienceFor("jupiter")
    expect(science.canClassifyDirection).toBe(true)
    const carme = science.moons.find((moon) => moon.name === "Carme")
    const io = science.moons.find((moon) => moon.name === "Io")
    expect(io?.direction).toBe("prograde")
    expect(io?.moonClass).toBe("regular")
    expect(carme?.direction).toBe("retrograde")
    expect(carme?.moonClass).toBe("irregular")
    expect(science.resonances.map((chain) => chain.label)).toEqual(["1:2:4"])
    expect(science.resonances[0]?.memberIds).toEqual(["501", "502", "503"])
  })

  it("finds Saturn's period ratios without pairing Titan and Iapetus", () => {
    const { science } = scienceFor("saturn")
    const labels = science.resonances.map((chain) =>
      chain.memberIds.slice().sort().join("+")
    )
    expect(labels.sort()).toEqual(
      [
        ["601", "603"].sort().join("+"),
        ["602", "604"].sort().join("+"),
        ["606", "607"].sort().join("+"),
      ].sort()
    )
    expect(
      science.resonances.some(
        (chain) =>
          chain.memberIds.includes("606") && chain.memberIds.includes("608")
      )
    ).toBe(false)
    const phoebe = science.moons.find((moon) => moon.name === "Phoebe")
    expect(phoebe?.direction).toBe("retrograde")
  })

  it("treats Triton as retrograde and Nereid as a stretched orbit", () => {
    const { science } = scienceFor("neptune")
    const triton = science.moons.find((moon) => moon.name === "Triton")
    const proteus = science.moons.find((moon) => moon.name === "Proteus")
    const nereid = science.moons.find((moon) => moon.name === "Nereid")
    expect(science.canClassifyDirection).toBe(true)
    expect(triton?.direction).toBe("retrograde")
    expect(triton?.moonClass).toBe("irregular")
    expect(proteus?.direction).toBe("prograde")
    expect(proteus?.moonClass).toBe("regular")
    expect(nereid?.periSpeedKmS).toBeGreaterThan((nereid?.apoSpeedKmS ?? 0) * 2)
    expect(science.resonances).toEqual([])
  })

  it("keeps Earth's Moon usable and does not invent a retrograde moon", () => {
    const { science } = scienceFor("earth")
    expect(science.usableMoons.map((moon) => moon.name)).toEqual(["Moon"])
    expect(science.canClassifyDirection).toBe(false)
    const moon = science.moons[0]
    expect(moon?.tidalLocked).toBe(true)
    expect(moon?.speedBasis).toBe("vis-viva")
    expect(moon?.eccentricity).toBeGreaterThan(0.04)
  })

  it("does not call Phobos and Deimos a resonance", () => {
    const { science } = scienceFor("mars")
    expect(science.resonances).toEqual([])
    expect(science.moons.every((moon) => moon.tidalLocked)).toBe(true)
    expect(science.canClassifyDirection).toBe(true)
    expect(science.moons.every((moon) => moon.direction === "prograde")).toBe(
      true
    )
  })

  it("loads a curated ring onto the host model", () => {
    const catalog: PlanetarySystemsCatalog = {
      systems: {
        "699": {
          planetaryRings: [
            {
              id: "a-ring",
              name: "A ring",
              innerRadiusKm: 122_000,
              outerRadiusKm: 137_000,
              shepherdMoonIds: ["616", "617"],
              description: "Outer ring.",
            },
          ],
        },
      },
    }
    const { model, science } = scienceFor("saturn", catalog)
    expect(model.rings).toHaveLength(1)
    expect(model.rings[0]?.shepherdMoonIds).toEqual(["616", "617"])
    expect(science.rings[0]?.name).toBe("A ring")
  })
})
