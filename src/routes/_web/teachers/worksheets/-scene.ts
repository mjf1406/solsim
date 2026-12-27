import { catalogItemById } from "@/lib/export/catalog"
import type { ExportCatalogItem } from "@/lib/export/types"

import { sceneStateFromItem, type SceneState } from "../diagrams/-scene-state"
import type { WorksheetFigure } from "./-types"

export function worksheetCatalogItem(
  figure: WorksheetFigure
): ExportCatalogItem {
  const item = catalogItemById(figure.catalogId)
  if (!item) {
    throw new Error(`Missing diagram ${figure.catalogId}`)
  }
  return item
}

export function worksheetSceneState(figure: WorksheetFigure): SceneState {
  const state = sceneStateFromItem(worksheetCatalogItem(figure))
  const patch = figure.patch
  if (!patch) return state

  if (state.scene === "size") {
    return {
      ...state,
      layout: patch.sizeLayout ?? state.layout,
      labels: patch.sizeLabels ?? state.labels,
      filter: patch.sizeHideStar
        ? {
            ...state.filter,
            kindVisibility: {
              ...state.filter.kindVisibility,
              star: "hidden",
            },
          }
        : state.filter,
    }
  }
  if (state.scene === "sunlight-compare") {
    return {
      ...state,
      compact: patch.sunlightCompact ?? state.compact,
    }
  }
  if (state.scene === "moon-phases") {
    return {
      ...state,
      view: patch.moonView ?? state.view,
      skyView: patch.moonSkyView ?? state.skyView,
      showPhaseName: patch.moonShowPhaseName ?? state.showPhaseName,
      showLitPercent: patch.moonShowLitPercent ?? state.showLitPercent,
      showWaxingWaning: patch.moonShowWaxingWaning ?? state.showWaxingWaning,
    }
  }
  if (state.scene === "seasons") {
    return {
      ...state,
      labelRays: patch.seasonsLabelRays ?? state.labelRays,
    }
  }
  if (state.scene === "day-length") {
    return {
      ...state,
      playing: false,
      simTimeSec: patch.dayLengthSimTimeSec ?? state.simTimeSec,
    }
  }
  return state
}
