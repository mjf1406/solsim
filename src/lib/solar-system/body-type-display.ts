import {
  isBodyBeyondDistanceRenderLimit,
  type DistanceInclusionContext,
} from "@/lib/solar-system/distance-render-limit"
import {
  collectSizeCanvasBodies,
  type SizeBodyKind,
  type SizeCanvasBody,
  type SizePageModel,
} from "@/routes/_app/solar-system/size/-data"

export type { DistanceInclusionContext }

export const SIZE_BODY_KIND_ORDER: SizeBodyKind[] = [
  "star",
  "planet",
  "moon",
  "dwarf",
  "asteroid",
  "comet",
  "scifi",
]

export type KindRowVisibility = "visible" | "hidden"

export type MoonParentPolicy = "any" | "planetsOnly"

export type SizeBodyDisplayFilter = {
  kindVisibility: Record<SizeBodyKind, KindRowVisibility>
  moonParentPolicy: MoonParentPolicy
}

export type BodyTypePresetId = "planets" | "planetsAndMoons" | "auto"

/** Horizons-backed kinds visible; Sci-fi stays hidden until the user enables it. */
const horizonsKindsVisible = (): Record<SizeBodyKind, KindRowVisibility> => ({
  star: "visible",
  planet: "visible",
  moon: "visible",
  dwarf: "visible",
  asteroid: "visible",
  comet: "visible",
  scifi: "hidden",
})

export function defaultSizeBodyDisplayFilter(): SizeBodyDisplayFilter {
  return {
    kindVisibility: horizonsKindsVisible(),
    moonParentPolicy: "any",
  }
}

export function applyBodyTypePreset(
  id: BodyTypePresetId
): SizeBodyDisplayFilter {
  switch (id) {
    case "planets":
      return {
        kindVisibility: {
          star: "visible",
          planet: "visible",
          moon: "hidden",
          dwarf: "hidden",
          asteroid: "hidden",
          comet: "hidden",
          scifi: "hidden",
        },
        moonParentPolicy: "any",
      }
    case "planetsAndMoons":
      return {
        kindVisibility: {
          star: "visible",
          planet: "visible",
          moon: "visible",
          dwarf: "hidden",
          asteroid: "hidden",
          comet: "hidden",
          scifi: "hidden",
        },
        moonParentPolicy: "planetsOnly",
      }
    case "auto":
      return {
        kindVisibility: horizonsKindsVisible(),
        moonParentPolicy: "any",
      }
  }
}

function filtersEqual(
  a: SizeBodyDisplayFilter,
  b: SizeBodyDisplayFilter
): boolean {
  if (a.moonParentPolicy !== b.moonParentPolicy) return false
  for (const k of SIZE_BODY_KIND_ORDER) {
    if (a.kindVisibility[k] !== b.kindVisibility[k]) return false
  }
  return true
}

export function classifyBodyTypePreset(
  filter: SizeBodyDisplayFilter
): BodyTypePresetId | "custom" {
  for (const id of [
    "planets",
    "planetsAndMoons",
    "auto",
  ] as const satisfies readonly BodyTypePresetId[]) {
    if (filtersEqual(filter, applyBodyTypePreset(id))) return id
  }
  return "custom"
}

export function cycleBodyTypePreset(
  filter: SizeBodyDisplayFilter
): SizeBodyDisplayFilter {
  const p = classifyBodyTypePreset(filter)
  if (p === "planets") return applyBodyTypePreset("planetsAndMoons")
  if (p === "planetsAndMoons") return applyBodyTypePreset("auto")
  if (p === "auto") return applyBodyTypePreset("planets")
  return applyBodyTypePreset("planets")
}

export function presetCycleButtonLabel(filter: SizeBodyDisplayFilter): string {
  const p = classifyBodyTypePreset(filter)
  if (p === "custom") return "Custom"
  if (p === "planets") return "Planets"
  if (p === "planetsAndMoons") return "Planets+"
  return "Auto"
}

/** Widest preset / custom label for fixed-width cycle button layout. */
export const BODY_TYPE_PRESET_BUTTON_WIDTH_REF = "Planets+"

