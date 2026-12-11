import { describe, expect, it } from "vite-plus/test"

import type { DistanceBody } from "@/routes/_app/solar-system/distance/-data"
import type { SizeBodyKind } from "@/routes/_app/solar-system/size/-data"

import {
  classifyTravelAutoPausePreset,
  collectAutoPauseStops,
  findCrossedAutoPauseStop,
  travelAutoPausePreset,
  TRAVEL_AUTO_PAUSE_OFF,
  type TravelAutoPauseConfig,
  type TravelAutoPauseStop,
} from "./travel-auto-pause"

function body(opts: {
  canvasId: string
  catalogId: string
  name: string
  kind: SizeBodyKind
  distanceFromSunKm: number
  parentPlanetId?: string | null
  moonOrbitKm?: number | null
}): DistanceBody {
  return {
    canvasId: opts.canvasId,
    row: {
      id: opts.catalogId,
      name: opts.name,
      diameterKm: 1000,
      radiusKm: 500,
      massKg: null,
    },
    kind: opts.kind,
    parentPlanetId: opts.parentPlanetId ?? null,
    distanceFromSunKm: opts.distanceFromSunKm,
    semiMajorAxisKm: opts.distanceFromSunKm,
    perihelionKm: null,
    aphelionKm: null,
    moonOrbitKm: opts.moonOrbitKm ?? null,
    raw: null,
  }
}

const sun = body({
  canvasId: "star:10",
  catalogId: "10",
  name: "Sun",
  kind: "star",
  distanceFromSunKm: 0,
})
const earth = body({
  canvasId: "planet:399",
  catalogId: "399",
  name: "Earth",
  kind: "planet",
  distanceFromSunKm: 100,
})
const mars = body({
  canvasId: "planet:499",
  catalogId: "499",
  name: "Mars",
  kind: "planet",
  distanceFromSunKm: 200,
})
const pluto = body({
  canvasId: "dwarf:999",
  catalogId: "999",
  name: "Pluto",
  kind: "dwarf",
  distanceFromSunKm: 400,
})
const moon = body({
  canvasId: "moon:301",
  catalogId: "301",
  name: "Moon",
  kind: "moon",
  distanceFromSunKm: 100,
  parentPlanetId: "399",
  moonOrbitKm: 1,
})
const charon = body({
  canvasId: "moon:901",
  catalogId: "901",
  name: "Charon",
  kind: "moon",
  distanceFromSunKm: 400,
  parentPlanetId: "999",
  moonOrbitKm: 2,
})
const ceres = body({
  canvasId: "asteroid:1",
  catalogId: "1",
  name: "Ceres",
  kind: "asteroid",
  distanceFromSunKm: 150,
})
const halley = body({
  canvasId: "comet:1P",
  catalogId: "1P",
  name: "Halley",
  kind: "comet",
  distanceFromSunKm: 300,
})
const nameless = body({
  canvasId: "planet:missing",
  catalogId: "missing",
  name: "Missing",
  kind: "planet",
  distanceFromSunKm: Number.NaN,
})

const catalog = [sun, mars, earth, pluto, moon, charon, ceres, halley, nameless]

function names(config: TravelAutoPauseConfig): string[] {
  return collectAutoPauseStops(catalog, config).map((stop) => stop.name)
}

describe("collectAutoPauseStops", () => {
  it("returns nothing when every kind is off", () => {
    expect(collectAutoPauseStops(catalog, TRAVEL_AUTO_PAUSE_OFF)).toEqual([])
  })

  it("stops at major planets, nearest first, and skips the Sun", () => {
    expect(names(travelAutoPausePreset("planets"))).toEqual(["Earth", "Mars"])
    expect(
      classifyTravelAutoPausePreset(travelAutoPausePreset("planets"))
    ).toBe("planets")
  })

  it("adds dwarf planets with the planets + dwarfs preset", () => {
    expect(names(travelAutoPausePreset("planetsAndDwarfs"))).toEqual([
      "Earth",
      "Mars",
      "Pluto",
    ])
  })

  it("includes moons of major planets only for planets + moons", () => {
    const stops = collectAutoPauseStops(
      catalog,
      travelAutoPausePreset("planetsAndMoons")
    )
    expect(stops.map((stop) => stop.name)).toEqual(["Earth", "Moon", "Mars"])
    expect(stops.find((stop) => stop.name === "Moon")?.worldKm).toBe(101)
  })

  it("includes only dwarf-planet moons when dwarfs and moons are on", () => {
    expect(
      names({
        ...TRAVEL_AUTO_PAUSE_OFF,
        dwarfs: true,
        moons: true,
      })
    ).toEqual(["Pluto", "Charon"])
  })

  it("includes every moon when moons are on without a planet filter", () => {
    expect(names({ ...TRAVEL_AUTO_PAUSE_OFF, moons: true })).toEqual([
      "Moon",
      "Charon",
    ])
  })

  it("combines planets with asteroids and comets", () => {
    expect(
      names({
        ...TRAVEL_AUTO_PAUSE_OFF,
        planets: true,
        asteroids: true,
        comets: true,
      })
    ).toEqual(["Earth", "Ceres", "Mars", "Halley"])
    expect(
      classifyTravelAutoPausePreset({
        ...TRAVEL_AUTO_PAUSE_OFF,
        planets: true,
        asteroids: true,
      })
    ).toBe("custom")
  })

  it("drops bodies with no distance", () => {
    expect(names({ ...TRAVEL_AUTO_PAUSE_OFF, planets: true })).not.toContain(
      "Missing"
    )
  })
})

describe("findCrossedAutoPauseStop", () => {
  const stops: TravelAutoPauseStop[] = [
    { canvasId: "planet:399", name: "Earth", kind: "planet", worldKm: 100 },
    { canvasId: "planet:499", name: "Mars", kind: "planet", worldKm: 200 },
    { canvasId: "dwarf:999", name: "Pluto", kind: "dwarf", worldKm: 400 },
  ]

  it("snaps to a stop the camera lands on exactly", () => {
    expect(findCrossedAutoPauseStop(stops, 90, 100, null)?.name).toBe("Earth")
  })

  it("returns the earliest stop when one frame skips several bodies", () => {
    expect(findCrossedAutoPauseStop(stops, 50, 500, null)?.name).toBe("Earth")
  })

  it("does not stop again on the body travel just paused at", () => {
    expect(findCrossedAutoPauseStop(stops, 99, 250, "planet:399")?.name).toBe(
      "Mars"
    )
    expect(findCrossedAutoPauseStop(stops, 100, 150, "planet:399")).toBeNull()
  })

  it("ignores a stop the camera is already on or moving back from", () => {
    expect(findCrossedAutoPauseStop(stops, 100, 150, null)).toBeNull()
    expect(findCrossedAutoPauseStop(stops, 200, 100, null)).toBeNull()
  })
})
