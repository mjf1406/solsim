import { spokenNumberEnUsMaxOneDecimal } from "@/lib/reading/spoken-number-en-us"
import {
  EARTH_CATALOG_ID,
  massKgFromPhysical,
  sphereSizeFromPhysical,
} from "@/lib/solar-system/size/body-size-math"

/** Snapshot served from `public/data/solar_system_data.json`. */
export const SOLAR_SYSTEM_JSON_URL = "/data/solar_system_data.json"

/** Curated fictional sizes for the size comparison page. */
export const SCI_FI_SIZE_CATALOG_URL = "/data/sci_fi_size_catalog.json"

export type Physical = {
  diameter_km?: number | null
  mean_radius_km?: number | null
  mass_kg?: number | null
  /** Standard gravitational parameter, km³/s². */
  GM_km3_s2?: number | null
  /** Sidereal rotation period in hours. Negative means retrograde. */
  rotation_period_h?: number | null
  obliquity_deg?: number | null
  /** Distance from this body's center to the system barycenter, in km. */
  barycenter_offset_km?: number | null
} | null

export type Elements = {
  /** AU semi-major axis (mean distance). */
  a_au?: number | null
  /** AU periapsis distance. */
  q_au?: number | null
  /** AU apoapsis distance. */
  apoapsis_au?: number | null
  /** eccentricity (dimensionless). */
  e?: number | null
  /** Inclination to the J2000 ecliptic, degrees. Not the host's equator. */
  i_deg?: number | null
  /** Longitude of the ascending node on the J2000 ecliptic, degrees. */
  node_deg?: number | null
  /** Orbital period in days, when the snapshot includes it. */
  period_days?: number | null
  /** Argument of periapsis, degrees. */
  peri_deg?: number | null
  /** Mean anomaly at the snapshot epoch, degrees. */
  mean_anomaly_deg?: number | null
  /** True anomaly at the snapshot epoch, degrees. */
  true_anomaly_deg?: number | null
} | null

/**
 * Orbit measured from the system barycenter.
 * This is extra data. It does not replace `center` or `elements`.
 */
export type BarycenterElements = {
  /** Horizons center, such as `500@9` for the Pluto system barycenter. */
  center: string
  elements: Elements
}

export type CatalogBody = {
  id: string
  name: string
  category: string
  parent_id?: string | null
  /**
   * Horizons center the elements were computed against, such as `500@599`.
   * `500@{host}` means the host's center, not the system barycenter.
   */
  center?: string | null
  elements?: Elements
  /**
   * Same moon, measured from the system barycenter.
   * Absent for hosts that have no Horizons barycenter code.
   */
  barycenter?: BarycenterElements | null
  physical?: Physical
  /** Maintainer note from sci-fi catalog JSON; not shown in UI. */
  source_note?: string
}

export type SciFiSizeCatalogJson = {
  bodies: CatalogBody[]
}

export type SolarSystemJson = {
  metadata: {
    physical_schema?: {
      physical?: Record<string, string>
    }
    physical_sources?: unknown
  }
  categories: {
    star?: CatalogBody[]
    planets?: CatalogBody[]
    moons?: CatalogBody[]
    dwarf_planets?: CatalogBody[]
    asteroids?: CatalogBody[]
    comets?: CatalogBody[]
  }
}

export type SizeRow = {
  id: string
  name: string
  diameterKm: number | null
  /** Mean radius, or half the diameter when the snapshot has no mean radius. */
  radiusKm: number | null
  /** Kilograms from the snapshot. Null when `mass_kg` is missing. */
  massKg: number | null
  /**
   * Semi-major axis in AU. Distance from the Sun for planets and other
   * Sun-orbiters. Distance from the parent for moons. Null when the catalog
   * has no `a_au`.
   */
  semiMajorAxisAu?: number | null
}

export type PlanetSection = {
  body: SizeRow
  moons: SizeRow[]
}

export type SizePageModel = {
  physicalNote: string
  sun: SizeRow | null
  planets: PlanetSection[]
  dwarfPlanets: PlanetSection[]
  asteroids: SizeRow[]
  comets: SizeRow[]
  sciFi: SizeRow[]
}

