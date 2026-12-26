import {
  circularOrbitPath,
  keplerOrbitPath,
  type OrbitPath,
} from "@/lib/solar-system/orbits/orbit-path-sample"
import type { OrbitPathModel } from "@/lib/solar-system/orbits/orbit-path-sample"

import { rotationOmegaRadPerSimSec } from "./system-time"

export type KmPoint = { xKm: number; yKm: number }

export type PoseSatellite = {
  id: string
  semiMajorAxisKm: number
  eccentricity: number
  argPeriRad: number
  periodSec: number
  rotationPeriodH: number | null
  tidalLocked: boolean
  phaseRad: number
  /** True when the satellite travels clockwise on the top-down map. */
  retrograde?: boolean
}

export type PlacedSatellite = {
  id: string
  xKm: number
  yKm: number
  spinRad: number
  tidalLocked: boolean
  /** Orbit samples are relative to the host center, not the barycenter. */
  orbit: OrbitPath
}

export type SystemPoses = {
  hostXKm: number
  hostYKm: number
  hostSpinRad: number
  /** Radius of the host's path around the barycenter. 0 when the mode is off. */
  wobbleRadiusKm: number
  satellites: PlacedSatellite[]
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback
}

function timeFraction(
  periodSec: number,
  simTimeSec: number,
  revolutionEnabled: boolean,
  retrograde: boolean
): number {
  if (!revolutionEnabled || !(periodSec > 0) || !Number.isFinite(simTimeSec)) {
    return 0
  }
  const fraction = (simTimeSec / periodSec) % 1
  const wrapped = fraction < 0 ? fraction + 1 : fraction
  if (!retrograde) return wrapped
  const reversed = (1 - wrapped) % 1
  return reversed < 0 ? reversed + 1 : reversed
}

function orbitFor(sat: PoseSatellite, model: OrbitPathModel): OrbitPath {
  const radiusKm = Math.max(0, finiteOr(sat.semiMajorAxisKm, 0))
  if (model === "kepler") {
    return keplerOrbitPath({
      semiMajorAxisKm: radiusKm,
      eccentricity: sat.eccentricity,
      argOfPerihelionRad: sat.argPeriRad,
      phaseRad: sat.phaseRad,
    })
  }
  return circularOrbitPath({ radiusKm, phaseRad: sat.phaseRad })
}

function localOffsetKm(
  sat: PoseSatellite,
  model: OrbitPathModel,
  simTimeSec: number,
  revolutionEnabled: boolean
): { point: KmPoint; orbit: OrbitPath } {
  const orbit = orbitFor(sat, model)
  const point = orbit.positionAtFractionKm(
    timeFraction(
      sat.periodSec,
      simTimeSec,
      revolutionEnabled,
      sat.retrograde === true
    )
  )
  return { point, orbit }
}

/**
 * Places the host and its satellites.
 * With barycenter mode on, the host sits opposite the primary moon, at
 * `barycenterOffsetKm` from the origin. Other satellites stay glued to the
 * host's moving center.
 */
export function posesAtSimTime(opts: {
  hostRotationPeriodH: number | null
  barycenterOffsetKm: number | null
  primarySatelliteId: string | null
  barycenterEnabled: boolean
  revolutionEnabled: boolean
  rotationEnabled: boolean
  orbitModel: OrbitPathModel
  simTimeSec: number
  satellites: readonly PoseSatellite[]
  /** When set and rotation is on, the host's face stays aimed at this moon. */
  hostLockedToSatelliteId?: string | null
}): SystemPoses {
  const placed = opts.satellites.map((sat) => {
    const local = localOffsetKm(
      sat,
      opts.orbitModel,
      opts.simTimeSec,
      opts.revolutionEnabled
    )
    return { sat, ...local }
  })

  const offset =
    opts.barycenterOffsetKm != null &&
    Number.isFinite(opts.barycenterOffsetKm) &&
    opts.barycenterOffsetKm > 0
      ? opts.barycenterOffsetKm
      : 0

  let hostXKm = 0
  let hostYKm = 0
  let wobbleRadiusKm = 0

  if (opts.barycenterEnabled && offset > 0 && opts.primarySatelliteId) {
    const primary = placed.find((row) => row.sat.id === opts.primarySatelliteId)
    if (primary) {
      const dx = primary.point.xKm
      const dy = primary.point.yKm
      const distance = Math.hypot(dx, dy)
      if (distance > 0) {
        hostXKm = (-offset * dx) / distance
        hostYKm = (-offset * dy) / distance
        wobbleRadiusKm = offset
      }
    }
  }

  const hostOmega = rotationOmegaRadPerSimSec(opts.hostRotationPeriodH)
  // CSS rotate() is clockwise for a positive angle. Negate so prograde spin
  // matches the counterclockwise top-down orbit.
  let hostSpinRad = opts.rotationEnabled ? -hostOmega * opts.simTimeSec : 0
  const lockedId = opts.hostLockedToSatelliteId
  if (opts.rotationEnabled && lockedId) {
    const partner = placed.find((row) => row.sat.id === lockedId)
    if (partner) {
      const partnerXKm = hostXKm + partner.point.xKm
      const partnerYKm = hostYKm + partner.point.yKm
      hostSpinRad = Math.atan2(partnerYKm - hostYKm, partnerXKm - hostXKm)
    }
  }

  const satellites: PlacedSatellite[] = placed.map((row) => {
    const xKm = hostXKm + row.point.xKm
    const yKm = hostYKm + row.point.yKm
    let spinRad = 0
    if (row.sat.tidalLocked && opts.rotationEnabled) {
      spinRad = Math.atan2(hostYKm - yKm, hostXKm - xKm)
    } else if (opts.rotationEnabled) {
      spinRad =
        -rotationOmegaRadPerSimSec(row.sat.rotationPeriodH) * opts.simTimeSec
    }
    return {
      id: row.sat.id,
      xKm,
      yKm,
      spinRad,
      tidalLocked: row.sat.tidalLocked,
      orbit: row.orbit,
    }
  })

  return { hostXKm, hostYKm, hostSpinRad, wobbleRadiusKm, satellites }
}

/**
 * True when a drawn orbit sits inside the enlarged host disk.
 * Happens when Size is zoomed in farther than Distance.
 */
export function anyOrbitInsideHostDisk(opts: {
  hostRadiusKm: number
  pxPerKmSize: number
  pxPerKmDistance: number
  orbitRadiiKm: readonly number[]
}): boolean {
  const { hostRadiusKm, pxPerKmSize, pxPerKmDistance, orbitRadiiKm } = opts
  if (!(hostRadiusKm > 0) || !(pxPerKmSize > 0) || !(pxPerKmDistance > 0)) {
    return false
  }
  const hostRadiusPx = hostRadiusKm * pxPerKmSize
  for (const radiusKm of orbitRadiiKm) {
    if (!(radiusKm > 0) || !Number.isFinite(radiusKm)) continue
    if (radiusKm * pxPerKmDistance < hostRadiusPx) return true
  }
  return false
}
