import { describe, expect, it } from "vite-plus/test"

import { applySatellitePreset } from "./satellite-filter"
import {
  countOtherMoons,
  hideOtherMoons,
  measureOrbitLineFrameMs,
  moonCountFitsBudget,
  moonGuardExplanation,
  orbitLineFrameWork,
  otherMoonsNeedProbe,
} from "./moon-render-budget"

describe("moon render budget", () => {
  it("builds more orbit-line work as the moon count grows", () => {
    expect(orbitLineFrameWork(0)).toBe(0)
    expect(orbitLineFrameWork(1)).toBeGreaterThan(0)
    expect(orbitLineFrameWork(2)).toBeGreaterThan(orbitLineFrameWork(1))
  })

  it("treats a frame as smooth only at or under 12 ms", () => {
    expect(moonCountFitsBudget(12)).toBe(true)
    expect(moonCountFitsBudget(12.01)).toBe(false)
    expect(moonCountFitsBudget(0)).toBe(true)
  })

  it("measures a small frame as a finite time", () => {
    const elapsed = measureOrbitLineFrameMs(1)
    expect(Number.isFinite(elapsed)).toBe(true)
    expect(elapsed).toBeGreaterThanOrEqual(0)
  })

  it("probes only gas-giant pages with a high other-moon count", () => {
    expect(otherMoonsNeedProbe("jupiter", 40)).toBe(true)
    expect(otherMoonsNeedProbe("saturn", 280)).toBe(true)
    expect(otherMoonsNeedProbe("jupiter", 39)).toBe(false)
    expect(otherMoonsNeedProbe("uranus", 23)).toBe(false)
    expect(otherMoonsNeedProbe("neptune", 16)).toBe(false)
    expect(otherMoonsNeedProbe("earth", 100)).toBe(false)
  })

  it("counts other moons across every system on the canvas", () => {
    expect(
      countOtherMoons([
        { satellites: [{ category: "majorMoon" }, { category: "otherMoon" }] },
        { satellites: [{ category: "otherMoon" }, { category: "artificial" }] },
      ])
    ).toBe(2)
  })

  it("hides other moons without copying a filter that already hides them", () => {
    const major = applySatellitePreset("major")
    expect(hideOtherMoons(major)).toBe(major)
    const natural = applySatellitePreset("natural")
    const hidden = hideOtherMoons(natural)
    expect(hidden.kindVisibility.otherMoon).toBe("hidden")
    expect(hidden.kindVisibility.majorMoon).toBe("visible")
    expect(hidden).not.toBe(natural)
  })

  it("names the planet and the moon count in the explanation", () => {
    expect(moonGuardExplanation("Saturn", 291)).toBe(
      "This device cannot draw all 291 moons of Saturn smoothly. The control that shows every moon stays off. Major moons stay on."
    )
  })
})
