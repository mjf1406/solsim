import { describe, expect, it } from "vite-plus/test"

import { anyOrbitInsideHostDisk, posesAtSimTime } from "./barycenter-math"
import { isTidallyLocked, rotationOmegaRadPerSimSec } from "./system-time"

describe("posesAtSimTime", () => {
  const moon = {
    id: "moon",
    semiMajorAxisKm: 100,
    eccentricity: 0,
    argPeriRad: 0,
    periodSec: 1000,
    rotationPeriodH: 1,
    tidalLocked: false,
    phaseRad: 0,
  }
  const craft = {
    id: "iss",
    semiMajorAxisKm: 20,
    eccentricity: 0,
    argPeriRad: 0,
    periodSec: 100,
    rotationPeriodH: null,
    tidalLocked: false,
    phaseRad: 0,
  }

  it("parks the host at the origin when barycenter mode is off", () => {
    const poses = posesAtSimTime({
      hostRotationPeriodH: 24,
      barycenterOffsetKm: 10,
      primarySatelliteId: "moon",
      barycenterEnabled: false,
      revolutionEnabled: false,
      rotationEnabled: false,
      orbitModel: "circle",
      simTimeSec: 0,
      satellites: [moon, craft],
    })
    expect(poses.hostXKm).toBe(0)
    expect(poses.hostYKm).toBe(0)
    expect(poses.wobbleRadiusKm).toBe(0)
    expect(poses.satellites.find((row) => row.id === "moon")).toMatchObject({
      xKm: 100,
      yKm: 0,
    })
    expect(poses.satellites.find((row) => row.id === "iss")).toMatchObject({
      xKm: 20,
      yKm: 0,
    })
  })

  it("wobbles the host opposite the primary moon and keeps spacecraft on the host", () => {
    const poses = posesAtSimTime({
      hostRotationPeriodH: 24,
      barycenterOffsetKm: 10,
      primarySatelliteId: "moon",
      barycenterEnabled: true,
      revolutionEnabled: false,
      rotationEnabled: false,
      orbitModel: "circle",
      simTimeSec: 0,
      satellites: [moon, craft],
    })
    expect(poses.hostXKm).toBeCloseTo(-10, 6)
    expect(poses.hostYKm).toBeCloseTo(0, 6)
    expect(poses.wobbleRadiusKm).toBe(10)
    const placedMoon = poses.satellites.find((row) => row.id === "moon")!
    const placedCraft = poses.satellites.find((row) => row.id === "iss")!
    expect(placedMoon.xKm).toBeCloseTo(90, 6)
    expect(placedCraft.xKm).toBeCloseTo(10, 6)
    expect(placedCraft.xKm - poses.hostXKm).toBeCloseTo(20, 6)
    expect(placedMoon.xKm - poses.hostXKm).toBeCloseTo(100, 6)
  })

  it("keeps a mutually locked host facing the primary moon", () => {
    const shared = {
      hostRotationPeriodH: 24,
      barycenterOffsetKm: 10,
      primarySatelliteId: "moon",
      barycenterEnabled: false,
      revolutionEnabled: true,
      rotationEnabled: true,
      orbitModel: "circle" as const,
      simTimeSec: 250,
      satellites: [moon],
    }
    const locked = posesAtSimTime({
      ...shared,
      hostLockedToSatelliteId: "moon",
    })
    const placed = locked.satellites.find((row) => row.id === "moon")!
    const aim = Math.atan2(
      placed.yKm - locked.hostYKm,
      placed.xKm - locked.hostXKm
    )
    expect(locked.hostSpinRad).toBeCloseTo(aim, 5)

    const free = posesAtSimTime(shared)
    expect(free.hostSpinRad).not.toBeCloseTo(aim, 1)

    const paused = posesAtSimTime({
      ...shared,
      hostLockedToSatelliteId: "moon",
      rotationEnabled: false,
    })
    expect(paused.hostSpinRad).toBe(0)
  })

  it("moves a prograde moon counterclockwise and a retrograde moon the other way", () => {
    const shared = {
      hostRotationPeriodH: 24,
      barycenterOffsetKm: 10,
      primarySatelliteId: "moon",
      barycenterEnabled: false,
      revolutionEnabled: true,
      rotationEnabled: false,
      orbitModel: "circle" as const,
      simTimeSec: 50,
    }
    const prograde = posesAtSimTime({
      ...shared,
      satellites: [moon],
    })
    const retrograde = posesAtSimTime({
      ...shared,
      satellites: [{ ...moon, retrograde: true }],
    })
    const progradeMoon = prograde.satellites.find((row) => row.id === "moon")!
    const retrogradeMoon = retrograde.satellites.find(
      (row) => row.id === "moon"
    )!
    expect(progradeMoon.yKm).toBeLessThan(0)
    expect(retrogradeMoon.yKm).toBeGreaterThan(0)
    expect(progradeMoon.xKm).toBeCloseTo(retrogradeMoon.xKm, 6)
  })

  it("flags a low orbit that sits inside an enlarged host disk", () => {
    expect(
      anyOrbitInsideHostDisk({
        hostRadiusKm: 6378,
        pxPerKmSize: 0.01,
        pxPerKmDistance: 0.001,
        orbitRadiiKm: [6786],
      })
    ).toBe(true)
    expect(
      anyOrbitInsideHostDisk({
        hostRadiusKm: 6378,
        pxPerKmSize: 0.001,
        pxPerKmDistance: 0.001,
        orbitRadiiKm: [6786],
      })
    ).toBe(false)
  })
})

describe("system time", () => {
  it("spins retrograde bodies the other way", () => {
    const prograde = rotationOmegaRadPerSimSec(24)
    const retrograde = rotationOmegaRadPerSimSec(-24)
    expect(prograde).toBeGreaterThan(0)
    expect(retrograde).toBeCloseTo(-prograde, 8)
  })

  it("treats a matching spin and orbit as tidally locked", () => {
    expect(isTidallyLocked(655.728, 27.322 * 86_400)).toBe(true)
    expect(isTidallyLocked(10, 27.322 * 86_400)).toBe(false)
    expect(isTidallyLocked(null, 1000)).toBe(false)
  })
})
