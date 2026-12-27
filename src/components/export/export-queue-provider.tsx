/* oxlint-disable react-refresh/only-export-components -- provider exports the queue hook */
import {
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import type { ExportCapture } from "@/lib/export/capture-clock"
import {
  activeAnimationJobs,
  createAnimationExportJob,
  enqueueAnimationJob,
  jobForCatalogItem,
  nextQueuedJob,
  patchAnimationJob,
  queuedAnimationJobs,
  runningAnimationJob,
  type AnimationExportJob,
  type AnimationExportResult,
} from "@/lib/export/export-queue"
import { loadExportData } from "@/lib/export/load-data"
import {
  downloadAnimation,
  EXPORT_STAGE_HEIGHT,
  EXPORT_STAGE_WIDTH,
} from "@/lib/export/run-export"
import { stepExportCapture } from "@/lib/export/step-capture"
import type {
  AnimationExportSettings,
  ExportCatalogItem,
  ExportData,
} from "@/lib/export/types"
import type { SceneState } from "@/routes/_web/teachers/diagrams/-scene-state"

import { ExportStatusToast } from "./export-status-toast"

const ExportScene = lazy(async () => {
  const module =
    await import("@/routes/_web/teachers/diagrams/-components/export-scene")
  return { default: module.ExportScene }
})

type ExportQueueContextValue = {
  jobs: AnimationExportJob[]
  enqueueAnimation: (input: {
    item: ExportCatalogItem
    state: SceneState
    settings: AnimationExportSettings
  }) => void
  jobForItem: (itemId: string) => AnimationExportJob | undefined
}

const ExportQueueContext = createContext<ExportQueueContextValue | null>(null)

export function useExportQueue(): ExportQueueContextValue {
  const value = useContext(ExportQueueContext)
  if (!value) {
    throw new Error("useExportQueue must be used within ExportQueueProvider")
  }
  return value
}

async function waitForExportRoot(stageRef: {
  current: HTMLDivElement | null
}): Promise<HTMLElement> {
  const started = Date.now()
  while (Date.now() - started < 8000) {
    await new Promise((resolve) => requestAnimationFrame(resolve))
    const root =
      stageRef.current?.querySelector<HTMLElement>("[data-export-root]")
    if (root) {
      await new Promise((resolve) => setTimeout(resolve, 250))
      return root
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error("The export preview did not load.")
}

export function ExportQueueProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<AnimationExportJob[]>([])
  const [result, setResult] = useState<AnimationExportResult | null>(null)
  const [stageJob, setStageJob] = useState<AnimationExportJob | null>(null)
  const [stageData, setStageData] = useState<ExportData | null>(null)
  const [capture, setCapture] = useState<ExportCapture | null>(null)
  const [runTick, setRunTick] = useState(0)
  const jobsRef = useRef(jobs)
  const stageRef = useRef<HTMLDivElement>(null)
  const dataRef = useRef<ExportData | null>(null)
  const runLockRef = useRef(false)
  const batchRef = useRef<AnimationExportResult>({
    succeeded: [],
    failed: [],
  })

  jobsRef.current = jobs

  const replaceJobs = useCallback((next: AnimationExportJob[]) => {
    jobsRef.current = next
    setJobs(next)
  }, [])

  const updateJob = useCallback(
    (id: string, patch: Partial<AnimationExportJob>) => {
      replaceJobs(patchAnimationJob(jobsRef.current, id, patch))
    },
    [replaceJobs]
  )

  const enqueueAnimation = useCallback(
    (input: {
      item: ExportCatalogItem
      state: SceneState
      settings: AnimationExportSettings
    }) => {
      setResult(null)
      replaceJobs(
        enqueueAnimationJob(jobsRef.current, createAnimationExportJob(input))
      )
    },
    [replaceJobs]
  )

  const ensureData = useCallback(async () => {
    if (dataRef.current) return dataRef.current
    const data = await loadExportData()
    dataRef.current = data
    setStageData(data)
    return data
  }, [])

  useEffect(() => {
    if (activeAnimationJobs(jobs).length === 0) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [jobs])

  useEffect(() => {
    if (runLockRef.current) return
    const next = nextQueuedJob(jobs)
    if (!next) return

    runLockRef.current = true
    void (async () => {
      updateJob(next.id, {
        status: "preparing",
        progress: 0,
        error: null,
        phaseStartedAt: Date.now(),
      })
      try {
        const data = await ensureData()
        const live = jobsRef.current.find((job) => job.id === next.id) ?? next
        setStageData(data)
        setStageJob(live)
        const root = await waitForExportRoot(stageRef)
        updateJob(next.id, { status: "capturing", phaseStartedAt: Date.now() })
        await downloadAnimation(
          root,
          live.item,
          live.settings,
          (progress) => updateJob(next.id, { progress }),
          (frameIndex, frameCount) =>
            stepExportCapture(
              setCapture,
              frameIndex,
              frameCount,
              live.settings.fps,
              live.settings.speed
            ),
          (detail) => {
            const status =
              detail.phase === "capturing" ? "capturing" : "encoding"
            const current = jobsRef.current.find((job) => job.id === next.id)
            updateJob(next.id, {
              status,
              progress: detail.ratio,
              completed: detail.completed,
              total: detail.total,
              ...(current?.status !== status
                ? { phaseStartedAt: Date.now() }
                : {}),
            })
          }
        )
        updateJob(next.id, { status: "saving", progress: 1 })
        batchRef.current = {
          succeeded: [...batchRef.current.succeeded, live.item.title],
          failed: batchRef.current.failed,
        }
      } catch (caught) {
        const message =
          caught instanceof Error ? caught.message : "Export failed."
        updateJob(next.id, { status: "error", error: message })
        batchRef.current = {
          succeeded: batchRef.current.succeeded,
          failed: [
            ...batchRef.current.failed,
            { title: next.item.title, error: message },
          ],
        }
      } finally {
        setCapture(null)
        setStageJob(null)
        const remaining = jobsRef.current.filter((job) => job.id !== next.id)
        replaceJobs(remaining)
        if (activeAnimationJobs(remaining).length === 0) {
          setResult(batchRef.current)
          batchRef.current = { succeeded: [], failed: [] }
        }
        runLockRef.current = false
        setRunTick((tick) => tick + 1)
      }
    })()
  }, [ensureData, jobs, replaceJobs, runTick, updateJob])

  const value = useMemo<ExportQueueContextValue>(
    () => ({
      jobs,
      enqueueAnimation,
      jobForItem: (itemId) => jobForCatalogItem(jobs, itemId),
    }),
    [enqueueAnimation, jobs]
  )

  const current = runningAnimationJob(jobs) ?? nextQueuedJob(jobs) ?? null
  const waiting = queuedAnimationJobs(jobs).filter(
    (job) => job.id !== current?.id
  )

  return (
    <ExportQueueContext.Provider value={value}>
      {children}
      <ExportStatusToast
        current={current}
        waiting={waiting}
        result={result}
        onDismiss={() => setResult(null)}
      />
      {stageJob && stageData ? (
        <div
          className="pointer-events-none fixed top-0 left-[-10000px] overflow-hidden"
          style={{ width: EXPORT_STAGE_WIDTH, height: EXPORT_STAGE_HEIGHT }}
          aria-hidden
          inert
        >
          <div ref={stageRef} className="h-full w-full">
            <Suspense fallback={null}>
              <ExportScene
                item={stageJob.item}
                data={stageData}
                state={stageJob.state}
                transparentBackground={!stageJob.settings.background}
                theme={stageJob.settings.theme}
                capture={capture}
              />
            </Suspense>
          </div>
        </div>
      ) : null}
    </ExportQueueContext.Provider>
  )
}
