import { describe, expect, it } from "vite-plus/test"

import {
  MOON_PHASES,
  NEW_MOON_DAY,
  SYNODIC_TEACHING_DAYS,
  dayFromMoonOrbitPointer,
  dayFromPhaseAngle,
  earthSpinDegFromDay,
  earthViewAngleForHemisphere,
  earthViewLitSide,
  illuminatedFraction,
  isWaning,
  isWaxing,
  moonWaxingWaningLabel,
  moonLitPath,
  moonOrbitPoint,
  moonPhaseFromDay,
  moonShadowPath,
  phaseAngleFromDay,
  wrapMoonDay,
} from "./moon-phase-model"

describe("MOON_PHASES", () => {
  it("lists the eight phases in cycle order", () => {
    expect(MOON_PHASES.map((phase) => phase.name)).toEqual([
      "New Moon",
      "Waxing Crescent",
      "First Quarter",
      "Waxing Gibbous",
      "Full Moon",
      "Waning Gibbous",
      "Third Quarter",
      "Waning Crescent",
    ])
    expect(MOON_PHASES.map((phase) => phase.angleDeg)).toEqual([
      0, 45, 90, 135, 180, 225, 270, 315,
    ])
  })
})

describe("phaseAngleFromDay", () => {
  it("puts new moon on day 0 and full moon halfway through the month", () => {
    expect(phaseAngleFromDay(NEW_MOON_DAY)).toBe(0)
    expect(phaseAngleFromDay(SYNODIC_TEACHING_DAYS / 2)).toBe(180)
    expect(phaseAngleFromDay(SYNODIC_TEACHING_DAYS)).toBe(0)
    expect(wrapMoonDay(-1)).toBe(29)
  })
})

describe("earthSpinDegFromDay", () => {
  it("turns Earth once per teaching day", () => {
    expect(earthSpinDegFromDay(NEW_MOON_DAY)).toBe(0)
    expect(earthSpinDegFromDay(0.25)).toBe(-90)
    expect(earthSpinDegFromDay(0.5)).toBe(-180)
    expect(earthSpinDegFromDay(1)).toBe(0)
    expect(earthSpinDegFromDay(7.5)).toBe(-180)
    expect(earthSpinDegFromDay(SYNODIC_TEACHING_DAYS)).toBe(0)
  })

  it("turns Earth counterclockwise from above the North Pole", () => {
    expect(earthSpinDegFromDay(0.25)).toBeLessThan(0)
    expect(earthSpinDegFromDay(0.5)).toBeLessThan(earthSpinDegFromDay(0.25))
  })
})

describe("illuminatedFraction", () => {
  it("is dark at new moon and fully lit at full moon", () => {
    expect(illuminatedFraction(0)).toBe(0)
    expect(illuminatedFraction(180)).toBe(1)
    expect(illuminatedFraction(90)).toBeCloseTo(0.5)
    expect(illuminatedFraction(270)).toBeCloseTo(0.5)
  })
})

describe("earthViewLitSide", () => {
  it("lights the right side while waxing and the left side while waning", () => {
    expect(earthViewLitSide(0)).toBe("none")
    expect(earthViewLitSide(45)).toBe("right")
    expect(earthViewLitSide(90)).toBe("right")
    expect(earthViewLitSide(135)).toBe("right")
    expect(earthViewLitSide(180)).toBe("full")
    expect(earthViewLitSide(225)).toBe("left")
    expect(earthViewLitSide(270)).toBe("left")
    expect(earthViewLitSide(315)).toBe("left")
    expect(isWaxing(45)).toBe(true)
    expect(isWaning(225)).toBe(true)
    expect(isWaxing(0)).toBe(false)
    expect(isWaning(180)).toBe(false)
    expect(moonWaxingWaningLabel(45)).toBe("Waxing")
    expect(moonWaxingWaningLabel(90)).toBe("Waxing")
    expect(moonWaxingWaningLabel(225)).toBe("Waning")
    expect(moonWaxingWaningLabel(270)).toBe("Waning")
    expect(moonWaxingWaningLabel(0)).toBeNull()
    expect(moonWaxingWaningLabel(180)).toBeNull()
  })

  it("lights the left side while waxing in the Southern Hemisphere", () => {
    expect(earthViewLitSide(0, "south")).toBe("none")
    expect(earthViewLitSide(45, "south")).toBe("left")
    expect(earthViewLitSide(90, "south")).toBe("left")
    expect(earthViewLitSide(135, "south")).toBe("left")
    expect(earthViewLitSide(180, "south")).toBe("full")
    expect(earthViewLitSide(225, "south")).toBe("right")
    expect(earthViewLitSide(270, "south")).toBe("right")
    expect(earthViewLitSide(315, "south")).toBe("right")
    expect(earthViewAngleForHemisphere(45, "south")).toBe(315)
    expect(earthViewAngleForHemisphere(90, "north")).toBe(90)
    expect(moonWaxingWaningLabel(45)).toBe("Waxing")
    expect(moonWaxingWaningLabel(225)).toBe("Waning")
  })
})

