import { describe, expect, it } from "vite-plus/test"

import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"

import { formatSymbolBarAu } from "./distance-symbol-bar"

describe("formatSymbolBarAu", () => {
  it("uses short Earth-step labels", () => {
    expect(formatSymbolBarAu(0)).toBe("0 AU")
    expect(formatSymbolBarAu(KM_PER_AU)).toBe("1 AU")
    expect(formatSymbolBarAu(5.2 * KM_PER_AU)).toBe("5.2 AU")
    expect(formatSymbolBarAu(30.07 * KM_PER_AU)).toBe("30.1 AU")
  })

  it("returns null for a missing distance", () => {
    expect(formatSymbolBarAu(Number.NaN)).toBeNull()
    expect(formatSymbolBarAu(-1)).toBeNull()
  })
})