/**
 * True when the body's on-screen diameter is at least `minPx` CSS pixels at the
 * given map scale (`diameterKm * pxPerKm`).
 */
export function isRenderableAtScale(
  diameterKm: number,
  pxPerKm: number,
  minPx: number
): boolean {
  if (
    !(pxPerKm > 0) ||
    !Number.isFinite(diameterKm) ||
    !Number.isFinite(pxPerKm) ||
    !Number.isFinite(minPx)
  ) {
    return false
  }
  return diameterKm * pxPerKm >= minPx
}

/** Moon parent `parentPlanetId` is a catalog host id; resolve kind without conflating other bodies that reuse the same id string. */
export function hostKindForMoonParentCatalogId(
  bodies: SizeCanvasBody[],
  parentCatalogId: string
): SizeBodyKind | undefined {
  return hostKindByCatalogId(bodies).get(parentCatalogId)
}

function hostKindByCatalogId(
  bodies: readonly SizeCanvasBody[]
): Map<string, SizeBodyKind> {
  const hosts = new Map<string, SizeBodyKind>()
  for (const body of bodies) {
    if (body.kind === "planet" || body.kind === "dwarf") {
      hosts.set(body.row.id, body.kind)
    }
  }
  return hosts
}

export function statsByKindForModel(
  model: SizePageModel,
  minPx: number,
  pxPerKm: number
): Record<SizeBodyKind, { total: number; renderable: number }> {
  const bodies = collectSizeCanvasBodies(model)
  const empty = (): Record<
    SizeBodyKind,
    { total: number; renderable: number }
  > => ({
    star: { total: 0, renderable: 0 },
    planet: { total: 0, renderable: 0 },
    moon: { total: 0, renderable: 0 },
    dwarf: { total: 0, renderable: 0 },
    asteroid: { total: 0, renderable: 0 },
    comet: { total: 0, renderable: 0 },
    scifi: { total: 0, renderable: 0 },
  })
  const out = empty()
  for (const b of bodies) {
    const s = out[b.kind]
    s.total += 1
    if (isRenderableAtScale(b.row.diameterKm, pxPerKm, minPx)) {
      s.renderable += 1
    }
  }
  return out
}

export function bodyPassesDisplayFilter(
  body: SizeCanvasBody,
  filter: SizeBodyDisplayFilter,
  bodies: SizeCanvasBody[],
  pxPerKm: number,
  minPx: number
): boolean {
  return bodyPassesDisplayFilterWithHosts(
    body,
    filter,
    hostKindByCatalogId(bodies),
    pxPerKm,
    minPx
  )
}

/**
 * Filter that can draw `body`: its kind is visible, and a dwarf-planet moon
 * also turns dwarf planets on (they stay hidden under Planets and Planets+).
 * Returns the same object when nothing needs to change.
 */
export function ensureBodyVisibleInFilter(
  filter: SizeBodyDisplayFilter,
  body: SizeCanvasBody,
  allBodies: readonly SizeCanvasBody[]
): SizeBodyDisplayFilter {
  const kindHidden = filter.kindVisibility[body.kind] === "hidden"
  const parentKind =
    body.kind === "moon" && body.parentPlanetId
      ? hostKindByCatalogId(allBodies).get(body.parentPlanetId)
      : undefined
  const dwarfHidden =
    parentKind === "dwarf" && filter.kindVisibility.dwarf === "hidden"
  if (!kindHidden && !dwarfHidden) return filter
  return {
    ...filter,
    kindVisibility: {
      ...filter.kindVisibility,
      [body.kind]: "visible",
      ...(dwarfHidden ? { dwarf: "visible" as const } : {}),
    },
  }
}

