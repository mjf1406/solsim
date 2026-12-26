import type { DistanceBody } from "@/routes/_app/solar-system/distance/-data"

export type OrbitPathModel = "circle" | "kepler"

export type OrbitPathSampleKm = { xKm: number; yKm: number }

export type OrbitPath = {
  /**
   * Closed loop of world-space samples in km (top-down: +x right, +y down).
   * Increasing the path parameter moves counterclockwise.
   */
  samplePathKm(steps: number): OrbitPathSampleKm[]
  /** Position at fractional path parameter f in [0, 1). */
  positionAtFractionKm(f: number): OrbitPathSampleKm
}

function sampleCircleKm(
  radiusKm: number,
  steps: number,
  phaseRad: number
): OrbitPathSampleKm[] {
  const n = Math.max(8, Math.floor(steps))
  const out: OrbitPathSampleKm[] = []
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 + phaseRad
    out.push({
      xKm: radiusKm * Math.cos(t),
      yKm: -radiusKm * Math.sin(t),
    })
  }
  return out
}

export function circularOrbitPath(opts: {
  radiusKm: number
  phaseRad?: number
}): OrbitPath {
  const radiusKm = Math.max(0, opts.radiusKm)
  const phaseRad = opts.phaseRad ?? 0
  return {
    samplePathKm(steps) {
      return sampleCircleKm(radiusKm, steps, phaseRad)
    },
    positionAtFractionKm(f) {
      const t = f * Math.PI * 2 + phaseRad
      return {
        xKm: radiusKm * Math.cos(t),
        yKm: -radiusKm * Math.sin(t),
      }
    },
  }
}

function wrapAngle(angle: number): number {
  const turn = Math.PI * 2
  let value = angle % turn
  if (value < 0) value += turn
  return value
}

/** Solve Kepler's equation M = E - e sin E for the eccentric anomaly. */
function eccentricAnomaly(meanAnomaly: number, eccentricity: number): number {
  let anomaly = eccentricity < 0.8 ? meanAnomaly : Math.PI
  for (let step = 0; step < 15; step += 1) {
    const slope = 1 - eccentricity * Math.cos(anomaly)
    if (Math.abs(slope) < 1e-12) break
    const next =
      anomaly -
      (anomaly - eccentricity * Math.sin(anomaly) - meanAnomaly) / slope
    if (Math.abs(next - anomaly) < 1e-12) return next
    anomaly = next
  }
  return anomaly
}

/**
 * Ellipse with the host at one focus.
 * Time moves by mean anomaly, so the body is faster near the close end.
 * Inclination is not drawn: the canvas stays top-down in the orbital plane.
 */
export function keplerOrbitPath(opts: {
  semiMajorAxisKm: number
  eccentricity: number | null
  argOfPerihelionRad?: number | null
  longitudeOfAscendingNodeRad?: number | null
  inclinationRad?: number | null
  phaseRad?: number
}): OrbitPath {
  const a = Math.max(0, opts.semiMajorAxisKm)
  const e =
    opts.eccentricity != null && Number.isFinite(opts.eccentricity)
      ? Math.min(0.999, Math.max(0, opts.eccentricity))
      : 0
  const phaseRad = opts.phaseRad ?? 0
  const omega =
    (opts.argOfPerihelionRad ?? 0) + (opts.longitudeOfAscendingNodeRad ?? 0)

  if (e < 1e-6) {
    return circularOrbitPath({ radiusKm: a, phaseRad })
  }

  const semiMinor = a * Math.sqrt(1 - e * e)
  const cosOmega = Math.cos(omega)
  const sinOmega = Math.sin(omega)

  const pointAtEccentricAnomaly = (anomaly: number): OrbitPathSampleKm => {
    const x = a * (Math.cos(anomaly) - e)
    const y = semiMinor * Math.sin(anomaly)
    return {
      xKm: x * cosOmega - y * sinOmega,
      yKm: -(x * sinOmega + y * cosOmega),
    }
  }

  return {
    samplePathKm(steps) {
      const n = Math.max(8, Math.floor(steps))
      const out: OrbitPathSampleKm[] = []
      for (let i = 0; i < n; i++) {
        out.push(pointAtEccentricAnomaly((i / n) * Math.PI * 2))
      }
      return out
    },
    positionAtFractionKm(f) {
      const mean = wrapAngle(f * Math.PI * 2 + phaseRad)
      return pointAtEccentricAnomaly(eccentricAnomaly(mean, e))
    },
  }
}

function degToRad(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null
  return (value * Math.PI) / 180
}

/** Snapshot mean anomaly at epoch, in radians. */
export function epochMeanAnomalyRad(body: DistanceBody): number | null {
  return degToRad(body.raw?.elements?.mean_anomaly_deg)
}

/**
 * Direction of periapsis in the top-down ecliptic view.
 * Longitude of periapsis is the node plus the argument of periapsis.
 */
export function periapsisLongitudeRad(body: DistanceBody): number {
  const peri = degToRad(body.raw?.elements?.peri_deg) ?? 0
  const node = degToRad(body.raw?.elements?.node_deg) ?? 0
  return peri + node
}

/** Stable phase per body so markers don't stack at the same angle. */
export function defaultPhaseRad(body: DistanceBody): number {
  let h = 0
  const s = body.canvasId
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0
  }
  return ((h % 360) / 180) * Math.PI
}

export function buildOrbitPathForBody(
  body: DistanceBody,
  model: OrbitPathModel
): OrbitPath | null {
  if (body.kind === "star") return null

  const radiusKm =
    body.kind === "moon"
      ? (body.semiMajorAxisKm ?? body.moonOrbitKm)
      : body.semiMajorAxisKm

  if (radiusKm == null || !Number.isFinite(radiusKm) || radiusKm <= 0) {
    return null
  }

  const e = body.raw?.elements?.e ?? null

  if (model === "kepler") {
    return keplerOrbitPath({
      semiMajorAxisKm: radiusKm,
      eccentricity: e,
      argOfPerihelionRad: degToRad(body.raw?.elements?.peri_deg),
      longitudeOfAscendingNodeRad: degToRad(body.raw?.elements?.node_deg),
      phaseRad: 0,
    })
  }

  return circularOrbitPath({ radiusKm, phaseRad: 0 })
}
