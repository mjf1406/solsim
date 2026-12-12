import { describe, expect, it } from "vite-plus/test"

import { keplerOrbitPath } from "./orbit-path-sample"

describe("keplerOrbitPath", () => {
  it("keeps the host at the focus and passes 90 degrees before a quarter of the period", () => {
    const path = keplerOrbitPath({
      semiMajorAxisKm: 100,
      eccentricity: 0.5,
      phaseRad: 0,
    })
    const peri = path.positionAtFractionKm(0)
    const apo = path.positionAtFractionKm(0.5)
    expect(Math.hypot(peri.xKm, peri.yKm)).toBeCloseTo(50, 4)
    expect(Math.hypot(apo.xKm, apo.yKm)).toBeCloseTo(150, 4)

    const quarter = path.positionAtFractionKm(0.25)
    const swept = Math.atan2(quarter.yKm, quarter.xKm)
    expect(swept).toBeGreaterThan(Math.PI / 2)
  })
})
