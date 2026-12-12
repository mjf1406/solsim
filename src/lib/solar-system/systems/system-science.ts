import { isTidallyLocked } from "./system-time"
import {
  satelliteLocalId,
  type PlanetarySystemModel,
  type SystemRing,
  type SystemSatellite,
  type SystemSatelliteCategory,
} from "./system-model"

/** Moons at least this wide are checked for period ratios. Tiny moons make accidental matches. */
const RESONANCE_MIN_DIAMETER_KM = 100
/** 1:2 and 3:2 must land within 0.8%. Wider ratios such as 1:5 use a tighter bar. */
const RESONANCE_TOLERANCE = 0.008
const RESONANCE_TIGHT_TOLERANCE = 0.004
const EQUATOR_MATCH_DEG = 12
const REGULAR_MUTUAL_DEG = 10
const IRREGULAR_MUTUAL_DEG = 20
const REGULAR_ECCENTRICITY = 0.05
const IRREGULAR_ECCENTRICITY = 0.1
const REFERENCE_ECCENTRICITY = 0.1

const RESONANCE_RATIOS: readonly [number, number][] = [
  [1, 2],
  [1, 3],
  [1, 4],
  [1, 5],
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [4, 5],
]

export type MoonClass = "regular" | "irregular" | "unclassified"
export type OrbitDirection = "prograde" | "retrograde" | "unknown"
export type SpeedBasis = "vis-viva" | "period-and-distance"

export type ResonanceChain = {
  /** Smallest integer ratio, shortest period first, such as "1:2:4". */
  label: string
  memberIds: string[]
}

export type AnalyzedMoon = {
  id: string
  name: string
  localId: string
  category: SystemSatelliteCategory
  diameterKm: number
  semiMajorAxisKm: number
  eccentricity: number
  periodSec: number
  periodListed: boolean
  rotationPeriodH: number | null
  tidalLocked: boolean
  /**
   * True when the moon's elements are measured from the host center while the
   * system balance point sits outside the host. Those elements are not used
   * for shape, order, resonance, or speed.
   */
  hostFrameDistorted: boolean
  inclinationEclipticDeg: number | null
  ascendingNodeEclipticDeg: number | null
  /** Tilt relative to the inner-moon plane. Null when that plane is unknown. */
  mutualInclinationDeg: number | null
  moonClass: MoonClass
  direction: OrbitDirection
  periapsisKm: number | null
  apoapsisKm: number | null
  periSpeedKmS: number | null
  apoSpeedKmS: number | null
  /** Speed on a circular orbit at the semi-major axis. */
  circularSpeedKmS: number | null
  speedBasis: SpeedBasis | null
}

export type SystemScience = {
  moons: AnalyzedMoon[]
  naturalMoons: AnalyzedMoon[]
  /** Natural moons whose elements are safe to teach from. */
  usableMoons: AnalyzedMoon[]
  artificial: SystemSatellite[]
  referenceMoonId: string | null
  /** Inner-moon plane lines up with the host's equator. */
  planesMatchEquator: boolean
  /**
   * True only when the host's equator is a safe stand-in for spin direction:
   * the tilt is modest, the spin is not backwards, and the inner moons follow it.
   */
  canClassifyDirection: boolean
  /** Host spin period matches the primary moon's orbit, and that moon is locked. */
  hostMutuallyLocked: boolean
  resonances: ResonanceChain[]
  rings: SystemRing[]
}

type AngleMoon = {
  id: string
  inclinationEclipticDeg: number
  ascendingNodeEclipticDeg: number
}

function rad(degrees: number): number {
  return (degrees * Math.PI) / 180
}

function deg(radians: number): number {
  return (radians * 180) / Math.PI
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const next = x % y
    x = y
    y = next
  }
  return x || 1
}

export function mutualInclinationDeg(a: AngleMoon, b: AngleMoon): number {
  const i1 = rad(a.inclinationEclipticDeg)
  const i2 = rad(b.inclinationEclipticDeg)
  const dNode = rad(a.ascendingNodeEclipticDeg - b.ascendingNodeEclipticDeg)
  const cosine =
    Math.cos(i1) * Math.cos(i2) + Math.sin(i1) * Math.sin(i2) * Math.cos(dNode)
  return deg(Math.acos(clamp(cosine, -1, 1)))
}

