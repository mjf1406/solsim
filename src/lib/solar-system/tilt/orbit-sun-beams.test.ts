import { describe, expect, it } from "vite-plus/test"

import { sandboxRayColor } from "./orbit-sun-beams"

describe("sandboxRayColor", () => {
  it("shifts color smoothly across tilts including polar night past 90° incidence", () => {
    expect(sandboxRayColor(0)).not.toBe(sandboxRayColor(30))
    expect(sandboxRayColor(30)).not.toBe(sandboxRayColor(60))
    expect(sandboxRayColor(100)).toContain("0.35")
  })
})
