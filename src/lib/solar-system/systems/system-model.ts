import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import { bodyDiskSrc, fromAboveDiskSrc } from "@/lib/solar-system/placeholders"
import {
  massKgFromPhysical,
  sphereSizeFromPhysical,
} from "@/lib/solar-system/size/body-size-math"
import {
  majorMoonIdsForParent,
  type CatalogBody,
  type SolarSystemJson,
} from "@/routes/_app/concepts/size/-data"

import {
  type CatalogArtificialSatellite,
  type CatalogPlanetaryRing,
  type PlanetarySystemsCatalog,
} from "./system-catalog"
import {
  systemBySlug,
  systemSymbolHref,
  type SystemHostKind,
  type SystemSlug,
} from "./system-registry"
import { isTidallyLocked } from "./system-time"

/** G in km³ / (kg · s²). SI G is 6.67430×10⁻¹¹ m³; 1 km³ = 10⁹ m³. */
export const GRAVITATIONAL_CONSTANT_KM3 = 6.6743e-20

const DAY_SEC = 86_400

/**
 * Non-major moons farther than this many host radii are outer moons.
 * Close moons of the giant planets end near 30 radii. Distant moons start
 * past about 100. 50 sits in that gap.
 */
export const OUTER_MOON_MIN_HOST_RADII = 50

export type SystemSatelliteCategory =
  | "majorMoon"
  | "innerMoon"
  | "outerMoon"
  | "artificial"

/** Inner when the orbit is at or inside the outer-moon line. Outer when it is farther. */
export function moonDistanceCategory(
  semiMajorAxisKm: number,
  hostRadiusKm: number
): "innerMoon" | "outerMoon" {
  return semiMajorAxisKm > hostRadiusKm * OUTER_MOON_MIN_HOST_RADII
    ? "outerMoon"
    : "innerMoon"
}

export type PeriodSource = "listed" | "kepler" | "none"

export type BarycenterSource = "listed" | "calculated" | "none"

export type SystemSatellite = {
  /** Catalog id for moons, catalog key for spacecraft. */
  id: string
  name: string
  category: SystemSatelliteCategory
  /** Null when the snapshot has an orbit but no listed size. Drawn as a marker. */
  diameterKm: number | null
  semiMajorAxisKm: number
  eccentricity: number
  argPeriRad: number
  periodSec: number
  /** Whether `periodSec` came from the snapshot or from Kepler's third law. */
  periodSource: PeriodSource
  rotationPeriodH: number | null
  tidalLocked: boolean
  /** Inclination to the J2000 ecliptic, degrees. Null when the snapshot has none. */
  inclinationEclipticDeg: number | null
  /** Ascending node on the J2000 ecliptic, degrees. */
  ascendingNodeEclipticDeg: number | null
  periapsisKm: number | null
  apoapsisKm: number | null
  massKg: number | null
  /**
   * Horizons element center used for this orbit, such as `500@999` or `500@9`.
   * Null for spacecraft.
   */
  elementsCenter: string | null
  description: string | null
  referenceUrl: string | null
  diskSrc: string | null
}

export type SystemOrbitalBand = {
  id: string
  name: string
  innerRadiusKm: number
  outerRadiusKm: number
  description: string | null
}

export type SystemBarycenter = {
  offsetKm: number | null
  fractionOfHostRadius: number | null
  isOutsideHost: boolean
  /** Moon that defines the host's wobble. Null when the host has no moon. */
  primaryMoonId: string | null
  /** Listed in the snapshot, calculated from masses, or unavailable. */
  source: BarycenterSource
}

export type SystemRing = {
  id: string
  name: string
  innerRadiusKm: number
  outerRadiusKm: number
  shepherdMoonIds: string[]
  description: string | null
}

export type PlanetarySystemModel = {
  slug: SystemSlug
  catalogId: string
  name: string
  hostKind: SystemHostKind
  /** Snapshot moons skipped because they have no orbit to draw. */
  unrenderedMoonCount: number
  symbolHref: string | null
  diskSrc: string
  host: {
    catalogId: string
    name: string
    diameterKm: number
    radiusKm: number
    massKg: number | null
    /** Standard gravitational parameter from the snapshot, km³/s². */
    gmKm3S2: number | null
    rotationPeriodH: number | null
    obliquityDeg: number | null
  }
  barycenter: SystemBarycenter
  satellites: SystemSatellite[]
  bands: SystemOrbitalBand[]
  rings: SystemRing[]
}

function finiteNumber(value: number | null | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null
  return value
}

function positiveNumber(value: number | null | undefined): number | null {
  const n = finiteNumber(value)
  if (n == null || !(n > 0)) return null
  return n
}

