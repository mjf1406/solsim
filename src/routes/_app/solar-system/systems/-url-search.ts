import {
  applySatellitePreset,
  classifySatellitePreset,
  type SatelliteDisplayFilter,
  type SatelliteKind,
  type SatellitePresetId,
  SATELLITE_KIND_ORDER,
} from "@/lib/solar-system/systems/satellite-filter"
import type { OrbitPathModel } from "@/lib/solar-system/orbits/orbit-path-sample"
import {
  isSystemSlug,
  type SystemSlug,
} from "@/lib/solar-system/systems/system-registry"
import {
  isTopicId,
  type TopicId,
} from "@/lib/solar-system/systems/system-topics"

export type CompareMode = "sideBySide" | "concentric"

/** Validated `/solar-system/systems/$systemId` search shape. */
export type SystemsRouteSearch = {
  body?: string
  preset?: SatellitePresetId
  /** Custom kind visibility, one v/h per satellite kind. Ignored when `preset` is set. */
  k?: string
  zoom_size?: number
  zoom_dist?: number
  /** Omitted when the scales are linked (the default). */
  linked?: boolean
  barycenter?: boolean
  orbit_model?: OrbitPathModel
  /** Comma-separated system slugs drawn beside the page host. */
  compare?: string
  compare_mode?: CompareMode
  /** Omitted when spin markers animate (the default). */
  spin?: boolean
  /** Omitted when orbits advance (the default). */
  revolve?: boolean
  /** Open lesson. Omitted on the system overview. */
  topic?: TopicId
}

const PRESETS = new Set<SatellitePresetId>(["major", "natural", "all"])
const ORBIT_MODELS = new Set<OrbitPathModel>(["circle", "kepler"])
const COMPARE_MODES = new Set<CompareMode>(["sideBySide", "concentric"])

function parseStringParam(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim() !== "") return value.trim()
  return undefined
}

function parsePreset(value: unknown): SatellitePresetId | undefined {
  const text = parseStringParam(value)
  if (text && PRESETS.has(text as SatellitePresetId)) {
    return text as SatellitePresetId
  }
  return undefined
}

function parseZoom(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value
  }
  if (typeof value === "string") {
    const n = Number.parseFloat(value.trim())
    if (Number.isFinite(n) && n > 0) return n
  }
  return undefined
}

function parseBool(value: unknown): boolean | undefined {
  if (value === true || value === false) return value
  if (typeof value === "string") {
    const text = value.trim().toLowerCase()
    if (text === "1" || text === "true") return true
    if (text === "0" || text === "false") return false
  }
  return undefined
}

function parseTopic(value: unknown): TopicId | undefined {
  const text = parseStringParam(value)
  if (text && isTopicId(text)) return text
  return undefined
}

function parseOrbitModel(value: unknown): OrbitPathModel | undefined {
  const text = parseStringParam(value)
  if (text && ORBIT_MODELS.has(text as OrbitPathModel)) {
    return text as OrbitPathModel
  }
  return undefined
}

function parseCompareMode(value: unknown): CompareMode | undefined {
  const text = parseStringParam(value)
  if (text && COMPARE_MODES.has(text as CompareMode)) return text as CompareMode
  return undefined
}

export function parseCompareSlugs(value: unknown): SystemSlug[] {
  const text = parseStringParam(value)
  if (!text) return []
  const seen = new Set<SystemSlug>()
  for (const part of text.split(",")) {
    const slug = part.trim()
    if (!isSystemSlug(slug) || seen.has(slug)) continue
    seen.add(slug)
  }
  return [...seen]
}

function decodeKindVisibility(
  k: string
): Record<SatelliteKind, "visible" | "hidden"> | null {
  if (k.length !== SATELLITE_KIND_ORDER.length) return null
  const out = {} as Record<SatelliteKind, "visible" | "hidden">
  for (let i = 0; i < SATELLITE_KIND_ORDER.length; i++) {
    const ch = k[i]
    if (ch !== "v" && ch !== "h") return null
    const kind = SATELLITE_KIND_ORDER[i]!
    out[kind] = ch === "v" ? "visible" : "hidden"
  }
  return out
}

