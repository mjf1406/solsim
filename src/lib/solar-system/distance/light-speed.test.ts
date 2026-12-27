import { describe, expect, it } from "vite-plus/test"

import { LIGHT_SPEED_KM_PER_S } from "./distance-units"
import {
  DEFAULT_TRAVEL_PRESET_ID,
  findTravelSpeedPreset,
  formatTravelSpeed,
  lightSpeedMultiplierFromPreset,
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

  it("maps light presets to their multiple and leaves real craft unset", () => {
    expect(lightSpeedMultiplierFromPreset(findTravelSpeedPreset("c8"))).toBe(8)
    expect(lightSpeedMultiplierFromPreset(findTravelSpeedPreset("jet"))).toBe(
      null
    )
  })

  it("gives every speed its own ship slot", () => {
    const widths = new Set<number>()
    const ftlShips: Record<string, string> = {
      c2: "/assets/spacecraft/fleet/diver.svg",
      c4: "/assets/spacecraft/fleet/rocket.svg",
      c8: "/assets/spacecraft/fleet/ringship.svg",
      c16: "/assets/spacecraft/fleet/glider.svg",
      c32: "/assets/spacecraft/fleet/sailer.svg",
      c64: "/assets/spacecraft/fleet/scout.svg",
      c128: "/assets/spacecraft/fleet/freighter.svg",
    }
    for (const preset of TRAVEL_SPEED_PRESETS) {
      const fleetSrc = ftlShips[preset.id]
      if (fleetSrc) {
        expect(preset.craft.src).toBe(fleetSrc)
        expect(preset.craft.crop).toBeDefined()
        expect(preset.craft.crop?.canvasPx).toBe(512)
        expect(preset.craft.crop?.width).toBeGreaterThan(0)
        expect(preset.craft.crop?.height).toBeGreaterThan(0)
        expect(preset.craft.frontInsetPx).toBeGreaterThanOrEqual(0)
      } else {
        expect(preset.craft.src).toBe(`/assets/travel/${preset.id}.png`)
        expect(preset.craft.crop).toBeUndefined()
        expect(preset.craft.frontInsetPx).toBe(0)
      }
      expect(preset.craft.widthPx).toBeGreaterThan(0)
      expect(preset.craft.heightPx).toBeGreaterThan(0)
      widths.add(preset.craft.widthPx)
    }
    expect(widths.size).toBeGreaterThan(1)
    expect(findTravelSpeedPreset("c1").craft.heightPx).toBe(10)
    expect(findTravelSpeedPreset("c128").craft.widthPx).toBeGreaterThan(
      findTravelSpeedPreset("c1").craft.widthPx
    )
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

  it("formats travel speed in km/s and mi/s", () => {
    expect(formatTravelSpeed(0.25, "km")).toBe("0.25 km/s")
    expect(formatTravelSpeed(0.25, "mi")).toBe("0.16 mi/s")
    expect(formatTravelSpeed(17, "km")).toBe("17 km/s")
    expect(formatTravelSpeed(17, "mi")).toBe("10.6 mi/s")
    expect(formatTravelSpeed(LIGHT_SPEED_KM_PER_S, "km")).toBe("299,792 km/s")
    expect(formatTravelSpeed(LIGHT_SPEED_KM_PER_S, "mi")).toBe("186,282 mi/s")
  })
})
