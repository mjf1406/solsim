import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../../public/data/solar_system_data.json?raw"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import type { SolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import {
  DECEMBER_SOLSTICE_DAY,
  DEFAULT_TILT_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  SEPTEMBER_EQUINOX_DAY,
  classifyTilt,
  collectTiltBodies,
  dayFromOrbitPointer,
  diskRotationDeg,
  earthFacingNightShade,
  focusNightShade,
  orbitPoint,
  parseTiltOverrides,
  seasonState,
  serializeTiltOverrides,
  sortTiltBodies,
  tiltDegFromPointer,
} from "./tilt-model"

function body(
  id: string,
  name: string,
  obliquity: number | null,
  au: number | null,
  parentId?: string
) {
  return {
    id,
    name,
    category: "planet",
    parent_id: parentId ?? null,
    elements: { a_au: au },
    physical: { obliquity_deg: obliquity },
  }
}

const fixture = {
  metadata: {},
  categories: {
    planets: [
      body("399", "Earth", 23.43928, 1),
      body("499", "Mars", 25.19, 1.52),
      body("199", "Mercury", null, 0.39),
    ],
    dwarf_planets: [
      body("999", "Pluto", 122.53, 39.5),
      body("1", "Ceres", null, 2.77),
    ],
    moons: [
      body("301", "Moon", 6.68, 0.00257, "399"),
      body("401", "Phobos", null, 0.00006, "499"),
    ],
  },
} as SolarSystemJson

describe("collectTiltBodies", () => {
  it("keeps bodies with a tilt and drops the rest", () => {
    const bodies = collectTiltBodies(fixture)
    expect(bodies.map((item) => item.name)).toEqual([
      "Earth",
      "Mars",
      "Pluto",
      "Moon",
    ])
    const mars = bodies.find((item) => item.name === "Mars")
    const earth = bodies.find((item) => item.catalogId === EARTH_CATALOG_ID)
    expect(mars?.artTiltDeg).toBe(0)
    expect(earth?.artTiltDeg).toBe(0)
    expect(bodies.find((item) => item.name === "Moon")?.sunDistanceAu).toBe(1)
    expect(bodies.find((item) => item.name === "Moon")?.parentName).toBe(
      "Earth"
    )
    expect(bodies.find((item) => item.name === "Earth")?.parentName).toBe(null)
  })

  it("loads the ten worlds that have a tilt in the snapshot", () => {
    const bodies = collectTiltBodies(JSON.parse(solarText) as SolarSystemJson)
    expect(sortTiltBodies(bodies, "sun", {}).map((item) => item.name)).toEqual([
      "Mercury",
      "Venus",
      "Earth",
      "Moon",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
      "Pluto",
    ])
    const mars = bodies.find((item) => item.name === "Mars")
    expect(mars?.artTiltDeg).toBe(0)
    expect(bodies.find((item) => item.name === "Earth")?.artTiltDeg).toBe(0)
    expect(bodies.some((item) => item.name === "Ceres")).toBe(false)
    expect(bodies.some((item) => item.name === "Io")).toBe(false)
  })
})

describe("diskRotationDeg", () => {
  it("rotates Mars with the axis because the drawing stands upright", () => {
    expect(diskRotationDeg(25.19, 0)).toBe(25.19)
    expect(diskRotationDeg(0, 0)).toBe(0)
  })

  it("rotates an upright picture by the full angle", () => {
    expect(diskRotationDeg(23.43928, 0)).toBe(23.43928)
  })
})

describe("classifyTilt", () => {
  it("sorts the real angles into the four teaching groups", () => {
    expect(classifyTilt(0.034)).toBe("upright")
    expect(classifyTilt(3.13)).toBe("upright")
    expect(classifyTilt(6.68)).toBe("upright")
    expect(classifyTilt(23.43928)).toBe("earthlike")
    expect(classifyTilt(25.19)).toBe("earthlike")
    expect(classifyTilt(26.73)).toBe("earthlike")
    expect(classifyTilt(28.32)).toBe("earthlike")
    expect(classifyTilt(97.77)).toBe("sideways")
    expect(classifyTilt(122.53)).toBe("sideways")
    expect(classifyTilt(177.36)).toBe("upsideDown")
  })
})

