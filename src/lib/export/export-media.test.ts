import { describe, expect, it } from "vite-plus/test"

import { catalogItemById } from "./catalog"
import { exportMediaCapabilities, moonViewsForItem } from "./export-media"
import { sceneStateFromItem } from "@/routes/_web/teachers/diagrams/-scene-state"

function item(id: string) {
  const found = catalogItemById(id)
  if (!found) throw new Error(`Missing catalog item ${id}`)
  return found
}

describe("moonViewsForItem", () => {
  it("keeps moon-space on teaching views without from above, orbit, or place", () => {
    const views = moonViewsForItem(item("moon-space")).map((view) => view.id)
    expect(views).toEqual([
      "overview",
      "earth-closeup",
      "shape-teach",
      "direction-teach",
      "compare-shadow",
    ])
  })

  it("locks other moon items to their own view", () => {
    expect(
      moonViewsForItem(item("moon-phase-full")).map((view) => view.id)
    ).toEqual(["orbit"])
    expect(moonViewsForItem(item("moon-place")).map((view) => view.id)).toEqual(
      ["place"]
    )
  })
})

describe("exportMediaCapabilities", () => {
  it("keeps size stills image-only", () => {
    const catalogItem = item("size-default")
    expect(
      exportMediaCapabilities(catalogItem, sceneStateFromItem(catalogItem))
    ).toEqual({ image: true, video: false })
  })

  it("offers video for earth close-up and waxing stills", () => {
    const closeup = item("moon-space")
    const base = sceneStateFromItem(closeup)
    if (base.scene !== "moon-phases") throw new Error("expected moon")
    expect(
      exportMediaCapabilities(closeup, {
        ...base,
        view: "earth-closeup",
        playing: true,
      }).video
    ).toBe(true)
  })

  it("treats a paused animation as image-only", () => {
    const catalogItem = item("orbits-motion")
    const state = sceneStateFromItem(catalogItem)
    if (state.scene !== "orbits") throw new Error("expected orbits")
    expect(
      exportMediaCapabilities(catalogItem, { ...state, playing: false })
    ).toEqual({ image: true, video: false })
  })

  it("treats Earth's seasons with four seasons as image-only", () => {
    const catalogItem = item("seasons-year")
    const state = sceneStateFromItem(catalogItem)
    if (state.scene !== "seasons") throw new Error("expected seasons")
    expect(
      exportMediaCapabilities(catalogItem, {
        ...state,
        stationaryQuarters: true,
      })
    ).toEqual({ image: true, video: false })
  })
})