/**
 * Elements taken from the host's center are unreliable when the balance point
 * sits outside the host. The primary moon is the pair that defines that point,
 * so its elements stay usable.
 */
export function hasHostCentricBarycenterDistortion(
  model: PlanetarySystemModel,
  satellite: SystemSatellite
): boolean {
  if (!model.barycenter.isOutsideHost) return false
  if (satellite.category === "artificial") return false
  if (satellite.id === model.barycenter.primaryMoonId) return false
  const center = satellite.elementsCenter
  if (!center) return false
  return center === `500@${model.host.catalogId}`
}

function hasOrbitAngles(
  satellite: SystemSatellite
): satellite is SystemSatellite & AngleMoon {
  return (
    satellite.inclinationEclipticDeg != null &&
    satellite.ascendingNodeEclipticDeg != null &&
    Number.isFinite(satellite.inclinationEclipticDeg) &&
    Number.isFinite(satellite.ascendingNodeEclipticDeg)
  )
}

function findEquatorialReference(
  moons: readonly SystemSatellite[],
  distorted: ReadonlySet<string>
): SystemSatellite | null {
  const candidates = moons.filter(
    (moon): moon is SystemSatellite & AngleMoon =>
      moon.category !== "artificial" &&
      !distorted.has(moon.id) &&
      hasOrbitAngles(moon) &&
      moon.diameterKm != null &&
      moon.diameterKm > 0 &&
      moon.eccentricity < REFERENCE_ECCENTRICITY
  )
  if (candidates.length === 0) return null

  let bestCluster: SystemSatellite[] = []
  for (const seed of candidates) {
    const cluster = candidates.filter(
      (other) => mutualInclinationDeg(seed, other) < REGULAR_MUTUAL_DEG
    )
    const seedSize = cluster.reduce(
      (max, moon) => Math.max(max, moon.diameterKm ?? 0),
      0
    )
    const bestSize = bestCluster.reduce(
      (max, moon) => Math.max(max, moon.diameterKm ?? 0),
      0
    )
    if (
      cluster.length > bestCluster.length ||
      (cluster.length === bestCluster.length && seedSize > bestSize)
    ) {
      bestCluster = cluster
    }
  }
  if (bestCluster.length === 0) return null
  return bestCluster.reduce((largest, moon) =>
    (moon.diameterKm ?? 0) > (largest.diameterKm ?? 0) ? moon : largest
  )
}

function classifyMoon(
  moon: SystemSatellite,
  mutual: number | null,
  distorted: boolean
): MoonClass {
  if (distorted || mutual == null || moon.category === "artificial") {
    return "unclassified"
  }
  if (mutual < REGULAR_MUTUAL_DEG && moon.eccentricity < REGULAR_ECCENTRICITY) {
    return "regular"
  }
  if (
    mutual >= IRREGULAR_MUTUAL_DEG ||
    moon.eccentricity >= IRREGULAR_ECCENTRICITY
  ) {
    return "irregular"
  }
  return "unclassified"
}

function visVivaSpeedKmS(
  gmKm3S2: number,
  semiMajorAxisKm: number,
  radiusKm: number
): number | null {
  if (!(gmKm3S2 > 0) || !(semiMajorAxisKm > 0) || !(radiusKm > 0)) return null
  const squared = gmKm3S2 * (2 / radiusKm - 1 / semiMajorAxisKm)
  if (!(squared > 0)) return null
  return Math.sqrt(squared)
}

function circularSpeedFromGravity(
  gmKm3S2: number,
  semiMajorAxisKm: number
): number | null {
  if (!(gmKm3S2 > 0) || !(semiMajorAxisKm > 0)) return null
  return Math.sqrt(gmKm3S2 / semiMajorAxisKm)
}

function circularSpeedFromPeriod(
  semiMajorAxisKm: number,
  periodSec: number
): number | null {
  if (!(semiMajorAxisKm > 0) || !(periodSec > 0)) return null
  return (2 * Math.PI * semiMajorAxisKm) / periodSec
}

type RatioHit = {
  shorterId: string
  longerId: string
  shortMultiple: number
  longMultiple: number
}

function toleranceFor(shortMultiple: number, longMultiple: number): number {
  return Math.max(shortMultiple, longMultiple) >= 4
    ? RESONANCE_TIGHT_TOLERANCE
    : RESONANCE_TOLERANCE
}

