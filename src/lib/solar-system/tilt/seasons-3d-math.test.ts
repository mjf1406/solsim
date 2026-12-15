import { describe, expect, it } from "vite-plus/test"

import { EARTH_REFERENCE_TILT_DEG } from "./focus-sun-beams"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  PERIHELION_DAY,
  SEPTEMBER_EQUINOX_DAY,
} from "./tilt-model"
import {
  SEASONS_3D_DEFAULT_TILT,
  seasons3dCamera,
  seasons3dDateDetail,
  seasons3dEarthPosition,
  seasons3dLocalSun,
  seasons3dMonthName,
  seasons3dNorthPole,
  seasons3dScene,
  seasons3dSubsolarLatitudeDeg,
  seasons3dSunDistance,
} from "./seasons-3d-math"

function length(v: { x: number; y: number; z: number }): number {
  return Math.hypot(v.x, v.y, v.z)
}

describe("seasons3dEarthPosition", () => {
  it("puts June on the -X side and December on the +X side", () => {
    const june = seasons3dEarthPosition(JUNE_SOLSTICE_DAY)
    const december = seasons3dEarthPosition(DECEMBER_SOLSTICE_DAY)
    expect(june.x).toBeLessThan(-1)
    expect(Math.abs(june.z)).toBeLessThan(0.05)
    expect(december.x).toBeGreaterThan(1)
    expect(Math.abs(december.z)).toBeLessThan(0.05)
    expect(june.y).toBe(0)
    expect(december.y).toBe(0)
  })

  it("makes early January the closest point on the orbit", () => {
    const peri = seasons3dSunDistance(PERIHELION_DAY)
    const june = seasons3dSunDistance(JUNE_SOLSTICE_DAY)
    const march = seasons3dSunDistance(MARCH_EQUINOX_DAY)
    expect(peri).toBeLessThan(june)
    expect(peri).toBeLessThan(march)
    expect(peri).toBeCloseTo(length(seasons3dEarthPosition(PERIHELION_DAY)), 6)
  })
})

describe("seasons3dNorthPole", () => {
  it("stays fixed when the day changes and leans toward +X", () => {
    const june = seasons3dNorthPole(EARTH_REFERENCE_TILT_DEG)
    const december = seasons3dNorthPole(EARTH_REFERENCE_TILT_DEG)
    expect(june).toEqual(december)
    expect(june.x).toBeGreaterThan(0)
    expect(june.y).toBeGreaterThan(0)
    expect(june.z).toBe(0)
    expect(length(june)).toBeCloseTo(1, 6)
  })

  it("stands straight up at 0 degrees and lies on its side at 90", () => {
    expect(seasons3dNorthPole(0).y).toBeCloseTo(1, 6)
    expect(seasons3dNorthPole(90).x).toBeCloseTo(1, 6)
    expect(Math.abs(seasons3dNorthPole(90).y)).toBeLessThan(1e-6)
  })
})

describe("seasons3dSubsolarLatitudeDeg", () => {
  it("matches the tilt at the solstices and zero at the equinoxes", () => {
    const tilt = EARTH_REFERENCE_TILT_DEG
    expect(seasons3dSubsolarLatitudeDeg(JUNE_SOLSTICE_DAY, tilt)).toBeCloseTo(
      tilt,
      1
    )
    expect(
      seasons3dSubsolarLatitudeDeg(DECEMBER_SOLSTICE_DAY, tilt)
    ).toBeCloseTo(-tilt, 1)
    expect(seasons3dSubsolarLatitudeDeg(MARCH_EQUINOX_DAY, tilt)).toBeCloseTo(
      0,
      1
    )
    expect(
      seasons3dSubsolarLatitudeDeg(SEPTEMBER_EQUINOX_DAY, tilt)
    ).toBeCloseTo(0, 1)
  })

  it("stays on the equator all year when the tilt is 0", () => {
    for (const day of [1, 79, 170, 261, 352]) {
      expect(seasons3dSubsolarLatitudeDeg(day, 0)).toBeCloseTo(0, 5)
    }
  })
})

