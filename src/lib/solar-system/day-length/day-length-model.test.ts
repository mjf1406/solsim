import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import {
  buildDayLengthModel,
  completedSpins,
  formatSiderealClock,
  spinTurns,
  visibleDayLengthBodies,
} from "./day-length-model"

function body(
  id: string,
  name: string,
  period: number | null,
  parentId?: string
) {
  return {
    id,
    name,
    category: "planet",
    parent_id: parentId ?? null,
    physical: { rotation_period_h: period },
  }
}

const fixture = {
  metadata: {},
  categories: {
    planets: [
      body("399", "Earth", 23.9344696),
      body("299", "Venus", -5832.5),
      body("199", "Mercury", null),
      body("499", "Zero", 0),
    ],
    dwarf_planets: [body("d1", "NoSpin", null)],
    moons: [
      body("301", "Moon", 655.728, "399"),
      body("x", "Unknown", null, "399"),
    ],
    comets: [body("c", "Halley", 10)],
  },
} as SolarSystemJson

describe("buildDayLengthModel", () => {
  it("keeps measured spins and drops the rest", () => {
    const model = buildDayLengthModel(fixture)
    expect(model.bodies.map((item) => item.name)).toEqual([
      "Earth",
      "Moon",
      "Venus",
    ])
    expect(model.bodies.find((item) => item.name === "Moon")?.parentName).toBe(
      "Earth"
    )
    expect(model.bodies.find((item) => item.name === "Venus")?.parentName).toBe(
      null
    )
    expect(model.counts.planet).toEqual({ total: 4, withSpin: 2 })
    expect(model.counts.dwarf).toEqual({ total: 1, withSpin: 0 })
    expect(model.counts.moon).toEqual({ total: 2, withSpin: 1 })
    expect(model.bodies.some((item) => item.name === "Halley")).toBe(false)
  })

  it("loads planets, dwarf planets, and moons from the snapshot", () => {
    const model = buildDayLengthModel(JSON.parse(solarText) as SolarSystemJson)
    expect(model.counts.planet).toEqual({ total: 8, withSpin: 8 })
    expect(model.counts.dwarf.withSpin).toBeLessThan(model.counts.dwarf.total)
    expect(model.counts.moon.withSpin).toBeLessThan(model.counts.moon.total)
    expect(model.bodies.some((item) => item.id === EARTH_CATALOG_ID)).toBe(true)
    expect(model.bodies.some((item) => item.name === "Sun")).toBe(false)
    expect(
      model.bodies.every(
        (item) =>
          item.kind === "planet" ||
          item.kind === "dwarf" ||
          item.kind === "moon"
      )
    ).toBe(true)
    const planets = visibleDayLengthBodies(model, {
      planets: true,
      dwarfs: false,
      moons: false,
    })
    expect(planets).toHaveLength(8)
    expect(planets[0]!.name).toBe("Jupiter")
  })
})

describe("formatSiderealClock", () => {
  it("turns Earth's sidereal period into hours, minutes, and seconds", () => {
    expect(formatSiderealClock(23.9344696)).toBe(
      "23 hours, 56 minutes, and 4 seconds"
    )
  })
})

describe("spinTurns", () => {
  it("counts full turns and flips the sign for a backward spin", () => {
    expect(spinTurns(24, 0)).toBe(0)
    expect(spinTurns(-24, 0)).toBe(0)
    expect(completedSpins(24, 0)).toBe(0)
    expect(completedSpins(24, 24 * 3_600)).toBe(1)
    expect(completedSpins(24, 24 * 3_600 - 0.001)).toBe(0)
    expect(spinTurns(-10, 10 * 3_600)).toBeCloseTo(-1)
    expect(completedSpins(-10, 10 * 3_600)).toBe(1)
  })
})