/** Period from the snapshot, or from Kepler's third law around `hostMassKg`. */
export function orbitalPeriodSeconds(opts: {
  periodDays: number | null
  semiMajorAxisKm: number
  hostMassKg: number | null
}): number | null {
  const listed = positiveNumber(opts.periodDays)
  if (listed != null) return listed * DAY_SEC

  const mass = positiveNumber(opts.hostMassKg)
  const axis = positiveNumber(opts.semiMajorAxisKm)
  if (mass == null || axis == null) return null
  const mu = GRAVITATIONAL_CONSTANT_KM3 * mass
  if (!(mu > 0)) return null
  return 2 * Math.PI * Math.sqrt(axis ** 3 / mu)
}

function findHostBody(
  json: SolarSystemJson,
  catalogId: string
): CatalogBody | undefined {
  const planets = json.categories.planets ?? []
  const dwarfs = json.categories.dwarf_planets ?? []
  return [...planets, ...dwarfs].find((body) => body.id === catalogId)
}

function semiMajorKm(body: CatalogBody): number | null {
  const au = positiveNumber(body.elements?.a_au ?? null)
  if (au == null) return null
  return au * KM_PER_AU
}

function eccentricityOf(body: CatalogBody): number {
  const e = finiteNumber(body.elements?.e ?? null)
  if (e == null) return 0
  return Math.min(0.999, Math.max(0, e))
}

function argPeriRad(body: CatalogBody): number {
  const deg = finiteNumber(body.elements?.peri_deg ?? null)
  if (deg == null) return 0
  return (deg * Math.PI) / 180
}

function angleDeg(value: number | null | undefined): number | null {
  return finiteNumber(value ?? null)
}

function auToKm(au: number | null | undefined): number | null {
  const value = positiveNumber(au ?? null)
  if (value == null) return null
  return value * KM_PER_AU
}

/**
 * Primary moon: heaviest moon with a mass, otherwise the largest moon.
 * The host wobbles opposite this moon.
 */
export function primaryMoonForBarycenter(
  moons: readonly CatalogBody[]
): CatalogBody | null {
  let bestMass: CatalogBody | null = null
  let bestMassKg = 0
  let bestSize: CatalogBody | null = null
  let bestDiameter = 0
  for (const moon of moons) {
    const mass = massKgFromPhysical(moon.physical)
    if (mass != null && mass > bestMassKg) {
      bestMassKg = mass
      bestMass = moon
    }
    const diameter = sphereSizeFromPhysical(moon.physical)?.diameterKm ?? 0
    if (diameter > bestDiameter) {
      bestDiameter = diameter
      bestSize = moon
    }
  }
  return bestMass ?? bestSize
}

function barycenterFromMasses(
  hostMassKg: number | null,
  primary: CatalogBody | null
): number | null {
  if (!primary) return null
  const hostMass = positiveNumber(hostMassKg)
  const moonMass = massKgFromPhysical(primary.physical)
  const axis = semiMajorKm(primary)
  if (hostMass == null || moonMass == null || axis == null) return null
  const total = hostMass + moonMass
  if (!(total > 0)) return null
  return (axis * moonMass) / total
}

function moonToSatellite(
  moon: CatalogBody,
  category: SystemSatelliteCategory,
  hostMassKg: number | null
): SystemSatellite | null {
  const size = sphereSizeFromPhysical(moon.physical)
  const axis = semiMajorKm(moon)
  if (axis == null) return null
  const listedDays = finiteNumber(moon.elements?.period_days ?? null)
  const periodSec = orbitalPeriodSeconds({
    periodDays: listedDays,
    semiMajorAxisKm: axis,
    hostMassKg,
  })
  const periodSource: PeriodSource =
    listedDays != null && listedDays > 0
      ? "listed"
      : periodSec != null
        ? "kepler"
        : "none"
  const rotationPeriodH = finiteNumber(moon.physical?.rotation_period_h ?? null)
  return {
    id: moon.id,
    name: moon.name,
    category,
    diameterKm: size?.diameterKm ?? null,
    semiMajorAxisKm: axis,
    eccentricity: eccentricityOf(moon),
    argPeriRad: argPeriRad(moon),
    periodSec: periodSec ?? 0,
    periodSource,
    rotationPeriodH,
    tidalLocked: isTidallyLocked(rotationPeriodH, periodSec ?? 0),
    inclinationEclipticDeg: angleDeg(moon.elements?.i_deg),
    ascendingNodeEclipticDeg: angleDeg(moon.elements?.node_deg),
    periapsisKm: auToKm(moon.elements?.q_au),
    apoapsisKm: auToKm(moon.elements?.apoapsis_au),
    massKg: massKgFromPhysical(moon.physical),
    elementsCenter: moon.center ?? null,
    description: null,
    referenceUrl: null,
    diskSrc: bodyDiskSrc(moon.name, "moon"),
  }
}

