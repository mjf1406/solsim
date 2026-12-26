import { describe, expect, it } from "vite-plus/test"

import {
  hemispheresForSkyView,
  moonSkyViewButtonLabel,
  moonSkyViewFooter,
  moonSkyViewFromParam,
  parseMoonSkyViewParam,
} from "./moon-sky-view"

describe("parseMoonSkyViewParam", () => {
  it("keeps north and south and treats everything else as omitted", () => {
    expect(parseMoonSkyViewParam("north")).toBe("north")
    expect(parseMoonSkyViewParam("south")).toBe("south")
    expect(parseMoonSkyViewParam("both")).toBeUndefined()
    expect(parseMoonSkyViewParam("west")).toBeUndefined()
    expect(parseMoonSkyViewParam(undefined)).toBeUndefined()
  })
})

describe("moonSkyViewFromParam", () => {
  it("defaults to both when the URL omits a hemisphere", () => {
    expect(moonSkyViewFromParam(undefined)).toBe("both")
    expect(moonSkyViewFromParam("north")).toBe("north")
    expect(moonSkyViewFromParam("south")).toBe("south")
  })
})

describe("hemispheresForSkyView", () => {
  it("lists both skies, or the one selected sky", () => {
    expect(hemispheresForSkyView("both")).toEqual(["north", "south"])
    expect(hemispheresForSkyView("north")).toEqual(["north"])
    expect(hemispheresForSkyView("south")).toEqual(["south"])
  })
})

describe("moonSkyViewButtonLabel", () => {
  it("uses hemisphere jargon on the view buttons", () => {
    expect(moonSkyViewButtonLabel("both")).toBe("Both")
    expect(moonSkyViewButtonLabel("north")).toBe("Northern Hemisphere")
    expect(moonSkyViewButtonLabel("south")).toBe("Southern Hemisphere")
    expect(moonSkyViewButtonLabel("north", true)).toBe("North")
    expect(moonSkyViewButtonLabel("south", true)).toBe("South")
    expect(moonSkyViewButtonLabel("both", true)).toBe("Both")
  })
})

describe("moonSkyViewFooter", () => {
  it("names the sky or skies on screen", () => {
    expect(moonSkyViewFooter("both")).toBe(
      "Views from the Northern and Southern Hemispheres"
    )
    expect(moonSkyViewFooter("north")).toBe("View from the Northern Hemisphere")
    expect(moonSkyViewFooter("south")).toBe("View from the Southern Hemisphere")
  })
})
