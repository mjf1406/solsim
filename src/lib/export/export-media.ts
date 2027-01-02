import type { MoonPhasesCanvasView } from "@/routes/_app/concepts/moon-phases/-components/moon-phases-canvas"

import type { SceneState } from "@/routes/_web/teachers/diagrams/-scene-state"
import type { ExportCatalogItem } from "./types"

export type ExportMediaCapabilities = {
  image: boolean
  video: boolean
}

const MOON_SPACE_VIEWS: MoonPhasesCanvasView[] = [
  "overview",
  "earth-closeup",
  "shape-teach",
  "direction-teach",
  "compare-shadow",
]

const MOON_VIEW_LABEL: Record<MoonPhasesCanvasView, string> = {
  overview: "Eight phases",
  orbit: "Orbit",
  space: "From above",
  "earth-closeup": "Earth close-up",
  "shape-teach": "Shapes",
  "direction-teach": "Waxing and waning",
  "compare-shadow": "Phase or shadow",
  place: "Place",
}

export function moonViewsForItem(
  item: ExportCatalogItem,
  currentView?: MoonPhasesCanvasView
): Array<{ id: MoonPhasesCanvasView; label: string }> {
  if (item.scene !== "moon-phases") return []
  const presetView =
    typeof item.preset?.view === "string"
      ? (item.preset.view as MoonPhasesCanvasView)
      : "overview"
  const allowed = item.id === "moon-space" ? MOON_SPACE_VIEWS : [presetView]
  const views = [...allowed]
  if (currentView && !views.includes(currentView)) views.push(currentView)
  return views.map((id) => ({ id, label: MOON_VIEW_LABEL[id] }))
}

function figureIsMoving(state: SceneState): boolean {
  if (state.scene === "distance") return state.travel
  if (state.scene === "orbits") return state.playing
  if (state.scene === "seasons") {
    return state.playing && !state.stationaryQuarters
  }
  if (state.scene === "moon-phases") {
    if (state.view === "direction-teach") return true
    if (state.view === "earth-closeup") return state.playing
    return state.playing && (state.view === "orbit" || state.view === "space")
  }
  if (state.scene === "day-length") return state.playing
  if (state.scene === "day-night") return state.spinning
  if (state.scene === "tilt-earth-axis") return state.spinning
  if (state.scene === "system") return state.playing
  return false
}

export function exportMediaCapabilities(
  item: ExportCatalogItem,
  state: SceneState
): ExportMediaCapabilities {
  if (
    item.scene === "art" ||
    state.scene === "art" ||
    item.scene === "worksheet-sun" ||
    state.scene === "worksheet-sun" ||
    item.scene === "solar-walk" ||
    state.scene === "solar-walk"
  ) {
    return { image: true, video: false }
  }

  if (state.scene === "moon-phases") {
    if (state.view === "place") return { image: true, video: false }
    if (state.view === "earth-closeup" || state.view === "direction-teach") {
      return { image: true, video: true }
    }
    if (item.kind === "animation") {
      return { image: true, video: figureIsMoving(state) }
    }
    return { image: true, video: false }
  }

  if (state.scene === "seasons" && state.stationaryQuarters) {
    return { image: true, video: false }
  }

  if (item.kind === "animation") {
    return { image: true, video: figureIsMoving(state) }
  }

  return { image: true, video: false }
}

export function figureMotionIsOff(
  item: ExportCatalogItem,
  state: SceneState
): boolean {
  return item.kind === "animation" && !figureIsMoving(state)
}
