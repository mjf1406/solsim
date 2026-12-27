import type { SceneState } from "@/routes/_web/teachers/diagrams/-scene-state"

import { animationFrameCount } from "./capture-clock"
import type {
  AnimationExportSettings,
  AnimationFormat,
  ExportCatalogItem,
  ExportWidth,
} from "./types"

export const CAPTURE_PROGRESS_SHARE = 0.85

export type AnimationExportJobStatus =
  | "queued"
  | "preparing"
  | "capturing"
  | "encoding"
  | "saving"
  | "done"
  | "error"

export type AnimationExportPhase = "capturing" | "encoding"

export type AnimationExportDetail = {
  phase: AnimationExportPhase
  completed: number
  total: number
  ratio: number
}

export type AnimationExportJob = {
  id: string
  item: ExportCatalogItem
  state: SceneState
  settings: AnimationExportSettings
  status: AnimationExportJobStatus
  progress: number
  completed: number
  total: number
  error: string | null
  phaseStartedAt: number | null
}

export type AnimationExportResult = {
  succeeded: string[]
  failed: Array<{ title: string; error: string }>
}

const ACTIVE_STATUSES: ReadonlySet<AnimationExportJobStatus> = new Set([
  "queued",
  "preparing",
  "capturing",
  "encoding",
  "saving",
])

export function cloneSceneState(state: SceneState): SceneState {
  return structuredClone(state)
}

export function cloneAnimationSettings(
  settings: AnimationExportSettings
): AnimationExportSettings {
  return { ...settings }
}

export function cloneCatalogItem(item: ExportCatalogItem): ExportCatalogItem {
  return structuredClone(item)
}

export function createAnimationExportJob(input: {
  item: ExportCatalogItem
  state: SceneState
  settings: AnimationExportSettings
  id?: string
}): AnimationExportJob {
  const item = cloneCatalogItem(input.item)
  const settings = cloneAnimationSettings(input.settings)
  return {
    id: input.id ?? crypto.randomUUID(),
    item,
    state: cloneSceneState(input.state),
    settings,
    status: "queued",
    progress: 0,
    completed: 0,
    total: animationFrameCount(item, settings),
    error: null,
    phaseStartedAt: null,
  }
}

export function enqueueAnimationJob(
  jobs: readonly AnimationExportJob[],
  job: AnimationExportJob
): AnimationExportJob[] {
  return [...jobs, job]
}

export function nextQueuedJob(
  jobs: readonly AnimationExportJob[]
): AnimationExportJob | undefined {
  return jobs.find((job) => job.status === "queued")
}

export function runningAnimationJob(
  jobs: readonly AnimationExportJob[]
): AnimationExportJob | undefined {
  return jobs.find(
    (job) =>
      job.status === "preparing" ||
      job.status === "capturing" ||
      job.status === "encoding" ||
      job.status === "saving"
  )
}

export function patchAnimationJob(
  jobs: readonly AnimationExportJob[],
  id: string,
  patch: Partial<AnimationExportJob>
): AnimationExportJob[] {
  return jobs.map((job) => (job.id === id ? { ...job, ...patch } : job))
}

export function activeAnimationJobs(
  jobs: readonly AnimationExportJob[]
): AnimationExportJob[] {
  return jobs.filter((job) => ACTIVE_STATUSES.has(job.status))
}

export function queuedAnimationJobs(
  jobs: readonly AnimationExportJob[]
): AnimationExportJob[] {
  return jobs.filter((job) => job.status === "queued")
}

export function jobForCatalogItem(
  jobs: readonly AnimationExportJob[],
  itemId: string
): AnimationExportJob | undefined {
  return (
    runningAnimationJob(jobs.filter((job) => job.item.id === itemId)) ??
    jobs.find((job) => job.item.id === itemId && job.status === "queued")
  )
}

