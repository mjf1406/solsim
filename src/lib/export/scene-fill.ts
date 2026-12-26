import type { ExportCatalogItem } from "./types"

export function sceneFillForItem(item: ExportCatalogItem): string | undefined {
  if (
    item.topic === "tilt" ||
    item.topic === "day-length" ||
    item.scene === "sunlight-compare" ||
    item.scene === "sunlight-angle"
  ) {
    return "#ffffff"
  }
  return undefined
}
