import { describe, expect, it } from "vite-plus/test"

import {
  DIRECT_SUN_DEG,
  INDIRECT_SUN_DEG,
  INDIRECT_SUNLIGHT_FROM_DEG,
  STRAIGHT_DOWN_LIT_GROUND,
  SUNLIGHT_ANGLE_MAX_DEG,
  litGroundSize,
  sunlightAngleFromOffset,
} from "./sunlight-spread"

describe("litGroundSize", () => {
  it("starts at 100 when the light is straight down", () => {
    expect(litGroundSize(DIRECT_SUN_DEG)).toBe(STRAIGHT_DOWN_LIT_GROUND)
    expect(litGroundSize(0)).toBe(100)
  })

  it("grows as the light tilts, and indirect is bigger than direct", () => {
    const direct = litGroundSize(DIRECT_SUN_DEG)
    const indirect = litGroundSize(INDIRECT_SUN_DEG)
    expect(indirect).toBeGreaterThan(direct)
    expect(litGroundSize(30)).toBeGreaterThan(direct)
    expect(litGroundSize(60)).toBeGreaterThan(indirect)
    expect(litGroundSize(SUNLIGHT_ANGLE_MAX_DEG)).toBeGreaterThan(
      litGroundSize(60)
    )
  })

  it("treats angles from 20° up as indirect", () => {
    expect(INDIRECT_SUNLIGHT_FROM_DEG).toBe(20)
    expect(SUNLIGHT_ANGLE_MAX_DEG).toBe(75)
    expect(INDIRECT_SUN_DEG).toBeGreaterThanOrEqual(INDIRECT_SUNLIGHT_FROM_DEG)
  })
})

describe("sunlightAngleFromOffset", () => {
  it("reads straight down as 0 and a left lean as the matching tilt", () => {
    expect(sunlightAngleFromOffset(0, 100)).toBe(0)
    expect(sunlightAngleFromOffset(-20, 100)).toBe(0)
    expect(sunlightAngleFromOffset(100, 100)).toBe(45)
    expect(sunlightAngleFromOffset(100, 0)).toBe(SUNLIGHT_ANGLE_MAX_DEG)
  })

  it("clamps a steep left drag to the highest step-5 angle", () => {
    expect(sunlightAngleFromOffset(400, 20)).toBe(SUNLIGHT_ANGLE_MAX_DEG)
  })
})