function matchRatio(
  longOverShort: number
): { shortMultiple: number; longMultiple: number } | null {
  let best: {
    shortMultiple: number
    longMultiple: number
    error: number
  } | null = null
  for (const [shortMultiple, longMultiple] of RESONANCE_RATIOS) {
    const target = longMultiple / shortMultiple
    const error = Math.abs(longOverShort - target) / target
    if (error > toleranceFor(shortMultiple, longMultiple)) continue
    if (best == null || error < best.error) {
      best = { shortMultiple, longMultiple, error }
    }
  }
  return best
}

function resonanceCandidates(
  moons: readonly AnalyzedMoon[],
  reference: AnalyzedMoon | null
): AnalyzedMoon[] {
  const regularAxes = moons
    .filter((moon) => moon.moonClass === "regular")
    .map((moon) => moon.semiMajorAxisKm)
  const outerLimit =
    Math.max(reference?.semiMajorAxisKm ?? 0, ...regularAxes, 0) * 8
  return moons.filter((moon) => {
    if (
      moon.hostFrameDistorted ||
      !moon.periodListed ||
      !(moon.periodSec > 0)
    ) {
      return false
    }
    if ((moon.diameterKm ?? 0) < RESONANCE_MIN_DIAMETER_KM) return false
    if (outerLimit > 0 && moon.semiMajorAxisKm > outerLimit) return false
    if (moon.moonClass === "regular") return true
    if (moon.moonClass !== "unclassified") return false
    if (moon.eccentricity >= 0.2) return false
    if (moon.mutualInclinationDeg != null && moon.mutualInclinationDeg >= 25) {
      return false
    }
    return true
  })
}

function buildResonanceChains(
  moons: readonly AnalyzedMoon[]
): ResonanceChain[] {
  const hits: RatioHit[] = []
  const ordered = [...moons].sort((a, b) => a.periodSec - b.periodSec)
  for (let i = 0; i < ordered.length; i++) {
    for (let j = i + 1; j < ordered.length; j++) {
      const shorter = ordered[i]
      const longer = ordered[j]
      if (!shorter || !longer || !(shorter.periodSec > 0)) continue
      const matched = matchRatio(longer.periodSec / shorter.periodSec)
      if (!matched) continue
      hits.push({
        shorterId: shorter.id,
        longerId: longer.id,
        shortMultiple: matched.shortMultiple,
        longMultiple: matched.longMultiple,
      })
    }
  }
  if (hits.length === 0) return []

  const neighbors = new Map<string, RatioHit[]>()
  for (const hit of hits) {
    const shortList = neighbors.get(hit.shorterId) ?? []
    shortList.push(hit)
    neighbors.set(hit.shorterId, shortList)
    const longList = neighbors.get(hit.longerId) ?? []
    longList.push(hit)
    neighbors.set(hit.longerId, longList)
  }

  const seen = new Set<string>()
  const chains: ResonanceChain[] = []
  for (const startId of neighbors.keys()) {
    if (seen.has(startId)) continue
    const component: string[] = []
    const queue = [startId]
    seen.add(startId)
    while (queue.length > 0) {
      const id = queue.shift()
      if (!id) continue
      component.push(id)
      for (const hit of neighbors.get(id) ?? []) {
        const other = hit.shorterId === id ? hit.longerId : hit.shorterId
        if (seen.has(other)) continue
        seen.add(other)
        queue.push(other)
      }
    }
    const chain = chainFromComponent(component, hits, moons)
    if (chain) chains.push(chain)
  }

  chains.sort((a, b) => b.memberIds.length - a.memberIds.length)
  return chains
}

type Rational = { num: number; den: number }

function multiplyRatio(value: Rational, num: number, den: number): Rational {
  const divisor = gcd(value.num * num, value.den * den)
  return {
    num: (value.num * num) / divisor,
    den: (value.den * den) / divisor,
  }
}

function ratiosEqual(a: Rational, b: Rational): boolean {
  return a.num * b.den === b.num * a.den
}

