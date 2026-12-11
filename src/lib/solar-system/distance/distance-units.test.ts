import { describe, expect, it } from "vite-plus/test"

import { distanceNumberFormatCacheSize, formatDistance } from "./distance-units"

describe("formatDistance", () => {
  it("reuses number formats instead of building one per call", () => {
    const before = distanceNumberFormatCacheSize()
    const first = formatDistance(1_234_567, "km")
    expect(formatDistance(1_234_567, "km")).toBe(first)
    for (let i = 0; i < 40; i++) {
      formatDistance(i * 10, "km")
      formatDistance(i * 10_000, "km")
      formatDistance((i + 1) / 100, "au")
    }
    expect(distanceNumberFormatCacheSize()).toBeGreaterThanOrEqual(before)
    expect(distanceNumberFormatCacheSize()).toBeLessThanOrEqual(before + 4)
  })
})