describe("seasons3dScene", () => {
  it("gives the north summer sunlight and a longer day in June", () => {
    const scene = seasons3dScene(JUNE_SOLSTICE_DAY, SEASONS_3D_DEFAULT_TILT)
    expect(scene.north.seasonLabel).toBe("Summer")
    expect(scene.north.sunlightLabel).toBe("Direct")
    expect(scene.south.seasonLabel).toBe("Winter")
    expect(scene.south.sunlightLabel).toBe("Indirect")
    expect(scene.north.daylightHours).toBeGreaterThan(12)
    expect(scene.south.daylightHours).toBeLessThan(12)
    expect(scene.north.heatAbsorbed).toBeGreaterThan(scene.south.heatAbsorbed)
    expect(scene.takeaway).toContain("summer")
  })

  it("says distance is not the cause when the north has winter at perihelion", () => {
    const scene = seasons3dScene(PERIHELION_DAY, SEASONS_3D_DEFAULT_TILT)
    expect(scene.closestDay).toBe(true)
    expect(scene.northSeason).toBe("winter")
    expect(scene.takeaway).toContain("Distance does not make the seasons")
  })

  it("drops the seasons at 0 degrees", () => {
    const scene = seasons3dScene(JUNE_SOLSTICE_DAY, 0)
    expect(scene.north.seasonLabel).toBe("No seasons")
    expect(scene.south.seasonLabel).toBe("No seasons")
    expect(scene.north.daylightHours).toBeCloseTo(12, 1)
    expect(scene.takeaway).toContain("0 degrees")
  })
})

describe("seasons3dLocalSun", () => {
  it("points at the north pole in local space during a June solstice at 90 degrees", () => {
    const sun = seasons3dLocalSun(JUNE_SOLSTICE_DAY, 90)
    expect(sun.y).toBeGreaterThan(0.99)
  })
})

describe("seasons3dCamera", () => {
  it("looks at the Sun from the orbit view and at Earth from the close-up views", () => {
    const earth = seasons3dEarthPosition(JUNE_SOLSTICE_DAY)
    const pole = seasons3dNorthPole(EARTH_REFERENCE_TILT_DEG)
    expect(seasons3dCamera("orbit", earth, pole).target).toEqual({
      x: 0,
      y: 0,
      z: 0,
    })
    expect(seasons3dCamera("earth", earth, pole).target).toEqual(earth)
    expect(seasons3dCamera("pole", earth, pole).target).toEqual(earth)
    const poleCam = seasons3dCamera("pole", earth, pole)
    expect(poleCam.position.y).toBeGreaterThan(earth.y)
  })

  it("moves the orbit camera back when the screen is narrow", () => {
    const earth = seasons3dEarthPosition(JUNE_SOLSTICE_DAY)
    const pole = seasons3dNorthPole(EARTH_REFERENCE_TILT_DEG)
    const wide = seasons3dCamera("orbit", earth, pole, 1.4)
    const narrow = seasons3dCamera("orbit", earth, pole, 0.5)
    const wideDistance = Math.hypot(wide.position.y, wide.position.z)
    const narrowDistance = Math.hypot(narrow.position.y, narrow.position.z)
    expect(narrowDistance).toBeGreaterThan(wideDistance)
  })
})

describe("seasons3d date labels", () => {
  it("names the solstice months and the closest day", () => {
    expect(seasons3dMonthName(JUNE_SOLSTICE_DAY)).toBe("June")
    expect(seasons3dMonthName(DECEMBER_SOLSTICE_DAY)).toBe("December")
    expect(seasons3dMonthName(PERIHELION_DAY)).toBe("January")
    expect(seasons3dDateDetail(JUNE_SOLSTICE_DAY)).toBe("Solstice")
    expect(seasons3dDateDetail(PERIHELION_DAY)).toBe("Closest to the Sun")
    expect(seasons3dDateDetail(MARCH_EQUINOX_DAY)).toBe("Equinox")
  })
})
