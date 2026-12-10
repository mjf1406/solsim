import { describe, expect, it } from "vite-plus/test"

import { LIGHT_SPEED_KM_PER_S } from "./distance-units"
import {
  DEFAULT_TRAVEL_PRESET_ID,
  findTravelSpeedPreset,
  TRAVEL_SPEED_PRESETS,
  travelParticleIntensity,
  travelParticleSpeedPxPerSec,
  travelStreakLengthPx,
} from "./light-speed"

describe("travel speed presets", () => {
  it("starts at 1× light and includes real spacecraft", () => {
    const fallback = findTravelSpeedPreset(null)
    expect(fallback.id).toBe(DEFAULT_TRAVEL_PRESET_ID)
    expect(fallback.kmPerSecond).toBeCloseTo(LIGHT_SPEED_KM_PER_S, 3)
    expect(fallback.fasterThanLight).toBe(false)
    expect(TRAVEL_SPEED_PRESETS.map((preset) => preset.id)).toEqual(
      expect.arrayContaining(["jet", "voyager", "parker", "c1", "c128"])
    )
    const parker = findTravelSpeedPreset("parker")
    expect(parker.kmPerSecond).toBe(192)
    expect(findTravelSpeedPreset("c2").fasterThanLight).toBe(true)
  })

  it("keeps spacecraft streaks quieter than light", () => {
    const jet = findTravelSpeedPreset("jet").kmPerSecond
    const light = findTravelSpeedPreset("c1").kmPerSecond
    const fast = findTravelSpeedPreset("c128").kmPerSecond
    expect(travelParticleIntensity(jet)).toBeLessThan(
      travelParticleIntensity(light)
    )
    expect(travelStreakLengthPx(jet)).toBeLessThan(travelStreakLengthPx(light))
    expect(travelParticleSpeedPxPerSec(light)).toBeLessThan(
      travelParticleSpeedPxPerSec(fast)
    )
    expect(travelStreakLengthPx(fast)).toBeLessThanOrEqual(220)
  })
})
