import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"
import catalogText from "../../../../public/data/planetary_systems_catalog.json?raw"
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import { majorMoonIdsForParent } from "@/routes/_app/solar-system/size/-data"
import type {
  CatalogBody,
  SolarSystemJson,
} from "@/routes/_app/solar-system/size/-data"

import { EMPTY_PLANETARY_SYSTEMS_CATALOG } from "./system-catalog"
import type { PlanetarySystemsCatalog } from "./system-catalog"
import {
  GRAVITATIONAL_CONSTANT_KM3,
  OUTER_MOON_MIN_HOST_RADII,
  buildPlanetarySystemModel,
  moonDistanceCategory,
  sideBySideOrigins,
} from "./system-model"

const DEFAULT_HOST_PHYSICAL = {
  diameter_km: 12_756,
  mean_radius_km: 6_378,
  mass_kg: 5.972168e24,
  rotation_period_h: 23.934,
  barycenter_offset_km: 4_705.3,
}

function host(
  partial: Partial<CatalogBody> & Pick<CatalogBody, "id" | "name">
): CatalogBody {
  return {
    id: partial.id,
    name: partial.name,
    category: partial.category ?? "planet",
    parent_id: partial.parent_id ?? null,
    elements: { a_au: 1, ...partial.elements },
    physical: { ...DEFAULT_HOST_PHYSICAL, ...partial.physical },
  }
}

function moon(
  id: string,
  parentId: string,
  diameterKm: number,
  extras: Partial<CatalogBody> = {}
): CatalogBody {
  return {
    id,
    name: extras.name ?? `Moon ${id}`,
    category: "moon",
    parent_id: parentId,
    center: extras.center,
    barycenter: extras.barycenter,
    elements: { a_au: 0.002, e: 0, period_days: 10, ...extras.elements },
    physical: {
      diameter_km: diameterKm,
      mass_kg: diameterKm * 1e18,
      ...extras.physical,
    },
  }
}

function jsonFor(
  planets: CatalogBody[],
  moons: CatalogBody[],
  dwarfs: CatalogBody[] = []
): SolarSystemJson {
  return {
    metadata: {},
    categories: { planets, moons, dwarf_planets: dwarfs },
  }
}