export function diameterKm(physical: Physical | undefined): number | null {
  return sphereSizeFromPhysical(physical)?.diameterKm ?? null
}

function semiMajorAxisAu(elements: Elements | undefined): number | null {
  const a = elements?.a_au
  if (typeof a === "number" && Number.isFinite(a) && a >= 0) return a
  return null
}

function bodyToRow(body: CatalogBody): SizeRow {
  const size = sphereSizeFromPhysical(body.physical)
  return {
    id: body.id,
    name: body.name,
    diameterKm: size?.diameterKm ?? null,
    radiusKm: size?.radiusKm ?? null,
    massKg: massKgFromPhysical(body.physical),
    semiMajorAxisAu: semiMajorAxisAu(body.elements ?? undefined),
  }
}

function moonsByParent(
  moons: readonly CatalogBody[]
): Map<string, CatalogBody[]> {
  const map = new Map<string, CatalogBody[]>()
  for (const m of moons) {
    const pid = m.parent_id
    if (pid == null || pid === "") continue
    const list = map.get(pid) ?? []
    list.push(m)
    map.set(pid, list)
  }
  return map
}

function topMoonsForParent(
  map: Map<string, CatalogBody[]>,
  parentId: string,
  limit: number
): (SizeRow & { diameterKm: number })[] {
  const list = map.get(parentId) ?? []
  return list
    .map(bodyToRow)
    .filter(
      (row): row is SizeRow & { diameterKm: number } => row.diameterKm != null
    )
    .sort((a, b) => b.diameterKm - a.diameterKm)
    .slice(0, limit)
}

/**
 * Horizons catalog moon ids always included for a host, in addition to the
 * largest-N-by-diameter slice (Body types sidebar, size/distance canvases).
 */
const BODY_TYPES_EXTRA_MOON_IDS_BY_PARENT: Readonly<
  Record<string, readonly string[]>
> = {
  /** Saturn — Enceladus */
  "699": ["602"],
}

/**
 * Horizons and the JPL Small-Body Database have no diameter for Sedna.
 * 995 km is the Pál et al. 2012 estimate. The radius is half of that.
 */
const SEDNA_CATALOG_ID = "90377"
const SEDNA_ESTIMATED_DIAMETER_KM = 995

/** Dwarf planets kept even when the largest-N slice would leave them out. */
const DWARF_EXTRA_IDS: readonly string[] = [SEDNA_CATALOG_ID]

function withSednaDiameterEstimate(body: CatalogBody): CatalogBody {
  if (body.id !== SEDNA_CATALOG_ID) return body
  if (sphereSizeFromPhysical(body.physical)) return body
  return {
    ...body,
    physical: {
      ...body.physical,
      diameter_km: SEDNA_ESTIMATED_DIAMETER_KM,
    },
  }
}

function moonsForParentSection(
  map: Map<string, CatalogBody[]>,
  parentId: string,
  limit: number
): SizeRow[] {
  const top = topMoonsForParent(map, parentId, limit)
  const extraIds = BODY_TYPES_EXTRA_MOON_IDS_BY_PARENT[parentId]
  if (!extraIds?.length) return top

  const parentMoons = map.get(parentId) ?? []
  const byCatalogId = new Map(parentMoons.map((b) => [b.id, b]))
  const seen = new Set(top.map((r) => r.id))
  const merged: (SizeRow & { diameterKm: number })[] = [...top]

  for (const id of extraIds) {
    if (seen.has(id)) continue
    const body = byCatalogId.get(id)
    if (!body) continue
    const row = bodyToRow(body)
    if (row.diameterKm == null || !Number.isFinite(row.diameterKm)) continue
    merged.push(row as SizeRow & { diameterKm: number })
    seen.add(id)
  }

  merged.sort((a, b) => b.diameterKm - a.diameterKm)
  return merged
}

/** Largest moons kept per host on the size and distance pages, before extras. */
export const MAJOR_MOON_LIMIT = 5

/**
 * Catalog ids of the moons shown for a host on the size and distance pages.
 * Same slice as those pages: largest by diameter, plus named extras such as
 * Enceladus.
 */
export function majorMoonIdsForParent(
  moons: readonly CatalogBody[],
  parentId: string,
  limit = MAJOR_MOON_LIMIT
): string[] {
  return moonsForParentSection(moonsByParent(moons), parentId, limit).map(
    (row) => row.id
  )
}

