import { buildDayLengthModel } from "@/lib/solar-system/day-length/day-length-model"
import { fetchPlanetarySystemsCatalog } from "@/lib/solar-system/systems/system-catalog"
import { collectTiltBodies } from "@/lib/solar-system/tilt/tilt-model"
import {
  buildSizePageModel,
  fetchSciFiSizeCatalog,
  fetchSolarSystemJson,
} from "@/routes/_app/solar-system/size/-data"

import type { ExportData } from "./types"

export async function loadExportData(): Promise<ExportData> {
  const [json, sciFiCatalog, systemsCatalog] = await Promise.all([
    fetchSolarSystemJson(),
    fetchSciFiSizeCatalog(),
    fetchPlanetarySystemsCatalog(),
  ])
  return {
    json,
    sizeModel: buildSizePageModel(json, sciFiCatalog),
    tiltBodies: collectTiltBodies(json),
    dayLengthBodies: buildDayLengthModel(json).bodies,
    systemsCatalog,
  }
}