export function animationExportRatio(
  phase: AnimationExportPhase,
  completed: number,
  total: number
): number {
  const inner = total <= 0 ? 0 : Math.max(0, Math.min(1, completed / total))
  if (phase === "capturing") return inner * CAPTURE_PROGRESS_SHARE
  return CAPTURE_PROGRESS_SHARE + inner * (1 - CAPTURE_PROGRESS_SHARE)
}

export function animationPercent(progress: number): number {
  return Math.max(0, Math.min(100, Math.round(progress * 100)))
}

export function animationFormatLabel(format: AnimationFormat): string {
  return format.toUpperCase()
}

export function animationResolutionLabel(width: ExportWidth): string {
  const height = Math.round((width * 9) / 16)
  return `${width}×${height}`
}

export function animationExportPhaseLabel(job: AnimationExportJob): string {
  if (job.status === "queued") return "Waiting in queue"
  if (job.status === "preparing") return "Preparing preview"
  if (job.status === "capturing") {
    const current = Math.min(job.total, Math.max(1, job.completed || 1))
    return `Capturing frame ${current} of ${job.total}`
  }
  if (job.status === "encoding") {
    return `Encoding ${animationFormatLabel(job.settings.format)}`
  }
  if (job.status === "saving") return "Starting download"
  if (job.status === "done") return "Download started"
  return job.error ?? "Export failed."
}

export function animationExportMetaLabel(job: AnimationExportJob): string {
  return `${animationFormatLabel(job.settings.format)} · ${animationResolutionLabel(job.settings.width)} · ${job.settings.fps} fps`
}

export function animationQueueSummary(
  waiting: readonly AnimationExportJob[]
): string | null {
  if (waiting.length === 0) return null
  if (waiting.length === 1) return "1 more waiting"
  return `${waiting.length} more waiting`
}

const MIN_ETA_FRAMES = 2

function remainingPhaseSeconds(
  completed: number,
  total: number,
  phaseStartedAt: number,
  now: number
): number | null {
  if (completed < MIN_ETA_FRAMES) return null
  const elapsedSec = (now - phaseStartedAt) / 1000
  if (elapsedSec <= 0) return null
  const remainingFrames = Math.max(0, total - completed)
  return remainingFrames / (completed / elapsedSec)
}

export function animationExportEtaSeconds(
  job: AnimationExportJob,
  now: number
): number | null {
  if (job.status === "saving") return 0
  if (job.phaseStartedAt == null) return null

  if (job.status === "capturing") {
    const remainingCapture = remainingPhaseSeconds(
      job.completed,
      job.total,
      job.phaseStartedAt,
      now
    )
    if (remainingCapture == null) return null
    if (job.settings.format === "webm") {
      return remainingCapture + job.total / Math.max(1, job.settings.fps)
    }
    return remainingCapture
  }

  if (job.status === "encoding") {
    return remainingPhaseSeconds(
      job.completed,
      job.total,
      job.phaseStartedAt,
      now
    )
  }

  return null
}

export function formatAnimationExportEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 5) {
    return "A few seconds remaining"
  }
  if (seconds < 60) {
    return `About ${Math.max(5, Math.round(seconds))} seconds remaining`
  }
  const minutes = Math.max(1, Math.round(seconds / 60))
  return minutes === 1
    ? "About 1 minute remaining"
    : `About ${minutes} minutes remaining`
}

export function animationExportEtaLabel(
  job: AnimationExportJob,
  now: number
): string {
  if (job.status === "saving") return "Starting download"
  const seconds = animationExportEtaSeconds(job, now)
  if (seconds == null) return "Estimating time remaining…"
  return formatAnimationExportEta(seconds)
}

export function animationResultTitle(result: AnimationExportResult): string {
  if (result.failed.length === 0) {
    if (result.succeeded.length === 1) {
      return `Downloaded ${result.succeeded[0]}`
    }
    return `Downloaded ${result.succeeded.length} animations`
  }
  if (result.succeeded.length === 0) {
    return result.failed[0]?.error ?? "Export failed."
  }
  return `Downloaded ${result.succeeded.length}, ${result.failed.length} failed`
}
