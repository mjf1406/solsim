import { isSizeBodyIdVisibleUnderFilter } from "@/lib/solar-system/body-type-display"
import { isDistanceRegionCanvasId } from "@/lib/solar-system/distance-regions"

import type { SolarSystemJson, SizePageModel } from "./-data"
import type { SizeBodyDisplayFilter } from "@/lib/solar-system/body-type-display"

/**
 * True when the body may be selected on the distance map.
 * The map uses a virtual camera, so distant bodies are not dropped for a
 * pixel-size layout limit. `pxPerKmDistance` and `insetLeftPx` stay in the
 * signature so existing callers keep compiling.
 */
export function isDistancePageBodySelectable(
  model: SizePageModel,
  _json: SolarSystemJson,
  filter: SizeBodyDisplayFilter,
  id: string | null,
  pxPerKmSize: number,
  _pxPerKmDistance: number,
  _insetLeftPx: number
): boolean {
  if (!id) return false
  if (isDistanceRegionCanvasId(id)) return true
  return isSizeBodyIdVisibleUnderFilter(model, filter, id, pxPerKmSize, 0)
}