function topByDiameter(bodies: CatalogBody[], limit: number): SizeRow[] {
  return bodies
    .map(bodyToRow)
    .filter(
      (row): row is SizeRow & { diameterKm: number } => row.diameterKm != null
    )
    .sort((a, b) => b.diameterKm - a.diameterKm)
    .slice(0, limit)
}

/**
 * Largest dwarf planets, plus {@link DWARF_EXTRA_IDS}.
 * An extra that lands inside the slice pushes someone else out. That body
 * is put back, so Sedna does not replace Ceres.
 */
function dwarfPlanetSections(
  dwarfs: CatalogBody[],
  byParent: Map<string, CatalogBody[]>,
  moonLimit: number,
  limit: number
): PlanetSection[] {
  const ranked = dwarfs
    .map((body) => ({
      body: bodyToRow(withSednaDiameterEstimate(body)),
      moons: moonsForParentSection(byParent, body.id, moonLimit),
    }))
    .filter(
      (
        section
      ): section is PlanetSection & {
        body: SizeRow & { diameterKm: number }
      } => section.body.diameterKm != null
    )
    .sort((a, b) => b.body.diameterKm - a.body.diameterKm)

  const top = ranked.slice(0, limit)
  const topIds = new Set(top.map((section) => section.body.id))
  const extrasInTop = DWARF_EXTRA_IDS.filter((id) => topIds.has(id))
  const restored = ranked.slice(limit, limit + extrasInTop.length)
  const appended = ranked.filter(
    (section) =>
      DWARF_EXTRA_IDS.includes(section.body.id) && !topIds.has(section.body.id)
  )
  return [...top, ...restored, ...appended].sort(
    (a, b) => b.body.diameterKm - a.body.diameterKm
  )
}

function physicalSchemaNote(meta: SolarSystemJson["metadata"]): string {
  const keys = meta.physical_schema?.physical
    ? Object.keys(meta.physical_schema.physical).join(", ")
    : null
  return keys
    ? `Physical fields follow the snapshot schema (e.g. ${keys.slice(0, 120)}${keys.length > 120 ? "…" : ""}).`
    : "Physical fields follow the snapshot in solar_system_data.json."
}

export async function fetchSolarSystemJson(): Promise<SolarSystemJson> {
  const res = await fetch(SOLAR_SYSTEM_JSON_URL)
  if (!res.ok) {
    throw new Error(`Failed to load solar system data (${res.status})`)
  }
  return res.json() as Promise<SolarSystemJson>
}

export async function fetchSciFiSizeCatalog(): Promise<CatalogBody[]> {
  const res = await fetch(SCI_FI_SIZE_CATALOG_URL)
  if (!res.ok) {
    throw new Error(`Failed to load sci-fi size catalog (${res.status})`)
  }
  const json = (await res.json()) as SciFiSizeCatalogJson
  return json.bodies ?? []
}

export function buildSizePageModel(
  data: SolarSystemJson,
  sciFiCatalog: CatalogBody[] = []
): SizePageModel {
  const moons = data.categories.moons ?? []
  const byParent = moonsByParent(moons)
  const moonLimit = MAJOR_MOON_LIMIT
  const minorLimit = 5

  const star = data.categories.star?.[0]
  const sun = star ? bodyToRow(star) : null

  const planets: PlanetSection[] = (data.categories.planets ?? []).map((p) => ({
    body: bodyToRow(p),
    moons: moonsForParentSection(byParent, p.id, moonLimit),
  }))

  const dwarfPlanets = dwarfPlanetSections(
    data.categories.dwarf_planets ?? [],
    byParent,
    moonLimit,
    minorLimit + 1
  )

  const asteroids = topByDiameter(data.categories.asteroids ?? [], minorLimit)
  const comets = topByDiameter(data.categories.comets ?? [], minorLimit)
  const sciFiLimit = 50
  const sciFi = topByDiameter(sciFiCatalog, sciFiLimit)

  return {
    physicalNote: physicalSchemaNote(data.metadata),
    sun,
    planets,
    dwarfPlanets,
    asteroids,
    comets,
    sciFi,
  }
}

