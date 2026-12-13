import { describe, expect, it } from "vite-plus/test"

import { dayLengthGridLayout } from "./day-length-grid-layout"

describe("dayLengthGridLayout", () => {
  it("picks the column count that makes eight worlds as large as possible", () => {
    expect(dayLengthGridLayout(8, 1200, 700)).toEqual({
      columns: 4,
      scroll: false,
    })
  })

  it("scrolls instead of shrinking pictures below 72px", () => {
    const layout = dayLengthGridLayout(40, 1000, 600)
    expect(layout).toEqual({ columns: 12, scroll: true })
    const gap = 8
    const cellWidth = (1000 - gap * (layout.columns - 1)) / layout.columns
    expect(cellWidth).toBeGreaterThanOrEqual(72)
  })
})
