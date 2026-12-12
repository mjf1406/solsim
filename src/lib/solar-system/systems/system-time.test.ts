import { describe, expect, it } from "vite-plus/test"

import { dayLengthSpeed } from "./system-time"

describe("dayLengthSpeed", () => {
  it("picks a clock so one spin takes about 6 to 30 seconds", () => {
    const cases: Array<[number, number, string]> = [
      [9.925, 3, "1 hr/s"],
      [23.934, 3, "1 hr/s"],
      [3.915, 2, "10 min/s"],
      [1407.5, 6, "1 wk/s"],
      [-5832.6, 7, "1 mo/s"],
      [-153.3, 5, "1 day/s"],
    ]
    for (const [hours, index, label] of cases) {
      const speed = dayLengthSpeed(hours)
      expect(speed?.index, String(hours)).toBe(index)
      expect(speed?.label, String(hours)).toBe(label)
      expect(speed?.wallSeconds, String(hours)).toBeGreaterThan(5)
      expect(speed?.wallSeconds, String(hours)).toBeLessThan(30)
    }
  })

  it("keeps real time off the sped-up day clock", () => {
    expect(dayLengthSpeed(23.934)?.index).not.toBe(0)
    expect(dayLengthSpeed(3.915)?.label).not.toBe("Real time")
  })

  it("returns null when the body has no spin", () => {
    expect(dayLengthSpeed(null)).toBeNull()
    expect(dayLengthSpeed(0)).toBeNull()
  })
})
