import { describe, expect, it } from "vite-plus/test"

import {
  PIN_LAT,
  PIN_LON,
  globeProjection,
  pinHourAngleDeg,
  pinFacesCamera,
  pinIsNight,
  pinIsNoon,
  pinPoint,
  projectPoint,
  wrapSpinDeg,
} from "./earth-globe"

const SIZE = 200

describe("earth globe projection", () => {
  it("puts the pin in daylight at noon and hides it on the far side", () => {
    const noon = pinPoint("side", 0, SIZE)
    expect(noon).not.toBeNull()
    expect(noon!.x).toBeLessThan(SIZE / 2)
    expect(pinIsNoon(0)).toBe(true)
    expect(pinIsNight(0)).toBe(false)
    expect(pinFacesCamera("side", 180)).toBe(false)
    expect(pinPoint("side", 180, SIZE)).toBeNull()
    expect(pinIsNight(180)).toBe(true)
    expect(pinIsNoon(180)).toBe(false)
  })

  it("keeps a night pin visible when the lesson parks it on the near side", () => {
    const night = pinPoint("side", 130, SIZE)
    expect(night).not.toBeNull()
    expect(night!.x).toBeGreaterThan(SIZE / 2)
    expect(pinIsNight(130)).toBe(true)
    expect(pinIsNoon(130)).toBe(false)
  })

  it("moves land west to east as the spin angle grows", () => {
    const start = projectPoint(
      globeProjection({ view: "side", rotationDeg: 0, size: SIZE }),
      PIN_LON,
      PIN_LAT
    )
    const later = projectPoint(
      globeProjection({ view: "side", rotationDeg: 20, size: SIZE }),
      PIN_LON,
      PIN_LAT
    )
    expect(start).not.toBeNull()
    expect(later).not.toBeNull()
    expect(later!.x).toBeGreaterThan(start!.x)
  })

  it("spins counterclockwise from above the North Pole", () => {
    const start = projectPoint(
      globeProjection({ view: "north-pole", rotationDeg: 0, size: SIZE }),
      0,
      0
    )
    const later = projectPoint(
      globeProjection({ view: "north-pole", rotationDeg: 20, size: SIZE }),
      0,
      0
    )
    expect(start).not.toBeNull()
    expect(later).not.toBeNull()
    const startAngle = Math.atan2(start!.y - SIZE / 2, start!.x - SIZE / 2)
    const laterAngle = Math.atan2(later!.y - SIZE / 2, later!.x - SIZE / 2)
    let delta = laterAngle - startAngle
    if (delta > Math.PI) delta -= Math.PI * 2
    if (delta < -Math.PI) delta += Math.PI * 2
    expect(delta).toBeLessThan(0)
  })

  it("keeps the pin hour angle in step with the shared rotation", () => {
    expect(pinHourAngleDeg(0)).toBeGreaterThan(-90)
    expect(pinHourAngleDeg(0)).toBeLessThan(90)
    expect(Math.abs(pinHourAngleDeg(180))).toBeGreaterThan(90)
    expect(wrapSpinDeg(-20)).toBe(340)
  })

  it("counts noon only while the pin faces the camera near the Sun", () => {
    expect(pinIsNoon(0)).toBe(true)
    expect(pinIsNoon(10)).toBe(true)
    expect(pinIsNoon(345)).toBe(true)
    expect(pinFacesCamera("side", 335)).toBe(false)
    expect(pinIsNoon(335)).toBe(false)
    expect(pinIsNoon(40)).toBe(false)
    expect(pinIsNoon(130)).toBe(false)
  })
})
