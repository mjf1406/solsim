import { bodyDiskSrc, fromAboveDiskSrc } from "@/lib/solar-system/placeholders"
import type { SizeBodyKind } from "@/routes/_app/concepts/size/-data"

const RINGS_BASE = "/assets/rings"
const PLANETS_BASE = "/assets/planets"

/** Hide ring overlays when the globe box is smaller than this, in CSS pixels. */
export const RING_MIN_D_PX = 64

export const RINGED_PLANET_NAMES = [
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
] as const

export type RingedPlanetName = (typeof RINGED_PLANET_NAMES)[number]

export type GasGiantRingView = "side" | "north"

/** Ring box side divided by the globe's square box D. */
export const GAS_GIANT_RING_K: Record<RingedPlanetName, number> = {
  Jupiter: 940 / 512,
  Saturn: 1208 / 512,
  Uranus: 1042 / 512,
  Neptune: 1318 / 512,
}

export type GasGiantRings = {
  name: RingedPlanetName
  view: GasGiantRingView
  k: number
  globeSrc: string
  backSrc: string | null
  frontSrc: string | null
  northSrc: string | null
}

const RINGED_PLANET_SET = new Set<string>(RINGED_PLANET_NAMES)

export function isRingedPlanetName(name: string): name is RingedPlanetName {
  return RINGED_PLANET_SET.has(name.trim())
}

function dedicatedGlobeSrc(
  name: RingedPlanetName,
  view: GasGiantRingView
): string {
  return view === "north"
    ? `${PLANETS_BASE}/${name}_north-pole.svg`
    : `${PLANETS_BASE}/${name}.svg`
}

function ringsFor(
  name: RingedPlanetName,
  view: GasGiantRingView
): GasGiantRings {
  return {
    name,
    view,
    k: GAS_GIANT_RING_K[name],
    globeSrc: dedicatedGlobeSrc(name, view),
    backSrc: view === "side" ? `${RINGS_BASE}/${name}_rings-back.svg` : null,
    frontSrc: view === "side" ? `${RINGS_BASE}/${name}_rings-front.svg` : null,
    northSrc:
      view === "north" ? `${RINGS_BASE}/${name}_north-pole_rings.svg` : null,
  }
}

function viewFromDedicatedSrc(
  name: RingedPlanetName,
  src: string
): GasGiantRingView | null {
  if (src === dedicatedGlobeSrc(name, "side")) return "side"
  if (src === dedicatedGlobeSrc(name, "north")) return "north"
  return null
}

/**
 * Rings for a named body. Requires the dedicated planet SVG for that name.
 * Placeholders, generics, and mismatched URLs get no rings.
 */
export function gasGiantRingsForBody(
  name: string,
  src: string
): GasGiantRings | null {
  const displayName = name.trim()
  if (!isRingedPlanetName(displayName)) return null
  const view = viewFromDedicatedSrc(displayName, src)
  if (!view) return null
  return ringsFor(displayName, view)
}

/** Same match, keyed only by a dedicated globe URL. */
export function gasGiantRingsForSrc(src: string): GasGiantRings | null {
  for (const name of RINGED_PLANET_NAMES) {
    const view = viewFromDedicatedSrc(name, src)
    if (view) return ringsFor(name, view)
  }
  return null
}

export function gasGiantRingsForKind(
  name: string,
  kind: SizeBodyKind,
  view: GasGiantRingView
): GasGiantRings | null {
  const src =
    view === "north" ? fromAboveDiskSrc(name, kind) : bodyDiskSrc(name, kind)
  return gasGiantRingsForBody(name, src)
}

export function ringSrcsForGlobeSrc(src: string): string[] {
  const rings = gasGiantRingsForSrc(src)
  return rings ? ringLayerSrcs(rings) : []
}

export function ringLayerSrcs(rings: GasGiantRings): string[] {
  if (rings.view === "north") {
    return rings.northSrc ? [rings.northSrc] : []
  }
  return [rings.backSrc, rings.frontSrc].filter(
    (src): src is string => src != null
  )
}

export function ringBoxDiameter(diameter: number, k: number): number {
  return diameter * k
}

export function ringsVisibleAtDiameter(diameterPx: number): boolean {
  return diameterPx >= RING_MIN_D_PX
}