function bodyPassesDisplayFilterWithHosts(
  body: SizeCanvasBody,
  filter: SizeBodyDisplayFilter,
  hosts: Map<string, SizeBodyKind>,
  pxPerKm: number,
  minPx: number
): boolean {
  if (filter.kindVisibility[body.kind] === "hidden") return false
  if (!isRenderableAtScale(body.row.diameterKm, pxPerKm, minPx)) return false
  if (body.kind === "moon" && body.parentPlanetId) {
    const parentKind = hosts.get(body.parentPlanetId)
    if (parentKind === "dwarf" && filter.kindVisibility.dwarf === "hidden") {
      return false
    }
  }
  if (
    body.kind === "moon" &&
    body.parentPlanetId &&
    filter.moonParentPolicy === "planetsOnly"
  ) {
    const parentKind = hosts.get(body.parentPlanetId)
    if (parentKind !== "planet") {
      if (parentKind === "dwarf" && filter.kindVisibility.dwarf === "visible") {
        return true
      }
      return false
    }
  }
  return true
}

export type BodyCanvasInclusion = {
  onCanvas: boolean
  /** When `onCanvas` is true, a short positive label; when false, why it is not drawn. */
  reasonLabel: string
}

const LABEL_ON_CANVAS = "On canvas"
const LABEL_KIND_HIDDEN = "Kind hidden"
const LABEL_UNDER_MIN_PX = "Under 1 px at this scale"
const LABEL_MOON_PARENT_DWARF_DISABLED = "Dwarf planets disabled"
const LABEL_MOON_PARENT_PLANETS_ONLY = "Major-planet moons only"
/** Shown in body-types sidebar on `/distance` when scale exceeds browser layout limits. */
export const LABEL_BEYOND_DISTANCE_RENDER_LIMIT =
  "Beyond render limit at this scale"

/**
 * Same inclusion rules as {@link bodyPassesDisplayFilter} / the size canvas, with a
 * short label for UI (first failing check wins).
 */
export function bodyCanvasInclusion(
  body: SizeCanvasBody,
  filter: SizeBodyDisplayFilter,
  bodies: SizeCanvasBody[],
  pxPerKm: number,
  minPx: number,
  distanceContext?: DistanceInclusionContext
): BodyCanvasInclusion {
  return bodyCanvasInclusionWithHosts(
    body,
    filter,
    hostKindByCatalogId(bodies),
    pxPerKm,
    minPx,
    distanceContext
  )
}

function bodyCanvasInclusionWithHosts(
  body: SizeCanvasBody,
  filter: SizeBodyDisplayFilter,
  hosts: Map<string, SizeBodyKind>,
  pxPerKm: number,
  minPx: number,
  distanceContext?: DistanceInclusionContext
): BodyCanvasInclusion {
  if (filter.kindVisibility[body.kind] === "hidden") {
    return { onCanvas: false, reasonLabel: LABEL_KIND_HIDDEN }
  }
  if (!isRenderableAtScale(body.row.diameterKm, pxPerKm, minPx)) {
    return { onCanvas: false, reasonLabel: LABEL_UNDER_MIN_PX }
  }
  if (body.kind === "moon" && body.parentPlanetId) {
    const parentKind = hosts.get(body.parentPlanetId)
    if (parentKind === "dwarf" && filter.kindVisibility.dwarf === "hidden") {
      return { onCanvas: false, reasonLabel: LABEL_MOON_PARENT_DWARF_DISABLED }
    }
  }
  if (
    body.kind === "moon" &&
    body.parentPlanetId &&
    filter.moonParentPolicy === "planetsOnly"
  ) {
    const parentKind = hosts.get(body.parentPlanetId)
    if (parentKind !== "planet") {
      if (parentKind === "dwarf" && filter.kindVisibility.dwarf === "visible") {
        return { onCanvas: true, reasonLabel: LABEL_ON_CANVAS }
      }
      return { onCanvas: false, reasonLabel: LABEL_MOON_PARENT_PLANETS_ONLY }
    }
  }
  if (distanceContext) {
    const db =
      distanceContext.bodies.find((d) => d.canvasId === body.canvasId) ??
      distanceContext.bodies.find((d) => d.row.id === body.row.id)
    if (
      db &&
      isBodyBeyondDistanceRenderLimit(
        db,
        distanceContext.bodies,
        distanceContext.pxPerKmDistance,
        distanceContext.insetLeftPx
      )
    ) {
      return {
        onCanvas: false,
        reasonLabel: LABEL_BEYOND_DISTANCE_RENDER_LIMIT,
      }
    }
  }
  return { onCanvas: true, reasonLabel: LABEL_ON_CANVAS }
}

