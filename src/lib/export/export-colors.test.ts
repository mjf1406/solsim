import { describe, expect, it } from "vite-plus/test"

import { catalogItemById } from "./catalog"
import {
  defaultExportTheme,
  symbolShouldInvert,
  tokensForTheme,
} from "./export-colors"

describe("export colors", () => {
  it("uses dark theme for size and light theme for tilt", () => {
    expect(defaultExportTheme(catalogItemById("size-default")!)).toBe("dark")
    expect(defaultExportTheme(catalogItemById("tilt-default")!)).toBe("light")
  })

  it("maps theme to fill and font tokens", () => {
    expect(tokensForTheme("dark")).toMatchObject({
      fontColor: "#ffffff",
      backgroundColor: "#020617",
    })
    expect(tokensForTheme("light")).toMatchObject({
      fontColor: "#0f172a",
      backgroundColor: "#ffffff",
    })
  })

  it("inverts symbols on a dark theme, including with no background", () => {
    expect(
      symbolShouldInvert({
        theme: "dark",
        background: true,
        darkTheme: false,
      })
    ).toBe(true)
    expect(
      symbolShouldInvert({
        theme: "light",
        background: true,
        darkTheme: true,
      })
    ).toBe(false)
    expect(
      symbolShouldInvert({
        theme: "dark",
        background: false,
        darkTheme: false,
      })
    ).toBe(true)
  })
})
