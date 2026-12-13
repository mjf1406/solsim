import { describe, expect, it } from "vite-plus/test"

import {
  EARTH_REFERENCE_TILT_DEG,
  focusBeamLatitudeDeg,
} from "./focus-sun-beams"
import {
  ORBIT_BEAM_LATITUDE_DEG,
  UNIFORM_SUN_RAY_COLOR,
  orbitSunBeams,
  sandboxRayColor,
  type OrbitSunBeam,
} from "./orbit-sun-beams"

function byId(beams: OrbitSunBeam[]) {
  return Object.fromEntries(beams.map((beam) => [beam.id, beam])) as Record<
    OrbitSunBeam["id"],
    OrbitSunBeam
  >
}

describe("orbitSunBeams", () => {
  it("targets the same three Earth latitudes as steps 4-5", () => {
    expect(ORBIT_BEAM_LATITUDE_DEG.north).toBeCloseTo(
      focusBeamLatitudeDeg("north", EARTH_REFERENCE_TILT_DEG),
      5
    )
    expect(ORBIT_BEAM_LATITUDE_DEG.equator).toBe(
      focusBeamLatitudeDeg("equator", EARTH_REFERENCE_TILT_DEG)
    )
    expect(ORBIT_BEAM_LATITUDE_DEG.south).toBe(
      focusBeamLatitudeDeg("south", EARTH_REFERENCE_TILT_DEG)
    )
  })

  it("uses thick uniform gold rays outside the sandbox", () => {
    const beams = orbitSunBeams({
      sunX: 450,
      sunY: 280,
      sunRadius: 26,
      earthX: 160,
      earthY: 280,
      earthRadius: 54,
      tiltDeg: EARTH_REFERENCE_TILT_DEG,
      lambdaDeg: 90,
      colorizeRays: false,
    })
    expect(beams).toHaveLength(3)
    for (const beam of beams) {
      expect(beam.width).toBeGreaterThanOrEqual(8)
      expect(beam.color).toBe(UNIFORM_SUN_RAY_COLOR)
    }
    const map = byId(beams)
    expect(map.north.hitY).toBeLessThan(map.equator.hitY)
    expect(map.equator.hitY).toBeLessThan(map.south.hitY)
  })

  it("colorizes June rays in the sandbox: north direct, south indirect", () => {
    const june = byId(
      orbitSunBeams({
        sunX: 450,
        sunY: 280,
        sunRadius: 26,
        earthX: 160,
        earthY: 280,
        earthRadius: 54,
        tiltDeg: EARTH_REFERENCE_TILT_DEG,
        lambdaDeg: 90,
        colorizeRays: true,
      })
    )
    expect(june.north.directness).toBe("direct")
    expect(june.equator.directness).toBe("mid")
    expect(june.south.directness).toBe("indirect")
    expect(june.north.color).not.toBe(june.south.color)
  })

  it("flips direct and indirect rays in December", () => {
    const december = byId(
      orbitSunBeams({
        sunX: 450,
        sunY: 280,
        sunRadius: 26,
        earthX: 740,
        earthY: 280,
        earthRadius: 54,
        tiltDeg: EARTH_REFERENCE_TILT_DEG,
        lambdaDeg: 270,
        colorizeRays: true,
      })
    )
    expect(december.south.directness).toBe("direct")
    expect(december.north.directness).toBe("indirect")
  })

  it("keeps the equator direct all year when axial tilt is 0°", () => {
    const june = byId(
      orbitSunBeams({
        sunX: 450,
        sunY: 280,
        sunRadius: 26,
        earthX: 160,
        earthY: 280,
        earthRadius: 54,
        tiltDeg: 0,
        lambdaDeg: 90,
        colorizeRays: true,
      })
    )
    const december = byId(
      orbitSunBeams({
        sunX: 450,
        sunY: 280,
        sunRadius: 26,
        earthX: 740,
        earthY: 280,
        earthRadius: 54,
        tiltDeg: 0,
        lambdaDeg: 270,
        colorizeRays: true,
      })
    )
    expect(june.equator.directness).toBe("direct")
    expect(december.equator.directness).toBe("direct")
    expect(june.north.color).toBe(december.north.color)
    expect(june.south.color).toBe(december.south.color)
  })

  it("shifts color smoothly across tilts including polar night past 90° incidence", () => {
    expect(sandboxRayColor(0)).not.toBe(sandboxRayColor(30))
    expect(sandboxRayColor(30)).not.toBe(sandboxRayColor(60))
    expect(sandboxRayColor(100)).toContain("0.35")
  })
})