describe("seasonState", () => {
  const earth = 23.43928

  it("puts northern summer at the June solstice and winter at December", () => {
    const june = seasonState({
      dayOfYear: JUNE_SOLSTICE_DAY,
      obliquityDeg: earth,
    })
    expect(june.lambdaDeg).toBeCloseTo(90, 5)
    expect(june.subsolarLatitudeDeg).toBeCloseTo(earth, 5)
    expect(june.northSeason).toBe("summer")
    expect(june.southSeason).toBe("winter")
    expect(june.poleTowardSun).toBe("north")

    const december = seasonState({
      dayOfYear: DECEMBER_SOLSTICE_DAY,
      obliquityDeg: earth,
    })
    expect(december.lambdaDeg).toBeCloseTo(270, 5)
    expect(december.subsolarLatitudeDeg).toBeCloseTo(-earth, 5)
    expect(december.northSeason).toBe("winter")
    expect(december.southSeason).toBe("summer")
    expect(december.poleTowardSun).toBe("south")
  })

  it("marks early January as closest to the Sun", () => {
    const january = seasonState({ dayOfYear: 4, obliquityDeg: earth })
    expect(january.nearPerihelion).toBe(true)
    expect(january.northSeason).toBe("winter")
    const june = seasonState({
      dayOfYear: JUNE_SOLSTICE_DAY,
      obliquityDeg: earth,
    })
    expect(june.nearPerihelion).toBe(false)
  })

  it("names the equinoxes and keeps the Sun over the equator", () => {
    const march = seasonState({
      dayOfYear: MARCH_EQUINOX_DAY,
      obliquityDeg: earth,
    })
    expect(march.subsolarLatitudeDeg).toBeCloseTo(0, 5)
    expect(march.northSeason).toBe("spring")
    expect(march.southSeason).toBe("autumn")
    expect(march.poleTowardSun).toBe("neither")

    const september = seasonState({
      dayOfYear: SEPTEMBER_EQUINOX_DAY,
      obliquityDeg: earth,
    })
    expect(september.subsolarLatitudeDeg).toBeCloseTo(0, 5)
    expect(september.northSeason).toBe("autumn")
    expect(september.southSeason).toBe("spring")
  })

  it("drops season names when the tilt is 0", () => {
    const flat = seasonState({
      dayOfYear: JUNE_SOLSTICE_DAY,
      obliquityDeg: 0,
    })
    expect(flat.subsolarLatitudeDeg).toBe(0)
    expect(flat.northSeason).toBeNull()
    expect(flat.southSeason).toBeNull()
    expect(flat.poleTowardSun).toBe("neither")
  })

  it("points a pole at the Sun when the tilt is near 90", () => {
    const solstice = seasonState({
      dayOfYear: JUNE_SOLSTICE_DAY,
      obliquityDeg: 90,
    })
    expect(solstice.subsolarLatitudeDeg).toBeCloseTo(90, 5)
    expect(solstice.poleTowardSun).toBe("north")
    expect(solstice.northSeason).toBe("summer")
  })
})

describe("earthFacingNightShade", () => {
  it("makes September fully day and March fully night on the near face", () => {
    const march = seasonState({
      dayOfYear: MARCH_EQUINOX_DAY,
      obliquityDeg: 23.4,
    })
    const september = seasonState({
      dayOfYear: SEPTEMBER_EQUINOX_DAY,
      obliquityDeg: 23.4,
    })
    expect(earthFacingNightShade(march.lambdaDeg)).toBe(
      "linear-gradient(90deg, rgba(2,6,23,0.72) 100%, transparent 108%)"
    )
    expect(earthFacingNightShade(september.lambdaDeg)).toBe(
      "linear-gradient(90deg, rgba(2,6,23,0.72) -8%, transparent 0%)"
    )
  })

  it("keeps June bright on the right and December bright on the left", () => {
    const june = seasonState({
      dayOfYear: JUNE_SOLSTICE_DAY,
      obliquityDeg: 23.4,
    })
    const december = seasonState({
      dayOfYear: DECEMBER_SOLSTICE_DAY,
      obliquityDeg: 23.4,
    })
    expect(earthFacingNightShade(june.lambdaDeg)).toBe(
      "linear-gradient(90deg, rgba(2,6,23,0.72) 46%, transparent 54%)"
    )
    expect(earthFacingNightShade(december.lambdaDeg)).toBe(
      "linear-gradient(90deg, transparent 46%, rgba(2,6,23,0.72) 54%)"
    )
  })

  it("keeps the close-up day/night line on the axis for either Sun side", () => {
    expect(focusNightShade(true)).toBe(
      "linear-gradient(90deg, rgba(2,6,23,0.72) 46%, transparent 54%)"
    )
    expect(focusNightShade(false)).toBe(
      "linear-gradient(90deg, transparent 46%, rgba(2,6,23,0.72) 54%)"
    )
  })
})

describe("orbit pointer", () => {
  it("round-trips the June solstice through the orbit diagram", () => {
    const point = orbitPoint(DEFAULT_TILT_DAY, 400, 300, 200, 80)
    const day = dayFromOrbitPointer(point.x, point.y, 400, 300, 200, 80)
    expect(day).toBeCloseTo(DEFAULT_TILT_DAY, 4)
  })
})

describe("tiltDegFromPointer", () => {
  it("measures clockwise from straight up and clamps to 0-180", () => {
    expect(tiltDegFromPointer(0, 0)).toBe(0)
    expect(tiltDegFromPointer(0, -10)).toBe(0)
    expect(tiltDegFromPointer(10, -10)).toBe(45)
    expect(tiltDegFromPointer(10, 0)).toBe(90)
    expect(tiltDegFromPointer(0, 10)).toBe(180)
    expect(tiltDegFromPointer(-10, -10)).toBe(0)
    expect(tiltDegFromPointer(-10, 10)).toBe(180)
  })
})

describe("tilt overrides", () => {
  it("keeps whole degrees from 0 to 180 and sorts the ids", () => {
    expect(parseTiltOverrides("499:90,399:0,nope,199:200,301:-1")).toEqual({
      "399": 0,
      "499": 90,
    })
    expect(serializeTiltOverrides({ "499": 90, "399": 0 })).toBe("399:0,499:90")
  })
})