export type SizeCanvasLabelMode = "on" | "auto" | "off"

/** Matches canvas body taxonomy (`collectSizeCanvasBodies`). */
export type SizeBodyKind =
  | "star"
  | "planet"
  | "moon"
  | "dwarf"
  | "asteroid"
  | "comet"
  | "scifi"

/** Stable key for layout/selection; catalog `row.id` can repeat across kinds (Horizons). */
export function makeSizeCanvasId(
  kind: SizeBodyKind,
  catalogId: string
): string {
  return `${kind}:${catalogId}`
}

/** One drawable body on the size canvas (finite diameter). */
export type SizeCanvasBody = {
  canvasId: string
  row: SizeRow & { diameterKm: number }
  kind: SizeBodyKind
  /** Host planet or dwarf id when `kind === "moon"`. */
  parentPlanetId: string | null
}

const sizeCanvasBodiesByModel = new WeakMap<
  SizePageModel,
  { bodies: SizeCanvasBody[]; byCanvasId: Map<string, SizeCanvasBody> }
>()

function sizeCanvasBodiesFor(model: SizePageModel): {
  bodies: SizeCanvasBody[]
  byCanvasId: Map<string, SizeCanvasBody>
} {
  const cached = sizeCanvasBodiesByModel.get(model)
  if (cached) return cached
  const bodies = buildSizeCanvasBodies(model)
  const byCanvasId = new Map<string, SizeCanvasBody>()
  for (const body of bodies) byCanvasId.set(body.canvasId, body)
  const index = { bodies, byCanvasId }
  sizeCanvasBodiesByModel.set(model, index)
  return index
}

/** Bodies shown on the size comparison canvas, in catalog order groups. */
export function collectSizeCanvasBodies(
  model: SizePageModel
): SizeCanvasBody[] {
  return sizeCanvasBodiesFor(model).bodies
}

function buildSizeCanvasBodies(model: SizePageModel): SizeCanvasBody[] {
  const out: SizeCanvasBody[] = []
  const seen = new Set<string>()
  const add = (
    row: SizeRow,
    kind: SizeBodyKind,
    parentPlanetId: string | null = null
  ) => {
    if (row.diameterKm == null || !Number.isFinite(row.diameterKm)) return
    const canvasId = makeSizeCanvasId(kind, row.id)
    if (seen.has(canvasId)) return
    seen.add(canvasId)
    out.push({
      canvasId,
      row: row as SizeRow & { diameterKm: number },
      kind,
      parentPlanetId,
    })
  }

  if (model.sun) add(model.sun, "star", null)
  for (const s of model.planets) {
    add(s.body, "planet", null)
    for (const m of s.moons) add(m, "moon", s.body.id)
  }
  for (const s of model.dwarfPlanets) {
    add(s.body, "dwarf", null)
    for (const m of s.moons) add(m, "moon", s.body.id)
  }
  for (const a of model.asteroids) add(a, "asteroid", null)
  for (const c of model.comets) add(c, "comet", null)
  for (const s of model.sciFi) add(s, "scifi", null)
  return out
}

export function kindLabel(kind: SizeBodyKind): string {
  switch (kind) {
    case "star":
      return "Star"
    case "planet":
      return "Planet"
    case "moon":
      return "Moon"
    case "dwarf":
      return "Dwarf planet"
    case "asteroid":
      return "Asteroid"
    case "comet":
      return "Comet"
    case "scifi":
      return "Sci-fi"
  }
}

/**
 * Article + lowercase body-type phrase for sidebar copy ("NAME is …").
 * Moons use host-specific wording instead.
 */
export function sizeBodyKindPredicationPhrase(
  kind: SizeBodyKind
): string | null {
  switch (kind) {
    case "moon":
      return null
    case "star":
      return "a star"
    case "planet":
      return "a planet"
    case "dwarf":
      return "a dwarf planet"
    case "asteroid":
      return "an asteroid"
    case "comet":
      return "a comet"
    case "scifi":
      return "a science-fiction reference (estimated size)"
  }
}

