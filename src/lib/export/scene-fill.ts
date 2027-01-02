import { LIGHT_EXPORT_BACKGROUND } from "./export-colors"
import type { ExportCatalogItem } from "./types"

export function sceneFillForItem(item: ExportCatalogItem): string | undefined {
  if (
    item.topic === "tilt" ||
    item.topic === "day-length" ||
    item.scene === "sunlight-compare" ||
    item.scene === "sunlight-angle" ||
    item.scene === "seasons-day-length" ||
    item.scene === "art" ||
    item.scene === "worksheet-sun" ||
    item.scene === "solar-walk"
  ) {
    return LIGHT_EXPORT_BACKGROUND
  }
  return undefined
}