describe("buildPlanetarySystemModel", () => {
  it("splits moons the same way as the size page, including Enceladus", () => {
    const parentId = "699"
    const moons = [
      moon("a", parentId, 5000),
      moon("b", parentId, 4000),
      moon("c", parentId, 3000),
      moon("d", parentId, 2000),
      moon("e", parentId, 1500),
      moon("602", parentId, 500),
      moon("tiny", parentId, 100),
    ]
    const json = jsonFor(
      [host({ id: parentId, name: "Saturn", category: "planet" })],
      moons
    )
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "saturn"
    )
    expect(model).not.toBeNull()
    const major = model!.satellites
      .filter((satellite) => satellite.category === "majorMoon")
      .map((satellite) => satellite.id)
      .sort()
    expect(major).toEqual([...majorMoonIdsForParent(moons, parentId)].sort())
    expect(major).toContain("602")
    expect(
      model!.satellites.find((satellite) => satellite.id === "tiny")?.category
    ).toBe("innerMoon")
  })

  it("keeps a distant major moon major and splits the rest by distance", () => {
    const parentId = "599"
    const hostRadiusKm = 6_378
    const moons = [
      moon("far-major", parentId, 5000, { elements: { a_au: 0.05 } }),
      moon("m2", parentId, 4000),
      moon("m3", parentId, 3000),
      moon("m4", parentId, 2000),
      moon("m5", parentId, 1500),
      moon("close", parentId, 40, { elements: { a_au: 0.0004 } }),
      moon("far", parentId, 30, { elements: { a_au: 0.02 } }),
    ]
    const model = buildPlanetarySystemModel(
      jsonFor(
        [host({ id: parentId, name: "Jupiter", category: "planet" })],
        moons
      ),
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "jupiter"
    )
    expect(model).not.toBeNull()
    const categoryOf = (id: string) =>
      model!.satellites.find((satellite) => satellite.id === id)?.category
    expect(categoryOf("far-major")).toBe("majorMoon")
    expect(categoryOf("close")).toBe("innerMoon")
    expect(categoryOf("far")).toBe("outerMoon")
    const lineKm = hostRadiusKm * OUTER_MOON_MIN_HOST_RADII
    expect(moonDistanceCategory(lineKm, hostRadiusKm)).toBe("innerMoon")
    expect(moonDistanceCategory(lineKm + 1, hostRadiusKm)).toBe("outerMoon")
  })

  it("uses Earth's listed barycenter, inside the planet", () => {
    const json = jsonFor(
      [host({ id: "399", name: "Earth" })],
      [
        moon("301", "399", 3474.8, {
          name: "Moon",
          physical: { mass_kg: 7.35e22 },
        }),
      ]
    )
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "earth"
    )!
    expect(model.barycenter.offsetKm).toBeCloseTo(4705.3, 1)
    expect(model.barycenter.fractionOfHostRadius).toBeCloseTo(4705.3 / 6378, 4)
    expect(model.barycenter.isOutsideHost).toBe(false)
    expect(model.barycenter.primaryMoonId).toBe("301")
  })

  it("leaves Pluto's barycenter empty when mass and offset are missing", () => {
    const json = jsonFor(
      [],
      [
        moon("901", "999", 1212, {
          name: "Charon",
          elements: { a_au: 0.000131 },
          physical: { mass_kg: 1.519e21, diameter_km: 1212 },
        }),
      ],
      [
        host({
          id: "999",
          name: "Pluto",
          category: "dwarf_planet",
          physical: {
            diameter_km: 2376.6,
            mean_radius_km: 1188.3,
            mass_kg: null,
            barycenter_offset_km: null,
          },
        }),
      ]
    )
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "pluto"
    )!
    expect(model.barycenter.offsetKm).toBeNull()
    expect(model.barycenter.isOutsideHost).toBe(false)
  })

  it("computes a Pluto–Charon barycenter outside Pluto when masses are known", () => {
    const charonAu = 0.0001309895747859485
    const plutoMass = 1.303e22
    const charonMass = 1.519e21
    const json = jsonFor(
      [],
      [
        moon("901", "999", 1212, {
          name: "Charon",
          elements: { a_au: charonAu, period_days: 6.387 },
          physical: { mass_kg: charonMass, diameter_km: 1212 },
        }),
      ],
      [
        host({
          id: "999",
          name: "Pluto",
          category: "dwarf_planet",
          physical: {
            diameter_km: 2376.6,
            mean_radius_km: 1188.3,
            mass_kg: plutoMass,
            barycenter_offset_km: null,
          },
        }),
      ]
    )
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "pluto"
    )!
    const axisKm = charonAu * KM_PER_AU
    const expected = (axisKm * charonMass) / (plutoMass + charonMass)
    expect(model.barycenter.offsetKm).toBeCloseTo(expected, 3)
    expect(model.barycenter.isOutsideHost).toBe(true)
    expect(model.barycenter.fractionOfHostRadius).toBeGreaterThan(1)
  })

  it("prefers the snapshot period, and falls back to Kepler when it is missing", () => {
    const axisAu = 384_400 / KM_PER_AU
    const json = jsonFor(
      [host({ id: "399", name: "Earth" })],
      [
        moon("301", "399", 3474, {
          name: "Moon",
          elements: { a_au: axisAu, period_days: null },
          physical: { rotation_period_h: 655.728, diameter_km: 3474 },
        }),
      ]
    )
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "earth"
    )!
    const moonSat = model.satellites.find(
      (satellite) => satellite.id === "301"
    )!
    const mu = GRAVITATIONAL_CONSTANT_KM3 * 5.972168e24
    const expected = 2 * Math.PI * Math.sqrt(384_400 ** 3 / mu)
    expect(moonSat.periodSec).toBeCloseTo(expected, 0)
    expect(moonSat.periodSec / 86_400).toBeGreaterThan(27)
    expect(moonSat.periodSec / 86_400).toBeLessThan(28)
    expect(moonSat.tidalLocked).toBe(true)

    const listed = jsonFor(
      [host({ id: "399", name: "Earth" })],
      [
        moon("301", "399", 3474, {
          elements: { a_au: axisAu, period_days: 27.588 },
        }),
      ]
    )
    const listedModel = buildPlanetarySystemModel(
      listed,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "earth"
    )!
    expect(
      listedModel.satellites.find((satellite) => satellite.id === "301")!
        .periodSec
    ).toBeCloseTo(27.588 * 86_400, 3)
  })

  it("loads spacecraft and turns altitudes into radii around the host", () => {
    const catalog: PlanetarySystemsCatalog = {
      systems: {
        "399": {
          artificialSatellites: [
            {
              id: "iss",
              name: "ISS",
              spanKm: 0.109,
              semiMajorAxisKm: 6786,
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
    const json = jsonFor([host({ id: "399", name: "Earth" })], [])
    const model = buildPlanetarySystemModel(json, catalog, "earth")!
    const iss = model.satellites.find((satellite) => satellite.id === "iss")!
    expect(iss.category).toBe("artificial")
    expect(iss.periodSec).toBeCloseTo(1.5 * 3600, 5)
    expect(model.bands[0]?.innerRadiusKm).toBeCloseTo(6378 + 160, 3)
    expect(model.bands[0]?.outerRadiusKm).toBeCloseTo(6378 + 2000, 3)
  })

  it("places later systems to the right of earlier ones", () => {
    const earth = buildPlanetarySystemModel(
      jsonFor(
        [host({ id: "399", name: "Earth" })],
        [moon("301", "399", 3000, { elements: { a_au: 0.002 } })]
      ),
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "earth"
    )!
    const mars = buildPlanetarySystemModel(
      jsonFor(
        [
          host({
            id: "499",
            name: "Mars",
            physical: {
              diameter_km: 6792,
              mean_radius_km: 3390,
              mass_kg: 6e23,
              barycenter_offset_km: null,
            },
          }),
        ],
        []
      ),
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "mars"
    )!
    const origins = sideBySideOrigins([earth, mars])
    expect(origins.earth).toEqual({ xKm: 0, yKm: 0 })
    expect(origins.mars!.xKm).toBeGreaterThan(0)
  })

  it("keeps the primary moon on the host center and uses barycenter elements for the others", () => {
    const charonAu = 0.0001309895747859485
    const plutoMass = 1.303e22
    const charonMass = 1.519e21
    const json = jsonFor(
      [],
      [
        moon("901", "999", 1212, {
          name: "Charon",
          center: "500@999",
          elements: { a_au: charonAu, e: 0.00016, period_days: 6.387 },
          physical: { mass_kg: charonMass, diameter_km: 1212 },
          barycenter: {
            center: "500@9",
            elements: { a_au: 0.0001167, e: 0.00016, period_days: 6.387 },
          },
        }),
        moon("905", "999", 10, {
          name: "Styx",
          center: "500@999",
          elements: { a_au: 0.00068, e: 0.56, period_days: 80 },
          barycenter: {
            center: "500@9",
            elements: { a_au: 0.00028285, e: 0.016, period_days: 20.27 },
          },
        }),
      ],
      [
        host({
          id: "999",
          name: "Pluto",
          category: "dwarf_planet",
          physical: {
            diameter_km: 2376.6,
            mean_radius_km: 1188.3,
            mass_kg: plutoMass,
            barycenter_offset_km: null,
          },
        }),
      ]
    )
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "pluto"
    )!
    const charon = model.satellites.find((satellite) => satellite.id === "901")!
    const styx = model.satellites.find((satellite) => satellite.id === "905")!
    const axisKm = charonAu * KM_PER_AU
    const expectedOffset = (axisKm * charonMass) / (plutoMass + charonMass)
    expect(model.barycenter.offsetKm).toBeCloseTo(expectedOffset, 3)
    expect(model.barycenter.isOutsideHost).toBe(true)
    expect(charon.elementsCenter).toBe("500@999")
    expect(charon.semiMajorAxisKm).toBeCloseTo(axisKm, 3)
    expect(charon.eccentricity).toBeCloseTo(0.00016, 6)
    expect(styx.elementsCenter).toBe("500@9")
    expect(styx.eccentricity).toBeCloseTo(0.016, 5)
    expect(styx.semiMajorAxisKm).toBeCloseTo(0.00028285 * KM_PER_AU, 3)
  })

  it("builds Pluto from the snapshot with the barycenter outside Pluto", () => {
    const json = JSON.parse(solarText) as SolarSystemJson
    const model = buildPlanetarySystemModel(
      json,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "pluto"
    )!
    expect(
      model.satellites.some((satellite) => satellite.name === "Charon")
    ).toBe(true)
    expect(model.barycenter.isOutsideHost).toBe(true)
  })

  it("draws moons that have orbits but no diameter, and counts moons with no orbit", () => {
    const snapshot = JSON.parse(solarText) as SolarSystemJson
    for (const slug of ["jupiter", "saturn", "uranus"] as const) {
      const model = buildPlanetarySystemModel(
        snapshot,
        EMPTY_PLANETARY_SYSTEMS_CATALOG,
        slug
      )!
      expect(model.unrenderedMoonCount, slug).toBe(0)
      expect(
        model.satellites.some(
          (satellite) =>
            satellite.category !== "artificial" && satellite.diameterKm == null
        ),
        slug
      ).toBe(true)
    }
    const makemake = buildPlanetarySystemModel(
      snapshot,
      EMPTY_PLANETARY_SYSTEMS_CATALOG,
      "makemake"
    )!
    expect(makemake.unrenderedMoonCount).toBe(1)
    expect(
      makemake.satellites.some(
        (satellite) => satellite.category !== "artificial"
      )
    ).toBe(false)
  })

  it("keeps catalog artificial satellites on Earth only", () => {
    const catalog = JSON.parse(catalogText) as PlanetarySystemsCatalog
    const hosts = Object.entries(catalog.systems)
      .filter(([, entry]) => (entry.artificialSatellites?.length ?? 0) > 0)
      .map(([id]) => id)
    expect(hosts).toEqual(["399"])
  })
})