function chainFromComponent(
  component: readonly string[],
  hits: readonly RatioHit[],
  moons: readonly AnalyzedMoon[]
): ResonanceChain | null {
  if (component.length < 2) return null
  const byId = new Map(moons.map((moon) => [moon.id, moon]))
  const members = component
    .map((id) => byId.get(id))
    .filter((moon): moon is AnalyzedMoon => moon != null)
    .sort((a, b) => a.periodSec - b.periodSec)
  const start = members[0]
  if (!start) return null

  const assigned = new Map<string, Rational>([[start.id, { num: 1, den: 1 }]])
  const pending = new Set(members.slice(1).map((moon) => moon.id))
  let guard = 0
  while (pending.size > 0 && guard < members.length * members.length) {
    guard += 1
    let progressed = false
    for (const hit of hits) {
      const short = assigned.get(hit.shorterId)
      const long = assigned.get(hit.longerId)
      if (short && pending.has(hit.longerId)) {
        assigned.set(
          hit.longerId,
          multiplyRatio(short, hit.longMultiple, hit.shortMultiple)
        )
        pending.delete(hit.longerId)
        progressed = true
      } else if (long && pending.has(hit.shorterId)) {
        assigned.set(
          hit.shorterId,
          multiplyRatio(long, hit.shortMultiple, hit.longMultiple)
        )
        pending.delete(hit.shorterId)
        progressed = true
      } else if (short && long) {
        const expected = multiplyRatio(
          short,
          hit.longMultiple,
          hit.shortMultiple
        )
        if (!ratiosEqual(expected, long)) return null
      }
    }
    if (!progressed) break
  }
  if (pending.size > 0) return null

  let scale = 1
  for (const ratio of assigned.values()) {
    scale = (scale * ratio.den) / gcd(scale, ratio.den)
  }
  const integers = members.map((moon) => {
    const ratio = assigned.get(moon.id)
    if (!ratio || ratio.den === 0) return null
    return (ratio.num * scale) / ratio.den
  })
  if (integers.some((value) => value == null || !Number.isInteger(value)))
    return null
  const whole = integers as number[]
  const shared = whole.reduce(
    (divisor, value) => gcd(divisor, value),
    whole[0] ?? 1
  )
  const reduced = whole.map((value) => value / shared)
  return {
    label: reduced.join(":"),
    memberIds: members.map((moon) => moon.id),
  }
}

function analyzeSpeeds(
  model: PlanetarySystemModel,
  satellite: SystemSatellite,
  distorted: boolean
): Pick<
  AnalyzedMoon,
  "periSpeedKmS" | "apoSpeedKmS" | "circularSpeedKmS" | "speedBasis"
> {
  if (
    distorted ||
    !(satellite.semiMajorAxisKm > 0) ||
    !(satellite.periodSec > 0)
  ) {
    return {
      periSpeedKmS: null,
      apoSpeedKmS: null,
      circularSpeedKmS: null,
      speedBasis: null,
    }
  }
  const gm = model.host.gmKm3S2
  const peri = satellite.periapsisKm
  const apo = satellite.apoapsisKm
  if (gm != null && peri != null && apo != null) {
    return {
      periSpeedKmS: visVivaSpeedKmS(gm, satellite.semiMajorAxisKm, peri),
      apoSpeedKmS: visVivaSpeedKmS(gm, satellite.semiMajorAxisKm, apo),
      circularSpeedKmS: circularSpeedFromGravity(gm, satellite.semiMajorAxisKm),
      speedBasis: "vis-viva",
    }
  }
  if (satellite.eccentricity >= 0.25 || satellite.periodSource !== "listed") {
    return {
      periSpeedKmS: null,
      apoSpeedKmS: null,
      circularSpeedKmS: null,
      speedBasis: null,
    }
  }
  const circularSpeedKmS = circularSpeedFromPeriod(
    satellite.semiMajorAxisKm,
    satellite.periodSec
  )
  if (circularSpeedKmS == null) {
    return {
      periSpeedKmS: null,
      apoSpeedKmS: null,
      circularSpeedKmS: null,
      speedBasis: null,
    }
  }
  return {
    periSpeedKmS: null,
    apoSpeedKmS: null,
    circularSpeedKmS,
    speedBasis: "period-and-distance",
  }
}

/** Circular speed from a listed period and distance. Used for spacecraft. */
export function listedCircularSpeedKmS(
  semiMajorAxisKm: number,
  periodSec: number
): number | null {
  return circularSpeedFromPeriod(semiMajorAxisKm, periodSec)
}