function encodeKindVisibility(filter: SatelliteDisplayFilter): string {
  return SATELLITE_KIND_ORDER.map((kind) =>
    filter.kindVisibility[kind] === "visible" ? "v" : "h"
  ).join("")
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const next = {} as Partial<T>
  for (const key of Object.keys(obj) as (keyof T)[]) {
    const value = obj[key]
    if (value !== undefined) next[key] = value as T[keyof T]
  }
  return next
}

export function systemsSearchToFilter(
  search: SystemsRouteSearch
): SatelliteDisplayFilter {
  if (search.preset) return applySatellitePreset(search.preset)
  const vis = search.k ? decodeKindVisibility(search.k) : null
  if (vis) return { kindVisibility: vis }
  return applySatellitePreset("major")
}

export function serializeSystemsPageSearch(opts: {
  selectedBodyId: string | null
  filter: SatelliteDisplayFilter
  debouncedPxPerKmSize: number
  debouncedPxPerKmDistance: number
  linked: boolean
  barycenter: boolean
  /** Page default for this system. Omitted from the URL when it matches. */
  barycenterDefault: boolean
  orbitModel: OrbitPathModel
  compareSlugs: readonly SystemSlug[]
  compareMode: CompareMode
  rotationEnabled: boolean
  revolutionEnabled: boolean
  topicId?: TopicId | null
}): Partial<SystemsRouteSearch> {
  const out: Partial<SystemsRouteSearch> = {}
  if (opts.selectedBodyId) out.body = opts.selectedBodyId

  const classified = classifySatellitePreset(opts.filter)
  if (classified === "custom") out.k = encodeKindVisibility(opts.filter)
  else if (classified !== "major") out.preset = classified

  if (opts.debouncedPxPerKmSize > 0) {
    out.zoom_size = Number(opts.debouncedPxPerKmSize.toPrecision(9))
  }
  if (opts.debouncedPxPerKmDistance > 0) {
    out.zoom_dist = Number(opts.debouncedPxPerKmDistance.toPrecision(9))
  }
  if (!opts.linked) out.linked = false
  if (opts.barycenter !== opts.barycenterDefault) {
    out.barycenter = opts.barycenter
  }
  if (opts.orbitModel !== "kepler") out.orbit_model = opts.orbitModel
  if (opts.compareSlugs.length > 0) out.compare = opts.compareSlugs.join(",")
  if (opts.compareMode !== "sideBySide") out.compare_mode = opts.compareMode
  if (!opts.rotationEnabled) out.spin = false
  if (!opts.revolutionEnabled) out.revolve = false
  if (opts.topicId) out.topic = opts.topicId
  return out
}

export function parseSystemsRouteSearch(
  search: Record<string, unknown>
): SystemsRouteSearch {
  const preset = parsePreset(search.preset)
  const kRaw = parseStringParam(search.k)
  const compare = parseCompareSlugs(search.compare)

  const out: SystemsRouteSearch = {
    ...stripUndefined({
      body: parseStringParam(search.body),
      preset,
      k: kRaw,
      zoom_size: parseZoom(search.zoom_size),
      zoom_dist: parseZoom(search.zoom_dist),
      linked: parseBool(search.linked),
      barycenter: parseBool(search.barycenter),
      orbit_model: parseOrbitModel(search.orbit_model),
      compare: compare.length > 0 ? compare.join(",") : undefined,
      compare_mode: parseCompareMode(search.compare_mode),
      spin: parseBool(search.spin),
      revolve: parseBool(search.revolve),
      topic: parseTopic(search.topic),
    }),
  }

  if (preset) delete out.k
  if (out.k && decodeKindVisibility(out.k) == null) delete out.k
  if (out.linked !== false) delete out.linked
  if (out.spin !== false) delete out.spin
  if (out.revolve !== false) delete out.revolve
  if (out.compare_mode !== "concentric") delete out.compare_mode
  if (out.orbit_model === "kepler") delete out.orbit_model
  return out
}
