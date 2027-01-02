import { describe, expect, it } from "vite-plus/test"

import { sheetWidthPx, worksheetPreviewScale } from "./worksheet-preview"
import {
  defaultWorksheetSheetSize,
  worksheetPageSizeCss,
} from "./worksheet-print"

describe("worksheet preview scale", () => {
  it("shrinks a landscape sheet to the window width", () => {
    const a3LandscapePx = sheetWidthPx(420)
    expect(worksheetPreviewScale(1100, a3LandscapePx)).toBeLessThan(1)
    expect(
      worksheetPreviewScale(1100, a3LandscapePx) * a3LandscapePx
    ).toBeLessThanOrEqual(1100)
  })

  it("keeps the sheet at full size when the window is wide enough", () => {
    expect(worksheetPreviewScale(1900, sheetWidthPx(420))).toBe(1)
  })
})

describe("worksheet print page size", () => {
  it("prints the distance sheet on landscape A3 or tabloid", () => {
    expect(worksheetPageSizeCss("a3", 420, 297)).toBe(
      "@page { size: A3 landscape; margin: 0; }"
    )
    expect(worksheetPageSizeCss("tabloid", 17 * 25.4, 11 * 25.4)).toBe(
      "@page { size: ledger landscape; margin: 0; }"
    )
  })

  it("defaults A3 and tabloid to landscape when no size is passed", () => {
    const a3 = defaultWorksheetSheetSize("a3")
    const tabloid = defaultWorksheetSheetSize("tabloid")
    expect(a3.widthMm).toBeGreaterThan(a3.heightMm)
    expect(tabloid.widthMm).toBeGreaterThan(tabloid.heightMm)
  })

  it("keeps the topic worksheets in portrait", () => {
    expect(worksheetPageSizeCss("letter", 215.9, 279.4)).toBe(
      "@page { size: letter portrait; margin: 0; }"
    )
    expect(worksheetPageSizeCss("a4", 210, 297)).toBe(
      "@page { size: A4 portrait; margin: 0; }"
    )
  })
})
