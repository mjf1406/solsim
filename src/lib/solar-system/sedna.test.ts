import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../public/data/solar_system_data.json?raw"

import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import {
  distanceLesson,
  distanceLessonText,
} from "@/lib/solar-system/distance/distance-lesson"
import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"
import {
  buildSizePageModel,
  collectDistanceBodies,
  type SolarSystemJson,
} from "@/routes/_app/solar-system/distance/-data"

const json = JSON.parse(solarText) as SolarSystemJson

describe("Sedna", () => {
  it("uses the bold symbol", () => {
    expect(planetSymbolHrefForDisplayName("Sedna")).toBe(
      "/assets/planet-symbols/Sedna_symbol_(bold).svg"
    )
  })

  it("stays on the size page at 995 km and keeps Ceres", () => {
    const model = buildSizePageModel(json)
    const names = model.dwarfPlanets.map((section) => section.body.name)
    expect(names).toEqual(
      expect.arrayContaining([
        "Pluto",
        "Eris",
        "Haumea",
        "Makemake",
        "Gonggong",
        "Ceres",
        "Sedna",
      ])
    )
    const sedna = model.dwarfPlanets.find(
      (section) => section.body.id === "90377"
    )
    expect(sedna?.body.diameterKm).toBe(995)
    expect(sedna?.body.radiusKm).toBe(497.5)
  })

  it("pins Sedna at the Horizons average distance", () => {
    const model = buildSizePageModel(json)
    const sedna = collectDistanceBodies(model, json).find(
      (body) => body.row.id === "90377"
    )
    expect(sedna).toBeTruthy()
    expect(sedna!.distanceFromSunKm / KM_PER_AU).toBeCloseTo(545.185, 3)
    expect(sedna!.perihelionKm! / KM_PER_AU).toBeCloseTo(76.192, 3)
    expect(sedna!.aphelionKm! / KM_PER_AU).toBeCloseTo(1014.179, 3)

    const text = distanceLessonText(
      distanceLesson({
        name: sedna!.row.name,
        kind: sedna!.kind,
        parentPlanetName: null,
        distanceFromSunKm: sedna!.distanceFromSunKm,
        semiMajorAxisKm: sedna!.semiMajorAxisKm,
        perihelionKm: sedna!.perihelionKm,
        aphelionKm: sedna!.aphelionKm,
      })
    )
    expect(text).toContain("Sedna is a dwarf planet.")
  })
})
