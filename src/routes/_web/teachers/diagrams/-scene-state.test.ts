import { describe, expect, it } from "vite-plus/test"

import { EXPORT_CATALOG, catalogItemById } from "@/lib/export/catalog"
import { applyBodyTypePreset } from "@/lib/solar-system/body-type-display"
import { applySatellitePreset } from "@/lib/solar-system/systems/satellite-filter"
import { DIRECT_SUN_DEG } from "@/lib/solar-system/tilt/sunlight-spread"

import {
  parseDiagramEditorSearch,
  sceneStateFromItem,
  sceneStateFromSearch,
  serializeDiagramEditorSearch,
} from "./-scene-state"

function item(id: string) {
  const found = catalogItemById(id)
  if (!found) throw new Error(`Missing catalog item ${id}`)
  return found
}

describe("sceneStateFromItem", () => {
  it("maps size defaults", () => {
    const state = sceneStateFromItem(item("size-default"))
    expect(state.scene).toBe("size")
    if (state.scene !== "size") return
    expect(state.layout).toBe("orbit")
    expect(state.labels).toBe("on")
    expect(state.filter).toEqual(applyBodyTypePreset("planets"))
  })

  it("reads distance story and travel presets", () => {
    const still = sceneStateFromItem(item("distance-default"))
    expect(still.scene).toBe("distance")
    if (still.scene !== "distance") return
    expect(still.storyOn).toBe(false)
    expect(still.travel).toBe(false)
    expect(still.travelPresetId).toBe("c8")

    const travel = sceneStateFromItem(item("distance-travel"))
    expect(travel.scene).toBe("distance")
    if (travel.scene !== "distance") return
    expect(travel.travel).toBe(true)
  })

  it("maps the zero-tilt lesson figure", () => {
    const state = sceneStateFromItem(item("seasons-zero-tilt"))
    expect(state.scene).toBe("seasons")
    if (state.scene !== "seasons") return
    expect(state.omitSun).toBe(true)
    expect(state.hideNight).toBe(true)
    expect(state.tiltDeg).toBe(0)
    expect(state.spreadRays).toBe(true)
  })

  it("honors the seasons year orbit preset", () => {
    const state = sceneStateFromItem(item("seasons-year"))
    expect(state.scene).toBe("seasons")
    if (state.scene !== "seasons") return
    expect(state.playing).toBe(true)
    expect(state.stationaryQuarters).toBe(false)
    expect(state.showSeasonLabels).toBe(true)
  })

  it("keeps moon phase view and day from the catalog", () => {
    const state = sceneStateFromItem(item("moon-phase-full"))
    expect(state.scene).toBe("moon-phases")
    if (state.scene !== "moon-phases") return
    expect(state.view).toBe("orbit")
    expect(state.day).toBe(15)
  })

  it("defaults sunlight angle to direct sun", () => {
    const state = sceneStateFromItem(item("seasons-sunlight-angle"))
    expect(state.scene).toBe("sunlight-angle")
    if (state.scene !== "sunlight-angle") return
    expect(state.angleDeg).toBe(DIRECT_SUN_DEG)
    expect(state.showChrome).toBe(false)
  })

  it("defaults the seasons daylight figure to June", () => {
    const state = sceneStateFromItem(item("seasons-day-length"))
    expect(state.scene).toBe("seasons-day-length")
    if (state.scene !== "seasons-day-length") return
    expect(state.preset).toBe("june")
  })

  it("maps system slug and major moons", () => {
    const state = sceneStateFromItem(item("system-earth"))
    expect(state.scene).toBe("system")
    if (state.scene !== "system") return
    expect(state.slug).toBe("earth")
    expect(state.filter).toEqual(applySatellitePreset("major"))
  })
})

describe("diagram editor search", () => {
  it("roundtrips customized size state and omits defaults", () => {
    const catalogItem = item("size-default")
    const defaults = sceneStateFromItem(catalogItem)
    expect(serializeDiagramEditorSearch(catalogItem, defaults)).toEqual({})

    const customized = sceneStateFromSearch(catalogItem, {
      layout: "stack",
      labels: "off",
      preset: "planetsAndMoons",
    })
    const search = serializeDiagramEditorSearch(catalogItem, customized)
    expect(search.layout).toBe("stack")
    expect(search.labels).toBe("off")
    expect(search.preset).toBe("planetsAndMoons")

    const restored = sceneStateFromSearch(
      catalogItem,
      parseDiagramEditorSearch(search)
    )
    expect(restored).toEqual(customized)
  })

  it("roundtrips sunlight angle", () => {
    const catalogItem = item("seasons-sunlight-angle")
    const customized = sceneStateFromSearch(catalogItem, { angle: 55 })
    const search = serializeDiagramEditorSearch(catalogItem, customized)
    expect(search.angle).toBe(55)
    expect(
      sceneStateFromSearch(catalogItem, parseDiagramEditorSearch(search))
    ).toEqual(customized)
  })

  it("roundtrips the seasons daylight preset", () => {
    const catalogItem = item("seasons-day-length")
    const customized = sceneStateFromSearch(catalogItem, {
      daylight: "december",
    })
    const search = serializeDiagramEditorSearch(catalogItem, customized)
    expect(search.daylight).toBe("december")
    expect(
      sceneStateFromSearch(catalogItem, parseDiagramEditorSearch(search))
    ).toEqual(customized)
  })
})

describe("EXPORT_CATALOG customization", () => {
  it("marks every scene item customizable and leaves art download-only", () => {
    for (const catalogItem of EXPORT_CATALOG) {
      if (
        catalogItem.scene === "art" ||
        catalogItem.scene === "worksheet-sun" ||
        catalogItem.scene === "solar-walk"
      ) {
        expect(catalogItem.customizable).toBe(false)
      } else {
        expect(catalogItem.customizable).toBe(true)
      }
    }
  })
})