/** Moon diameter in km used as 1 CSS pixel on the size canvas; same rule as `size-canvas.tsx`. */
export function moonReferenceDiameterKm(model: SizePageModel): number {
  const candidates: SizeRow[] = []
  if (model.sun) candidates.push(model.sun)
  for (const s of model.planets) {
    candidates.push(s.body)
    for (const m of s.moons) candidates.push(m)
  }
  for (const s of model.dwarfPlanets) {
    candidates.push(s.body)
    for (const m of s.moons) candidates.push(m)
  }
  for (const a of model.asteroids) candidates.push(a)
  for (const c of model.comets) candidates.push(c)

  const moon = candidates.find(
    (r) => r.name.trim().toLowerCase() === "moon" || r.id === "301"
  )
  if (moon?.diameterKm != null && Number.isFinite(moon.diameterKm)) {
    return moon.diameterKm
  }
  return 3474.8
}

export type SizeBodyDetail = {
  /** Catalog row id (Horizons id), same as `SizeRow.id`. */
  catalogId: string
  name: string
  kind: SizeBodyKind
  diameterKm: number
  radiusKm: number
  /** Null when the snapshot has no `mass_kg`. */
  massKg: number | null
  /** Disk diameter in CSS pixels at the given canvas scale (`diameterKm * pxPerKm`). */
  diameterPx: number
  /** Host planet or dwarf name when `kind === "moon"` and known; otherwise null. */
  parentPlanetName: string | null
}

/** Earth diameter and radius from the loaded size model. */
export function findEarthSizeReference(
  model: SizePageModel
): { diameterKm: number; radiusKm: number } | null {
  for (const section of model.planets) {
    const row = section.body
    if (row.id !== EARTH_CATALOG_ID) continue
    if (row.diameterKm == null || !Number.isFinite(row.diameterKm)) return null
    const radiusKm =
      row.radiusKm != null && Number.isFinite(row.radiusKm)
        ? row.radiusKm
        : row.diameterKm / 2
    return { diameterKm: row.diameterKm, radiusKm }
  }
  return null
}

const ORDINAL_WORDS_EN = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
] as const

function ordinalWordEn(n: number): string {
  if (n >= 1 && n <= ORDINAL_WORDS_EN.length) return ORDINAL_WORDS_EN[n - 1]!
  return `${n}th`
}

/** Sentence-initial label (e.g. "The Moon", "The Sun"). */
function moonOrSunSentenceName(name: string): string {
  const t = name.trim()
  if (t.toLowerCase() === "sun") return "The Sun"
  if (t.toLowerCase() === "moon") return "The Moon"
  return name
}

/**
 * Opening position sentence for the diameter education sidebar (ordinal planets,
 * moons of parents, etc.).
 */
export function bodyDiameterPositionIntro(
  model: SizePageModel,
  detail: SizeBodyDetail
): string {
  const { kind, name, parentPlanetName, catalogId } = detail

  if (kind === "star") {
    return name.trim().toLowerCase() === "sun"
      ? "The Sun is the star at the center of the Solar System."
      : `${name} is a star at the center of its planetary system.`
  }

  if (kind === "planet") {
    const idx = model.planets.findIndex((s) => s.body.id === catalogId)
    if (idx >= 0) {
      return `${name} is the ${ordinalWordEn(idx + 1)} planet from the Sun.`
    }
  }

  if (kind === "moon") {
    const lead = moonOrSunSentenceName(name)
    const parent = parentPlanetName ?? "its parent planet"
    return `${lead} is a moon of ${parent}.`
  }

  if (kind === "dwarf") {
    return `${name} is a dwarf planet that orbits the Sun.`
  }

  const phrase = sizeBodyKindPredicationPhrase(kind)
  if (phrase) return `${name} is ${phrase}.`

  return `${name} is a body in space.`
}

/**
 * Resolves a body that appears on the size canvas (finite diameter only).
 * Returns null if missing or not drawable.
 */
