import { describe, expect, it } from "vite-plus/test"

import type { ScaleWorksheetBody } from "../worksheets/-scale-math"
import {
  BASKETBALL_DIAMETER_MM,
  CAR_TYPICAL_LENGTH_MM,
} from "@/lib/solar-system/scale/scale-presets"

import {
  buildWalkModel,
  DEFAULT_STEP_LENGTH_M,
  DEFAULT_WALK_LAST_STOP,
  DEFAULT_WALK_LENGTH_M,
  scalesMatch,
  walkBodiesFromScale,
  walkScaleNote,
} from "./-walk-math"

const BODIES: ScaleWorksheetBody[] = [
  { name: "Sun", diameterKm: 1_391_400, semiMajorAxisAu: 0, dwarf: false },
  {
    name: "Mercury",
    diameterKm: 4879.4,
    semiMajorAxisAu: 0.3870984454744444,
    dwarf: false,
  },
  {
    name: "Venus",
    diameterKm: 12_103.6,
    semiMajorAxisAu: 0.7233315926243646,
    dwarf: false,
  },
  {
    name: "Earth",
    diameterKm: 12_756,
    semiMajorAxisAu: 0.9991329956272619,
    dwarf: false,
  },
  {
    name: "Mars",
    diameterKm: 6779,
    semiMajorAxisAu: 1.52363133351809,
    dwarf: false,
  },
  {
    name: "Jupiter",
    diameterKm: 139_822,
    semiMajorAxisAu: 5.202687721105246,
    dwarf: false,
  },
  {
    name: "Saturn",
    diameterKm: 116_464,
    semiMajorAxisAu: 9.544435866418237,
    dwarf: false,
  },
  {
    name: "Uranus",
    diameterKm: 50_724,
    semiMajorAxisAu: 19.27582377961679,
    dwarf: false,
  },
  {
    name: "Neptune",
    diameterKm: 49_244,
    semiMajorAxisAu: 30.09921537580294,
    dwarf: false,
  },
  {
    name: "Pluto",
    diameterKm: 2376.6,
    semiMajorAxisAu: 39.4892172633571,
    dwarf: true,
  },
]

function defaultModel(
  overrides: Partial<Parameters<typeof buildWalkModel>[0]> = {}
) {
  return buildWalkModel({
    bodies: walkBodiesFromScale(BODIES),
    spaceId: "soccer",
    customLengthM: DEFAULT_WALK_LENGTH_M,
    lastStop: DEFAULT_WALK_LAST_STOP,
    sizeMode: "match",
    separateSunMm: 100,
    stepLengthM: DEFAULT_STEP_LENGTH_M,
    system: "metric",
    ...overrides,
  })
}

describe("walk scale", () => {
  it("fits the soccer field from the Sun to Neptune", () => {
    const model = defaultModel()
    expect(model).not.toBeNull()
    const last = model!.stops.at(-1)
    expect(last?.name).toBe("Neptune")
    expect(last?.walkFromSunM).toBeCloseTo(105, 6)
    expect(model!.sunMm).toBeGreaterThan(30)
    expect(model!.sunMm).toBeLessThan(35)
    expect(model!.scale.matches).toBe(true)
    expect(model!.scale.text).toContain("same scale")
  })

  it("changes the distance scale when the last stop changes", () => {
    const neptune = defaultModel()
    const mercury = defaultModel({ lastStop: "Mercury" })
    expect(mercury!.stops.at(-1)?.name).toBe("Mercury")
    expect(mercury!.stops.at(-1)?.walkFromSunM).toBeCloseTo(105, 6)
    expect(mercury!.distanceMmPerKm).toBeGreaterThan(neptune!.distanceMmPerKm)
    expect(mercury!.sunMm).toBeGreaterThan(neptune!.sunMm)
  })

  it("marks a basketball Sun as a different scale", () => {
    const model = defaultModel({
      sizeMode: "separate",
      separateSunMm: BASKETBALL_DIAMETER_MM,
    })
    expect(model!.scale.matches).toBe(false)
    expect(model!.scale.text).toContain("NOT at the same scale")
    expect(model!.sunMm).toBe(BASKETBALL_DIAMETER_MM)
  })

  it("treats ratios within 0.5% as the same scale", () => {
    expect(scalesMatch(1, 1.004)).toBe(true)
    expect(scalesMatch(1, 1.006)).toBe(false)
    const note = walkScaleNote(1, 2)
    expect(note.matches).toBe(false)
    expect(note.text).toContain("2 times larger")
  })

  it("warns when a car-sized Sun reaches past Mercury", () => {
    const model = defaultModel({
      sizeMode: "separate",
      separateSunMm: CAR_TYPICAL_LENGTH_MM,
    })
    expect(model!.sunReachesPastMercury).toBe(true)
    expect(defaultModel()!.sunReachesPastMercury).toBe(false)
  })

  it("counts steps from the previous stop", () => {
    const model = defaultModel()
    const mercury = model!.stops.find((stop) => stop.name === "Mercury")
    expect(mercury!.stepsFromPrevious).toBeCloseTo(
      mercury!.walkFromPreviousM / DEFAULT_STEP_LENGTH_M,
      6
    )
  })
})