function craftToSatellite(
  craft: CatalogArtificialSatellite
): SystemSatellite | null {
  const axis = positiveNumber(craft.semiMajorAxisKm)
  const span = positiveNumber(craft.spanKm)
  const hours = positiveNumber(craft.periodHours)
  if (axis == null || span == null || hours == null) return null
  return {
    id: craft.id,
    name: craft.name,
    category: "artificial",
    diameterKm: span,
    semiMajorAxisKm: axis,
    eccentricity: 0,
    argPeriRad: 0,
    periodSec: hours * 3_600,
    periodSource: "listed",
    rotationPeriodH: null,
    tidalLocked: false,
    inclinationEclipticDeg: null,
    ascendingNodeEclipticDeg: null,
    periapsisKm: axis,
    apoapsisKm: axis,
    massKg: null,
    elementsCenter: null,
    description: craft.description,
    referenceUrl: craft.referenceUrl,
    diskSrc: null,
  }
}

/**
 * Host-centered elements stay in place for the primary moon and for every
 * moon whose balance point sits inside the host. When the balance point is
 * outside the host, other moons use their stored barycenter elements.
 */
function orbitSourceForMoon(
  moon: CatalogBody,
  primaryId: string | null,
  isOutsideHost: boolean
): CatalogBody {
  const barycenter = moon.barycenter
  if (
    !isOutsideHost ||
    moon.id === primaryId ||
    !barycenter?.center ||
    barycenter.elements == null
  ) {
    return moon
  }
  return {
    ...moon,
    elements: barycenter.elements,
    center: barycenter.center,
  }
}

/**
 * One planetary system: host, moons split the same way as the size page,
 * plus spacecraft and altitude bands from the catalog.
 * Returns null when the host is missing from the snapshot or has no diameter.
 */
export function buildPlanetarySystemModel(
  json: SolarSystemJson,
  catalog: PlanetarySystemsCatalog,
  slug: SystemSlug
): PlanetarySystemModel | null {
  const entry = systemBySlug(slug)
  if (!entry) return null
  const hostBody = findHostBody(json, entry.catalogId)
  const hostSize = sphereSizeFromPhysical(hostBody?.physical)
  if (!hostBody || !hostSize) return null

  const hostMassKg = massKgFromPhysical(hostBody.physical)
  const moons = (json.categories.moons ?? []).filter(
    (moon) => moon.parent_id === entry.catalogId
  )
  const majorIds = new Set(majorMoonIdsForParent(moons, entry.catalogId))
  const primary = primaryMoonForBarycenter(moons)
  const listedOffset = positiveNumber(
    hostBody.physical?.barycenter_offset_km ?? null
  )
  const calculatedOffset = barycenterFromMasses(hostMassKg, primary)
  const offsetKm = listedOffset ?? calculatedOffset
  const isOutsideHost = offsetKm != null && offsetKm > hostSize.radiusKm

  const satellites: SystemSatellite[] = []
  let unrenderedMoonCount = 0
  for (const moon of moons) {
    const source = orbitSourceForMoon(moon, primary?.id ?? null, isOutsideHost)
    const axisKm = semiMajorKm(source)
    const category: SystemSatelliteCategory = majorIds.has(moon.id)
      ? "majorMoon"
      : moonDistanceCategory(axisKm ?? 0, hostSize.radiusKm)
    const satellite = moonToSatellite(source, category, hostMassKg)
    if (satellite) satellites.push(satellite)
    else unrenderedMoonCount += 1
  }

  const catalogEntry = catalog.systems[entry.catalogId]
  for (const craft of catalogEntry?.artificialSatellites ?? []) {
    const satellite = craftToSatellite(craft)
    if (satellite) satellites.push(satellite)
  }

  const bands: SystemOrbitalBand[] = []
  for (const band of catalogEntry?.orbitalBands ?? []) {
    const innerAlt = finiteNumber(band.innerAltitudeKm)
    const outerAlt = finiteNumber(band.outerAltitudeKm)
    if (innerAlt == null || outerAlt == null) continue
    const inner = hostSize.radiusKm + Math.min(innerAlt, outerAlt)
    const outer = hostSize.radiusKm + Math.max(innerAlt, outerAlt)
    if (!(outer > 0)) continue
    bands.push({
      id: band.id,
      name: band.name,
      innerRadiusKm: Math.max(0, inner),
      outerRadiusKm: outer,
      description: band.description ?? null,
    })
  }

  const barycenterSource: BarycenterSource =
    listedOffset != null
      ? "listed"
      : calculatedOffset != null
        ? "calculated"
        : "none"
  const fraction =
    offsetKm != null && hostSize.radiusKm > 0
      ? offsetKm / hostSize.radiusKm
      : null

  const rings = ringsFromCatalog(catalogEntry?.planetaryRings ?? [])

  const diskKind = entry.hostKind === "dwarf" ? "dwarf" : "planet"

  return {
    slug: entry.slug,
    catalogId: entry.catalogId,
    name: entry.name,
    hostKind: entry.hostKind,
    unrenderedMoonCount,
    symbolHref: systemSymbolHref(entry),
    diskSrc: fromAboveDiskSrc(entry.name, diskKind),
    host: {
      catalogId: entry.catalogId,
      name: entry.name,
      diameterKm: hostSize.diameterKm,
      radiusKm: hostSize.radiusKm,
      massKg: hostMassKg,
      gmKm3S2: positiveNumber(hostBody.physical?.GM_km3_s2 ?? null),
      rotationPeriodH: finiteNumber(
        hostBody.physical?.rotation_period_h ?? null
      ),
      obliquityDeg: finiteNumber(hostBody.physical?.obliquity_deg ?? null),
    },
    barycenter: {
      offsetKm,
      fractionOfHostRadius: fraction,
      isOutsideHost,
      primaryMoonId: primary?.id ?? null,
      source: barycenterSource,
    },
    satellites,
    bands,
    rings,
  }
}

