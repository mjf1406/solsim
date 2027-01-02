import { describe, expect, it } from "vite-plus/test"

import { nearMoonAlign, snapMoonDay } from "./moon-snap"

describe("moon snap", () => {
  it("accepts a near alignment, then lands on the exact day", () => {
    expect(nearMoonAlign(0.8, "new")).toBe(true)
    expect(nearMoonAlign(29.2, "new")).toBe(true)
    expect(nearMoonAlign(7.5, "new")).toBe(false)
    expect(snapMoonDay(0.8, "new")).toBe(0)
    expect(nearMoonAlign(14.2, "full")).toBe(true)
    expect(snapMoonDay(14.2, "full")).toBe(15)
  })
})