function bodyEligibleUnderFilterIgnoringScale(
  body: SizeCanvasBody,
  filter: SizeBodyDisplayFilter,
  hosts: Map<string, SizeBodyKind>
): boolean {
  if (filter.kindVisibility[body.kind] === "hidden") return false
  if (body.kind === "moon" && body.parentPlanetId) {
    const parentKind = hosts.get(body.parentPlanetId)
    if (parentKind === "dwarf" && filter.kindVisibility.dwarf === "hidden") {
      return false
    }
    if (filter.moonParentPolicy === "planetsOnly" && parentKind !== "planet") {
      if (parentKind === "dwarf" && filter.kindVisibility.dwarf === "visible") {
        return true
      }
      return false
    }
  }
  return true
}

export function statsByKindForModelUnderFilter(
  model: SizePageModel,
  filter: SizeBodyDisplayFilter,
  minPx: number,
  pxPerKm: number
): Record<SizeBodyKind, { total: number; renderable: number }> {
  const bodies = collectSizeCanvasBodies(model)
  const hosts = hostKindByCatalogId(bodies)
  const empty = (): Record<
    SizeBodyKind,
    { total: number; renderable: number }
  > => ({
    star: { total: 0, renderable: 0 },
    planet: { total: 0, renderable: 0 },
    moon: { total: 0, renderable: 0 },
    dwarf: { total: 0, renderable: 0 },
    asteroid: { total: 0, renderable: 0 },
    comet: { total: 0, renderable: 0 },
    scifi: { total: 0, renderable: 0 },
  })
  const out = empty()
  for (const b of bodies) {
    if (!bodyEligibleUnderFilterIgnoringScale(b, filter, hosts)) continue
    const s = out[b.kind]
    s.total += 1
    if (isRenderableAtScale(b.row.diameterKm, pxPerKm, minPx)) {
      s.renderable += 1
    }
  }
  return out
}

export function filterSizeCanvasBodiesForDisplay(
  bodies: SizeCanvasBody[],
  filter: SizeBodyDisplayFilter,
  pxPerKm: number,
  minPx: number
): SizeCanvasBody[] {
  const hosts = hostKindByCatalogId(bodies)
  const visible: SizeCanvasBody[] = []
  for (const body of bodies) {
    if (bodyPassesDisplayFilterWithHosts(body, filter, hosts, pxPerKm, minPx)) {
      visible.push(body)
    }
  }
  return visible
}

/** Inclusion for every body, using one host index for the whole list. */
export function bodyCanvasInclusionById(
  bodies: SizeCanvasBody[],
  filter: SizeBodyDisplayFilter,
  pxPerKm: number,
  minPx: number,
  distanceContext?: DistanceInclusionContext
): Map<string, BodyCanvasInclusion> {
  const hosts = hostKindByCatalogId(bodies)
  const out = new Map<string, BodyCanvasInclusion>()
  for (const body of bodies) {
    out.set(
      body.canvasId,
      bodyCanvasInclusionWithHosts(
        body,
        filter,
        hosts,
        pxPerKm,
        minPx,
        distanceContext
      )
    )
  }
  return out
}

/** Whether this id would be drawn on the size canvas under the filter (same rules as canvas). */
export function isSizeBodyIdVisibleUnderFilter(
  model: SizePageModel,
  filter: SizeBodyDisplayFilter,
  id: string | null,
  pxPerKm: number,
  minPx = 1
): boolean {
  if (!id) return false
  const bodies = collectSizeCanvasBodies(model)
  const body =
    bodies.find((b) => b.canvasId === id) ?? bodies.find((b) => b.row.id === id)
  if (!body) return false
  return bodyPassesDisplayFilter(body, filter, bodies, pxPerKm, minPx)
}