function ringsFromCatalog(
  rings: readonly CatalogPlanetaryRing[]
): SystemRing[] {
  const out: SystemRing[] = []
  for (const ring of rings) {
    const inner = finiteNumber(ring.innerRadiusKm)
    const outer = finiteNumber(ring.outerRadiusKm)
    if (inner == null || outer == null) continue
    const innerRadiusKm = Math.min(inner, outer)
    const outerRadiusKm = Math.max(inner, outer)
    if (!(outerRadiusKm > 0)) continue
    out.push({
      id: ring.id,
      name: ring.name,
      innerRadiusKm: Math.max(0, innerRadiusKm),
      outerRadiusKm,
      shepherdMoonIds: [...(ring.shepherdMoonIds ?? [])],
      description: ring.description ?? null,
    })
  }
  return out
}

/** Local canvas id for a satellite. The page prefixes this with the system slug. */
export function satelliteLocalId(satellite: SystemSatellite): string {
  if (satellite.category === "artificial") return `craft:${satellite.id}`
  return `moon:${satellite.id}`
}

export const HOST_LOCAL_ID = "host"

export function systemBodyId(slug: string, localId: string): string {
  return `${slug}:${localId}`
}

export function splitSystemBodyId(
  id: string
): { slug: string; localId: string } | null {
  const index = id.indexOf(":")
  if (index <= 0) return null
  const slug = id.slice(0, index)
  const localId = id.slice(index + 1)
  if (!localId) return null
  return { slug, localId }
}

/**
 * Radius used to space systems side by side.
 * Skips very distant spacecraft (such as JWST at L2) so neighbors stay in view.
 */
export function systemLayoutRadiusKm(model: PlanetarySystemModel): number {
  let max = model.host.radiusKm * 4
  const skipBeyond = model.host.radiusKm * 80
  for (const satellite of model.satellites) {
    if (satellite.semiMajorAxisKm > skipBeyond) continue
    if (satellite.semiMajorAxisKm > max) max = satellite.semiMajorAxisKm
  }
  return max
}

export function sideBySideOrigins(
  models: readonly PlanetarySystemModel[]
): Record<string, { xKm: number; yKm: number }> {
  const out: Record<string, { xKm: number; yKm: number }> = {}
  let rightEdgeKm = 0
  for (let i = 0; i < models.length; i++) {
    const model = models[i]
    if (!model) continue
    const radiusKm = systemLayoutRadiusKm(model)
    if (i === 0) {
      out[model.slug] = { xKm: 0, yKm: 0 }
      rightEdgeKm = radiusKm
      continue
    }
    const previous = models[i - 1]
    const previousRadius = previous ? systemLayoutRadiusKm(previous) : 0
    const gapKm = Math.max(radiusKm, previousRadius) * 0.2
    const centerKm = rightEdgeKm + gapKm + radiusKm
    out[model.slug] = { xKm: centerKm, yKm: 0 }
    rightEdgeKm = centerKm + radiusKm
  }
  return out
}
