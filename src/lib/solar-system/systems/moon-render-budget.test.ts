import { describe, expect, it } from "vite-plus/test"

import { heavierMoonGroup } from "./moon-render-budget"

describe("heavier moon group", () => {
  it("warns on the group with more moons", () => {
    expect(heavierMoonGroup(13, 10)).toBe("innerMoon")
    expect(heavierMoonGroup(4, 106)).toBe("outerMoon")
  })

  it("warns on neither group when the counts match", () => {
    expect(heavierMoonGroup(0, 0)).toBeNull()
    expect(heavierMoonGroup(8, 8)).toBeNull()
  })
})