export function findSizeBodyDetail(
  model: SizePageModel,
  id: string | null,
  /** CSS pixels per kilometer (same convention as the size canvas). */
  pxPerKm: number
): SizeBodyDetail | null {
  if (!id) return null

  const asDetail = (
    row: SizeRow,
    kind: SizeBodyKind,
    moonParentName: string | null = null
  ): SizeBodyDetail | null => {
    const d = row.diameterKm
    if (d == null || !Number.isFinite(d)) return null
    const radiusKm =
      row.radiusKm != null && Number.isFinite(row.radiusKm)
        ? row.radiusKm
        : d / 2
    return {
      catalogId: row.id,
      name: row.name,
      kind,
      diameterKm: d,
      radiusKm,
      massKg:
        row.massKg != null && Number.isFinite(row.massKg) ? row.massKg : null,
      diameterPx: d * pxPerKm,
      parentPlanetName: kind === "moon" ? moonParentName : null,
    }
  }

  const byCanvas = sizeCanvasBodiesFor(model).byCanvasId.get(id)
  if (byCanvas) {
    const moonParentName =
      byCanvas.kind === "moon" && byCanvas.parentPlanetId
        ? findSizeRowNameById(model, byCanvas.parentPlanetId)
        : null
    return asDetail(byCanvas.row, byCanvas.kind, moonParentName)
  }

  if (model.sun?.id === id) return asDetail(model.sun, "star")
  for (const s of model.planets) {
    if (s.body.id === id) return asDetail(s.body, "planet")
    for (const m of s.moons) {
      if (m.id === id) return asDetail(m, "moon", s.body.name)
    }
  }
  for (const s of model.dwarfPlanets) {
    if (s.body.id === id) return asDetail(s.body, "dwarf")
    for (const m of s.moons) {
      if (m.id === id) return asDetail(m, "moon", s.body.name)
    }
  }
  for (const a of model.asteroids) {
    if (a.id === id) return asDetail(a, "asteroid")
  }
  for (const c of model.comets) {
    if (c.id === id) return asDetail(c, "comet")
  }
  for (const s of model.sciFi) {
    if (s.id === id) return asDetail(s, "scifi")
  }
  return null
}

export function formatDiameterPx(px: number): string {
  if (!Number.isFinite(px)) return "—"
  const digits = px >= 1 ? 1 : px >= 0.01 ? 3 : 4
  return `${px.toLocaleString("en-US", { maximumFractionDigits: digits })} px`
}

export function findSizeRowNameById(
  model: SizePageModel,
  id: string | null
): string | null {
  if (!id) return null
  const byCanvas = sizeCanvasBodiesFor(model).byCanvasId.get(id)
  if (byCanvas) return byCanvas.row.name

  if (model.sun?.id === id) return model.sun.name
  for (const s of model.planets) {
    if (s.body.id === id) return s.body.name
    for (const m of s.moons) {
      if (m.id === id) return m.name
    }
  }
  for (const s of model.dwarfPlanets) {
    if (s.body.id === id) return s.body.name
    for (const m of s.moons) {
      if (m.id === id) return m.name
    }
  }
  for (const a of model.asteroids) {
    if (a.id === id) return a.name
  }
  for (const c of model.comets) {
    if (c.id === id) return c.name
  }
  for (const s of model.sciFi) {
    if (s.id === id) return s.name
  }
  return null
}

/** Kilometers to statute miles (exact definition uses 1 mi = 1.609344 km). */
const KM_TO_MI = 1 / 1.609344

export function formatDiameterKm(km: number | null): string {
  if (km == null || !Number.isFinite(km)) return "—"
  return `${km.toLocaleString("en-US", { maximumFractionDigits: 1 })} km`
}

export function formatDiameterNumber(
  km: number | null,
  unit: "km" | "mi"
): string {
  if (km == null || !Number.isFinite(km)) return "—"
  const n = unit === "km" ? km : km * KM_TO_MI
  return n.toLocaleString("en-US", { maximumFractionDigits: 1 })
}

/** Words for the diameter shown with {@link formatDiameterNumber}, plus unit (singular mile/kilometer only when rounded display is exactly `1`). */
export function spokenDiameterSentence(km: number, unit: "km" | "mi"): string {
  const n = unit === "km" ? km : km * KM_TO_MI
  const formatted = n.toLocaleString("en-US", {
    maximumFractionDigits: 1,
    useGrouping: false,
  })
  const words = spokenNumberEnUsMaxOneDecimal(n)
  const singular = formatted === "1"
  const unitWords =
    unit === "km"
      ? singular
        ? "kilometer"
        : "kilometers"
      : singular
        ? "mile"
        : "miles"
  const sentence = `${words} ${unitWords}`
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + "."
}
