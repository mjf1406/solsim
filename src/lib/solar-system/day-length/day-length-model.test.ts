import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import type { SolarSystemJson } from "@/routes/_app/concepts/size/-data"

import {
  buildDayLengthModel,
  completedSpins,
  DAY_LENGTH_VISIBILITY_DEFAULT,
  EARTH_MOON_CATALOG_ID,
  formatRotationPeriod,
  formatRotationPeriodWords,
  formatSiderealClock,
  sortDayLengthBodies,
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
      "Venus",
      "Moon",
    ])
    expect(model.bodies.find((item) => item.name === "Earth")?.diskSrc).toBe(
      "/assets/planets/Earth_north-pole.svg"
    )
    expect(model.bodies.find((item) => item.name === "Venus")?.diskSrc).toBe(
      "/assets/planets/Venus_north-pole.svg"
    )
    expect(
      model.bodies.find((item) => item.name === "Moon")?.sunDistanceAu
    ).toBe(Number.POSITIVE_INFINITY)
    expect(model.bodies.find((item) => item.name === "Moon")?.parentName).toBe(
      "Earth"
    )
    expect(model.bodies.find((item) => item.name === "Moon")?.moonGroup).toBe(
      "earthMoon"
    )
    expect(model.bodies.find((item) => item.name === "Earth")?.moonGroup).toBe(
      null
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
    const planets = visibleDayLengthBodies(model, DAY_LENGTH_VISIBILITY_DEFAULT)
    expect(planets).toHaveLength(8)
    expect(sortDayLengthBodies(planets, "rotation")[0]!.name).toBe("Jupiter")
    expect(
      sortDayLengthBodies(planets, "sun").map((item) => item.name)
    ).toEqual([
      "Mercury",
      "Venus",
      "Earth",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
    ])
    const earth = model.bodies.find((item) => item.name === "Earth")
    const mars = model.bodies.find((item) => item.name === "Mars")
    const mercury = model.bodies.find((item) => item.name === "Mercury")
    const venus = model.bodies.find((item) => item.name === "Venus")
    const moon = model.bodies.find((item) => item.name === "Moon")
    const jupiter = model.bodies.find((item) => item.name === "Jupiter")
    const saturn = model.bodies.find((item) => item.name === "Saturn")
    const neptune = model.bodies.find((item) => item.name === "Neptune")
    expect(moon?.sunDistanceAu).toBe(earth?.sunDistanceAu)
    expect(earth?.diskSrc).toBe("/assets/planets/Earth_north-pole.svg")
    expect(mars?.diskSrc).toBe("/assets/planets/Mars_north-pole.svg")
    expect(mercury?.diskSrc).toBe("/assets/planets/Mercury_north-pole.svg")
    expect(venus?.diskSrc).toBe("/assets/planets/Venus_north-pole.svg")
    expect(jupiter?.diskSrc).toBe("/assets/planets/Jupiter_north-pole.svg")
    expect(saturn?.diskSrc).toBe("/assets/planets/Saturn_north-pole.svg")
    expect(neptune?.diskSrc).toBe("/assets/planets/Neptune_north-pole.svg")
    const uranus = model.bodies.find((item) => item.name === "Uranus")
    expect(uranus?.diskSrc).toBe("/assets/planets/Uranus_north-pole.svg")
    expect(model.bodies.find((item) => item.name === "Ceres")?.diskSrc).toBe(
      "/assets/dwarf-planets/Ceres_north-pole.svg"
    )
    expect(model.bodies.find((item) => item.name === "Pluto")?.diskSrc).toBe(
      "/assets/dwarf-planets/Pluto_north-pole.svg"
    )
    expect(model.bodies.find((item) => item.name === "Haumea")?.diskSrc).toBe(
      "/assets/dwarf-planets/Haumea_north-pole.svg"
    )
    expect(formatRotationPeriod(jupiter!.rotationPeriodH)).toBe(
      "9 hr 55 min 30 sec"
    )
    expect(formatRotationPeriod(earth!.rotationPeriodH)).toBe(
      "23 hr 56 min 4 sec"
    )
    expect(formatRotationPeriod(venus!.rotationPeriodH)).toBe("243 days 36 min")
    expect(formatRotationPeriod(mercury!.rotationPeriodH)).toBe(
      "58 days 15 hr 30 min"
    )
    expect(
      model.bodies.find((item) => item.id === EARTH_MOON_CATALOG_ID)?.moonGroup
    ).toBe("earthMoon")
    expect(model.bodies.find((item) => item.name === "Io")?.moonGroup).toBe(
      "majorMoon"
    )
    expect(model.bodies.find((item) => item.name === "Metis")?.moonGroup).toBe(
      "innerMoon"
    )
    expect(
      model.bodies.find((item) => item.name === "Himalia")?.moonGroup
    ).toBe("outerMoon")
    expect(model.bodies.find((item) => item.name === "Charon")?.moonGroup).toBe(
      "dwarfMoon"
    )
    expect(model.counts.earthMoon.withSpin).toBe(1)
    expect(model.counts.majorMoon.withSpin).toBeGreaterThan(0)
    expect(model.counts.innerMoon.withSpin).toBeGreaterThan(0)
    expect(model.counts.outerMoon.withSpin).toBeGreaterThan(0)
    expect(model.counts.dwarfMoon.withSpin).toBeGreaterThan(0)
    const inner = visibleDayLengthBodies(model, {
      ...DAY_LENGTH_VISIBILITY_DEFAULT,
      innerMoons: true,
    })
    expect(inner.some((item) => item.name === "Metis")).toBe(true)
    expect(inner.some((item) => item.name === "Io")).toBe(false)
    expect(inner.some((item) => item.name === "Himalia")).toBe(false)
    expect(inner.some((item) => item.name === "Charon")).toBe(false)
    const outer = visibleDayLengthBodies(model, {
      ...DAY_LENGTH_VISIBILITY_DEFAULT,
      outerMoons: true,
    })
    expect(outer.some((item) => item.name === "Himalia")).toBe(true)
    expect(outer.some((item) => item.name === "Metis")).toBe(false)
  })
})

describe("formatRotationPeriod", () => {
  it("shows minutes and seconds, and days once a spin is two clock days", () => {
    expect(formatRotationPeriod(9)).toBe("9 hr")
    expect(formatRotationPeriod(1)).toBe("1 hr")
    expect(formatRotationPeriod(9.925)).toBe("9 hr 55 min 30 sec")
    expect(formatRotationPeriod(-5832.5)).toBe("243 days 30 min")
    expect(formatRotationPeriod(5832.6)).toBe("243 days 36 min")
    expect(formatRotationPeriod(1407.508)).toBe("58 days 15 hr 30 min")
    expect(formatRotationPeriodWords(9.925).display).toBe(
      "9 hours, 55 minutes, and 30 seconds"
    )
    expect(formatRotationPeriodWords(5832.6).display).toBe(
      "243 days and 36 minutes"
    )
    expect(formatRotationPeriodWords(1407.508).display).toBe(
      "58 days, 15 hours, and 30 minutes"
    )
  })
})

describe("sortDayLengthBodies", () => {
  it("orders by distance, then by name when the distance matches", () => {
    const model = buildDayLengthModel(fixture)
    expect(
      sortDayLengthBodies(model.bodies, "sun").map((item) => item.name)
    ).toEqual(["Earth", "Moon", "Venus"])
    expect(
      sortDayLengthBodies(model.bodies, "rotation").map((item) => item.name)
    ).toEqual(["Earth", "Moon", "Venus"])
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
