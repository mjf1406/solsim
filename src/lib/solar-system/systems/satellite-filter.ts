import type { KindRowVisibility } from "@/lib/solar-system/body-type-display"
import { isRenderableAtScale } from "@/lib/solar-system/body-type-display"

import {
  HOST_LOCAL_ID,
  satelliteLocalId,
  type PlanetarySystemModel,
  type SystemSatelliteCategory,
} from "./system-model"

export const SATELLITE_KIND_ORDER = [
  "host",
  "majorMoon",
  "innerMoon",
  "outerMoon",
  "artificial",
  "orbitalBand",
] as const

export type SatelliteKind = (typeof SATELLITE_KIND_ORDER)[number]

export type SatellitePresetId = "major" | "natural" | "all"

export type SatelliteDisplayFilter = {
  kindVisibility: Record<SatelliteKind, KindRowVisibility>
}

export const SATELLITE_KIND_LABEL: Record<SatelliteKind, string> = {
  host: "Host",
  majorMoon: "Major moons",
  innerMoon: "Inner moons",
  outerMoon: "Outer moons",
  artificial: "Artificial satellites",
  orbitalBand: "Orbital bands",
}

export const SATELLITE_PRESET_BUTTON_WIDTH_REF = "Natural"

const LABEL_ON_CANVAS = "On canvas"
const LABEL_MARKER_ONLY = "Marker only"
const LABEL_KIND_HIDDEN = "Kind hidden"
const LABEL_RING_SMALL = "Ring too small"

function allHidden(): Record<SatelliteKind, KindRowVisibility> {
  return {
    host: "hidden",
    majorMoon: "hidden",
    innerMoon: "hidden",
    outerMoon: "hidden",
    artificial: "hidden",
    orbitalBand: "hidden",
  }
}

export function applySatellitePreset(
  id: SatellitePresetId
): SatelliteDisplayFilter {
  const kindVisibility = allHidden()
  kindVisibility.host = "visible"
  kindVisibility.majorMoon = "visible"
  if (id === "natural" || id === "all") {
    kindVisibility.innerMoon = "visible"
    kindVisibility.outerMoon = "visible"
  }
  if (id === "all") {
    kindVisibility.artificial = "visible"
    kindVisibility.orbitalBand = "visible"
  }
  return { kindVisibility }
}

export function defaultSatelliteDisplayFilter(): SatelliteDisplayFilter {
  return applySatellitePreset("major")
}

function filtersEqual(
  a: SatelliteDisplayFilter,
  b: SatelliteDisplayFilter
): boolean {
  for (const kind of SATELLITE_KIND_ORDER) {
    if (a.kindVisibility[kind] !== b.kindVisibility[kind]) return false
  }
  return true
}

export function classifySatellitePreset(
  filter: SatelliteDisplayFilter
): SatellitePresetId | "custom" {
  for (const id of ["major", "natural", "all"] as const) {
    if (filtersEqual(filter, applySatellitePreset(id))) return id
  }
  return "custom"
}

export function cycleSatellitePreset(
  filter: SatelliteDisplayFilter
): SatelliteDisplayFilter {
  const preset = classifySatellitePreset(filter)
  if (preset === "major") return applySatellitePreset("natural")
  if (preset === "natural") return applySatellitePreset("all")
  return applySatellitePreset("major")
}

export function satellitePresetButtonLabel(
  filter: SatelliteDisplayFilter
): string {
  const preset = classifySatellitePreset(filter)
  if (preset === "custom") return "Custom"
  if (preset === "major") return "Major"
  if (preset === "natural") return "Natural"
  return "All"
}

export function kindIsVisible(
  filter: SatelliteDisplayFilter,
  kind: SatelliteKind
): boolean {
  return filter.kindVisibility[kind] === "visible"
}

export type SatelliteCanvasItem = {
  localId: string
  name: string
  kind: SatelliteKind
  onCanvas: boolean
  reasonLabel: string
}

function diskReason(
  visible: boolean,
  diameterKm: number | null,
  pxPerKmSize: number
): { onCanvas: boolean; reasonLabel: string } {
  if (!visible) return { onCanvas: false, reasonLabel: LABEL_KIND_HIDDEN }
  if (diameterKm == null) {
    return { onCanvas: true, reasonLabel: LABEL_MARKER_ONLY }
  }
  if (isRenderableAtScale(diameterKm, pxPerKmSize, 1)) {
    return { onCanvas: true, reasonLabel: LABEL_ON_CANVAS }
  }
  return { onCanvas: true, reasonLabel: LABEL_MARKER_ONLY }
}

export function satelliteCanvasItems(
  model: PlanetarySystemModel,
  filter: SatelliteDisplayFilter,
  pxPerKmSize: number,
  pxPerKmDistance: number
): SatelliteCanvasItem[] {
  const items: SatelliteCanvasItem[] = []
  const host = diskReason(
    kindIsVisible(filter, "host"),
    model.host.diameterKm,
    pxPerKmSize
  )
  items.push({
    localId: HOST_LOCAL_ID,
    name: model.host.name,
    kind: "host",
    ...host,
  })

  for (const satellite of model.satellites) {
    const kind = satellite.category satisfies SystemSatelliteCategory
    const row = diskReason(
      kindIsVisible(filter, kind),
      satellite.diameterKm,
      pxPerKmSize
    )
    items.push({
      localId: satelliteLocalId(satellite),
      name: satellite.name,
      kind,
      ...row,
    })
  }

  const bandsVisible = kindIsVisible(filter, "orbitalBand")
  for (const band of model.bands) {
    if (!bandsVisible) {
      items.push({
        localId: `band:${band.id}`,
        name: band.name,
        kind: "orbitalBand",
        onCanvas: false,
        reasonLabel: LABEL_KIND_HIDDEN,
      })
      continue
    }
    const ringPx = band.outerRadiusKm * pxPerKmDistance
    items.push({
      localId: `band:${band.id}`,
      name: band.name,
      kind: "orbitalBand",
      onCanvas: true,
      reasonLabel:
        Number.isFinite(ringPx) && ringPx >= 2
          ? LABEL_ON_CANVAS
          : LABEL_RING_SMALL,
    })
  }

  return items
}

export function statsBySatelliteKind(
  model: PlanetarySystemModel,
  filter: SatelliteDisplayFilter,
  pxPerKmSize: number,
  pxPerKmDistance: number
): Record<SatelliteKind, { total: number; renderable: number }> {
  const empty = (): Record<
    SatelliteKind,
    { total: number; renderable: number }
  > => ({
    host: { total: 0, renderable: 0 },
    majorMoon: { total: 0, renderable: 0 },
    innerMoon: { total: 0, renderable: 0 },
    outerMoon: { total: 0, renderable: 0 },
    artificial: { total: 0, renderable: 0 },
    orbitalBand: { total: 0, renderable: 0 },
  })
  const out = empty()
  for (const item of satelliteCanvasItems(
    model,
    filter,
    pxPerKmSize,
    pxPerKmDistance
  )) {
    const bucket = out[item.kind]
    bucket.total += 1
    if (item.onCanvas) bucket.renderable += 1
  }
  return out
}

export function visibleOrbitRadiiKm(
  model: PlanetarySystemModel,
  filter: SatelliteDisplayFilter
): number[] {
  const radii: number[] = []
  for (const satellite of model.satellites) {
    if (!kindIsVisible(filter, satellite.category)) continue
    radii.push(satellite.semiMajorAxisKm)
  }
  return radii
}