export function analyzeSystem(model: PlanetarySystemModel): SystemScience {
  const natural = model.satellites.filter(
    (satellite) => satellite.category !== "artificial"
  )
  const distorted = new Set(
    natural
      .filter((satellite) =>
        hasHostCentricBarycenterDistortion(model, satellite)
      )
      .map((satellite) => satellite.id)
  )
  const reference = findEquatorialReference(natural, distorted)
  const obliquity = model.host.obliquityDeg
  const planesMatchEquator =
    reference != null &&
    reference.inclinationEclipticDeg != null &&
    obliquity != null &&
    Math.abs(reference.inclinationEclipticDeg - obliquity) < EQUATOR_MATCH_DEG
  const canClassifyDirection =
    planesMatchEquator &&
    obliquity != null &&
    obliquity >= 0 &&
    obliquity < 45 &&
    model.host.rotationPeriodH != null &&
    model.host.rotationPeriodH > 0

  const moons: AnalyzedMoon[] = natural.map((satellite) => {
    const hostFrameDistorted = distorted.has(satellite.id)
    const mutual =
      !hostFrameDistorted &&
      reference &&
      hasOrbitAngles(satellite) &&
      hasOrbitAngles(reference)
        ? mutualInclinationDeg(satellite, reference)
        : null
    const speeds = analyzeSpeeds(model, satellite, hostFrameDistorted)
    let direction: OrbitDirection = "unknown"
    if (canClassifyDirection && mutual != null && !hostFrameDistorted) {
      direction = mutual >= 90 ? "retrograde" : "prograde"
    }
    const tidalLocked =
      !hostFrameDistorted &&
      isTidallyLocked(satellite.rotationPeriodH, satellite.periodSec)
    return {
      id: satellite.id,
      name: satellite.name,
      localId: satelliteLocalId(satellite),
      category: satellite.category,
      diameterKm: satellite.diameterKm ?? 0,
      semiMajorAxisKm: satellite.semiMajorAxisKm,
      eccentricity: satellite.eccentricity,
      periodSec: satellite.periodSec,
      periodListed:
        satellite.periodSource === "listed" && satellite.periodSec > 0,
      rotationPeriodH: satellite.rotationPeriodH,
      tidalLocked,
      hostFrameDistorted,
      inclinationEclipticDeg: satellite.inclinationEclipticDeg,
      ascendingNodeEclipticDeg: satellite.ascendingNodeEclipticDeg,
      mutualInclinationDeg: mutual,
      moonClass: classifyMoon(satellite, mutual, hostFrameDistorted),
      direction,
      periapsisKm: hostFrameDistorted ? null : satellite.periapsisKm,
      apoapsisKm: hostFrameDistorted ? null : satellite.apoapsisKm,
      ...speeds,
      speedBasis: hostFrameDistorted ? null : speeds.speedBasis,
    }
  })

  const usableMoons = moons.filter(
    (moon) =>
      !moon.hostFrameDistorted &&
      moon.periodSec > 0 &&
      moon.semiMajorAxisKm > 0 &&
      moon.diameterKm > 0
  )
  const byId = new Map(moons.map((moon) => [moon.id, moon]))
  const referenceMoon = reference ? (byId.get(reference.id) ?? null) : null
  const primary = model.barycenter.primaryMoonId
    ? (byId.get(model.barycenter.primaryMoonId) ?? null)
    : null
  const hostMutuallyLocked =
    primary != null &&
    !primary.hostFrameDistorted &&
    primary.tidalLocked &&
    isTidallyLocked(model.host.rotationPeriodH, primary.periodSec)

  return {
    moons,
    naturalMoons: moons,
    usableMoons,
    artificial: model.satellites.filter(
      (satellite) => satellite.category === "artificial"
    ),
    referenceMoonId: reference?.id ?? null,
    planesMatchEquator,
    canClassifyDirection,
    hostMutuallyLocked,
    resonances: buildResonanceChains(
      resonanceCandidates(usableMoons, referenceMoon)
    ),
    rings: model.rings,
  }
}

export function moonById(
  science: SystemScience,
  id: string | null | undefined
): AnalyzedMoon | undefined {
  if (!id) return undefined
  return science.moons.find((moon) => moon.id === id)
}
