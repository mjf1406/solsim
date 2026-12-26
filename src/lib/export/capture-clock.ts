import {
  SYNODIC_TEACHING_DAYS,
  wrapMoonDay,
} from "@/lib/solar-system/moon/moon-phase-model"
import { TILT_YEAR_DAYS } from "@/lib/solar-system/tilt/tilt-model"

import type { AnimationExportSettings, ExportCatalogItem } from "./types"

export type ExportCapture = {
  frameIndex: number
  frameCount: number
  fps: number
  speed: number
}

export function wrapYearDay(day: number): number {
  if (!Number.isFinite(day)) return 1
  let next = day
  while (next > TILT_YEAR_DAYS) next -= TILT_YEAR_DAYS
  while (next < 1) next += TILT_YEAR_DAYS
  return next
}

export function animationDurationSec(
  item: ExportCatalogItem,
  speed: number
): number {
  const base = item.animation?.durationSec ?? 6
  const safeSpeed = speed > 0 ? speed : 1
  return base / safeSpeed
}

export function animationFrameCount(
  item: ExportCatalogItem,
  settings: Pick<AnimationExportSettings, "fps" | "speed">
): number {
  return Math.max(
    2,
    Math.round(animationDurationSec(item, settings.speed) * settings.fps)
  )
}

export function captureProgress(capture: ExportCapture): number {
  if (capture.frameCount <= 0) return 0
  return capture.frameIndex / capture.frameCount
}

export function captureElapsedSec(capture: ExportCapture): number {
  return capture.frameIndex / Math.max(1, capture.fps)
}

export function seasonsCaptureDay(
  startDay: number,
  capture: ExportCapture
): number {
  return wrapYearDay(startDay + captureProgress(capture) * TILT_YEAR_DAYS)
}

export function moonCaptureDay(
  startDay: number,
  capture: ExportCapture
): number {
  return wrapMoonDay(
    startDay + captureProgress(capture) * SYNODIC_TEACHING_DAYS
  )
}

export function simCaptureTimeSec(
  startSec: number,
  simSecondsPerWallSecond: number,
  capture: ExportCapture
): number {
  return (
    startSec +
    captureElapsedSec(capture) * simSecondsPerWallSecond * capture.speed
  )
}

export function travelCaptureKm(
  kmPerSecond: number,
  capture: ExportCapture,
  endKm: number
): number {
  const km = captureElapsedSec(capture) * kmPerSecond * capture.speed
  if (endKm > 0) return Math.min(endKm, Math.max(0, km))
  return Math.max(0, km)
}