describe("moonPhaseFromDay", () => {
  it("names the nearest of the eight phases", () => {
    expect(moonPhaseFromDay(0).id).toBe("new")
    expect(moonPhaseFromDay(3.75).id).toBe("waxing-crescent")
    expect(moonPhaseFromDay(7.5).id).toBe("first-quarter")
    expect(moonPhaseFromDay(15).id).toBe("full")
    expect(moonPhaseFromDay(22.5).id).toBe("third-quarter")
    expect(moonPhaseFromDay(26.25).id).toBe("waning-crescent")
  })
})

describe("moonOrbitPoint", () => {
  it("places new moon toward the Sun and full moon on the far side", () => {
    const cx = 200
    const cy = 150
    const rx = 80
    const ry = 50
    expect(moonOrbitPoint(0, cx, cy, rx, ry)).toEqual({ x: 120, y: 150 })
    expect(moonOrbitPoint(7.5, cx, cy, rx, ry)).toEqual({ x: 200, y: 200 })
    expect(moonOrbitPoint(15, cx, cy, rx, ry)).toEqual({ x: 280, y: 150 })
    expect(moonOrbitPoint(22.5, cx, cy, rx, ry)).toEqual({ x: 200, y: 100 })
  })

  it("round-trips a pointer on the orbit back to the teaching day", () => {
    const point = moonOrbitPoint(11.25, 200, 150, 80, 50)
    expect(
      dayFromMoonOrbitPointer(point.x, point.y, 200, 150, 80, 50)
    ).toBeCloseTo(11.25)
    expect(dayFromPhaseAngle(90)).toBe(7.5)
  })
})

describe("moonLitPath", () => {
  it("draws no lit path at new moon and a full disk at full moon", () => {
    expect(moonLitPath(50, 50, 40, 0)).toBe("")
    expect(moonLitPath(50, 50, 40, 180)).toContain("A 40 40")
    expect(moonShadowPath(50, 50, 40, 180)).toBe("")
    expect(moonShadowPath(50, 50, 40, 0)).toContain("A 40 40")
  })

  it("uses a vertical terminator at the quarters", () => {
    expect(moonLitPath(50, 50, 40, 90)).toContain("A 0 40")
    expect(moonLitPath(50, 50, 40, 270)).toContain("A 0 40")
  })

  it("draws crescents and gibbous moons as different shapes", () => {
    const waxingCrescent = moonShadowPath(50, 50, 40, 45)
    const waxingGibbous = moonShadowPath(50, 50, 40, 135)
    const waningGibbous = moonShadowPath(50, 50, 40, 225)
    const waningCrescent = moonShadowPath(50, 50, 40, 315)

    expect(waxingCrescent).not.toBe(waxingGibbous)
    expect(waningCrescent).not.toBe(waningGibbous)
    expect(waxingCrescent).toContain("A 28.284271 40 0 0 0")
    expect(waxingGibbous).toContain("A 28.284271 40 0 0 1")
    expect(waningGibbous).toContain("A 28.284271 40 0 0 0")
    expect(waningCrescent).toContain("A 28.284271 40 0 0 1")
    expect(moonLitPath(50, 50, 40, 45)).not.toBe(moonLitPath(50, 50, 40, 135))
    expect(moonLitPath(50, 50, 40, 225)).not.toBe(moonLitPath(50, 50, 40, 315))
  })

  it("matches Southern lighting to the Northern view rotated 180 degrees", () => {
    expect(moonShadowPath(50, 50, 40, 45, "south")).toBe(
      moonShadowPath(50, 50, 40, 315, "north")
    )
    expect(moonShadowPath(50, 50, 40, 90, "south")).toBe(
      moonShadowPath(50, 50, 40, 270, "north")
    )
    expect(moonLitPath(50, 50, 40, 135, "south")).toBe(
      moonLitPath(50, 50, 40, 225, "north")
    )
    expect(moonShadowPath(50, 50, 40, 0, "south")).toBe(
      moonShadowPath(50, 50, 40, 0, "north")
    )
    expect(moonShadowPath(50, 50, 40, 180, "south")).toBe("")
  })
})
