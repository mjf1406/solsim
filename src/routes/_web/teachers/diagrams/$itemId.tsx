import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { createFileRoute, Link, redirect } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { catalogItemById } from "@/lib/export/catalog"
import type { ExportCapture } from "@/lib/export/capture-clock"
import { loadExportData } from "@/lib/export/load-data"
import {
  copyStillFromNode,
  downloadAnimation,
  downloadStill,
  EXPORT_STAGE_HEIGHT,
  EXPORT_STAGE_WIDTH,
} from "@/lib/export/run-export"
import { stepExportCapture } from "@/lib/export/step-capture"
import {
  DEFAULT_ANIMATION_FPS,
  DEFAULT_ANIMATION_SCALE,
  DEFAULT_ANIMATION_SPEED,
  DEFAULT_STILL_SCALE,
  type AnimationExportSettings,
  type StillExportSettings,
} from "@/lib/export/types"
import {
  DISTANCE_FIT_ORBIT_PX_OPTIONS,
  pxPerKmForFitDistance,
} from "@/hooks/use-distance-scale"
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import { defaultOrbitsDistancePxPerKm } from "@/lib/solar-system/orbits/orbits-scale"
import { buildPlanetarySystemModel } from "@/lib/solar-system/systems/system-model"
import { isSystemSlug } from "@/lib/solar-system/systems/system-registry"
import { initialSystemPxPerKm } from "@/lib/solar-system/systems/system-scale"

import { FooterSection } from "../../-home-components/footer"
import { EditorControls } from "./-components/editor-controls"
import { ExportDownloadButton } from "./-components/export-download-button"
import {
  AnimationExportSettingsFields,
  StillExportSettingsFields,
} from "./-components/export-settings-fields"
import {
  parseDiagramEditorSearch,
  sceneStateFromItem,
  sceneStateFromSearch,
  serializeDiagramEditorSearch,
  type SceneState,
} from "./-scene-state"

const ExportScene = lazy(async () => {
  const module = await import("./-components/export-scene")
  return { default: module.ExportScene }
})

export const Route = createFileRoute("/_web/teachers/diagrams/$itemId")({
  validateSearch: (search: Record<string, unknown>) =>
    parseDiagramEditorSearch(search),
  loader: async ({ params }) => {
    const item = catalogItemById(params.itemId)
    if (!item || !item.customizable || item.scene === "art") {
      throw redirect({ to: "/teachers/diagrams" })
    }
    const data = await loadExportData()
    return { item, data }
  },
  component: DiagramEditorPage,
})

function DiagramEditorPage() {
  const { item, data } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const previewRef = useRef<HTMLDivElement>(null)
  const fitRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(1)
  const [state, setState] = useState<SceneState>(() =>
    sceneStateFromSearch(item, search)
  )
  const [stillSettings, setStillSettings] = useState<StillExportSettings>({
    format: "png",
    background: true,
    scale: DEFAULT_STILL_SCALE,
  })
  const [animationSettings, setAnimationSettings] =
    useState<AnimationExportSettings>({
      format: "webm",
      background: true,
      scale: DEFAULT_ANIMATION_SCALE,
      speed: DEFAULT_ANIMATION_SPEED,
      fps: DEFAULT_ANIMATION_FPS,
    })
  const [capture, setCapture] = useState<ExportCapture | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const background =
    item.kind === "animation"
      ? animationSettings.background
      : stillSettings.background

  useEffect(() => {
    setState(sceneStateFromSearch(item, search))
  }, [item, search])

  useLayoutEffect(() => {
    const el = fitRef.current
    if (!el) return
    const update = () => {
      setFit(Math.min(1, el.clientWidth / EXPORT_STAGE_WIDTH))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const applyState = (next: SceneState) => {
    setState(next)
    void navigate({
      search: serializeDiagramEditorSearch(item, next),
      replace: true,
    })
  }

  const defaultDistancePx = pxPerKmForFitDistance(
    1.523679 * KM_PER_AU,
    EXPORT_STAGE_WIDTH,
    DISTANCE_FIT_ORBIT_PX_OPTIONS
  )
  const defaultOrbitsPx = defaultOrbitsDistancePxPerKm(EXPORT_STAGE_WIDTH)
  const systemModel =
    state.scene === "system" && isSystemSlug(state.slug)
      ? buildPlanetarySystemModel(data.json, data.systemsCatalog, state.slug)
      : null
  const defaultSystemDistancePx = systemModel
    ? initialSystemPxPerKm(systemModel, EXPORT_STAGE_WIDTH)
    : 1
  const defaultSystemSizePx = systemModel ? 90 / systemModel.host.diameterKm : 1

  const previewRoot = () =>
    previewRef.current?.querySelector<HTMLElement>("[data-export-root]") ??
    previewRef.current

  const run = async (work: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError(null)
    setProgress(0)
    try {
      await work()
      setProgress(1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Export failed.")
    } finally {
      setCapture(null)
      setBusy(false)
    }
  }

  const download = () => {
    void run(async () => {
      const root = previewRoot()
      if (!root) throw new Error("The export preview did not load.")
      if (item.kind === "animation") {
        await downloadAnimation(
          root,
          item,
          animationSettings,
          setProgress,
          (frameIndex, frameCount) =>
            stepExportCapture(
              setCapture,
              frameIndex,
              frameCount,
              animationSettings.fps,
              animationSettings.speed
            )
        )
        return
      }
      await downloadStill(root, item, stillSettings)
    })
  }

  const copy = () => {
    void run(async () => {
      const root = previewRoot()
      if (!root) throw new Error("The export preview did not load.")
      await copyStillFromNode(root, item, stillSettings)
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-stretch gap-8">
      <article className="w-full space-y-6 px-0 pt-2 pb-14">
        <header className="space-y-3">
          <p className="font-heading text-sm font-medium tracking-wide text-muted-foreground">
            <Link to="/teachers/diagrams" className="hover:text-foreground">
              Diagrams
            </Link>
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            {item.title}
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Adjust the figure, then download. The preview is the exported frame.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <div
              ref={fitRef}
              className="overflow-hidden rounded-2xl border bg-[#020617]"
            >
              <div
                style={{
                  width: EXPORT_STAGE_WIDTH * fit,
                  height: EXPORT_STAGE_HEIGHT * fit,
                }}
              >
                <div
                  ref={previewRef}
                  className="relative"
                  style={{
                    width: EXPORT_STAGE_WIDTH,
                    height: EXPORT_STAGE_HEIGHT,
                    transform: `scale(${busy ? 1 : fit})`,
                    transformOrigin: "top left",
                  }}
                >
                  <Suspense
                    fallback={
                      <div className="flex h-full items-center justify-center text-sm text-slate-300">
                        Loading preview
                      </div>
                    }
                  >
                    <ExportScene
                      item={item}
                      data={data}
                      state={state}
                      transparentBackground={!background}
                      interactive
                      onStateChange={applyState}
                      capture={capture}
                    />
                  </Suspense>
                </div>
              </div>
            </div>

            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <aside className="h-fit space-y-6 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm">
            <section className="space-y-4">
              <h2 className="font-heading text-lg font-semibold">Export</h2>
              {item.kind === "still" ? (
                <StillExportSettingsFields
                  settings={stillSettings}
                  onChange={setStillSettings}
                  backgroundId="editor-background"
                />
              ) : (
                <AnimationExportSettingsFields
                  settings={animationSettings}
                  onChange={setAnimationSettings}
                  backgroundId="editor-animation-background"
                />
              )}
              <div className="flex flex-wrap gap-2">
                <ExportDownloadButton
                  busy={busy}
                  progress={progress}
                  disabled={busy}
                  size="default"
                  busyLabel={
                    item.kind === "animation" ? undefined : "Preparing…"
                  }
                  onClick={download}
                />
                {item.kind === "still" ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={copy}
                  >
                    Copy image
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => applyState(sceneStateFromItem(item))}
                >
                  Reset
                </Button>
              </div>
            </section>
            <section className="space-y-4">
              <h2 className="font-heading text-lg font-semibold">Customize</h2>
              <EditorControls
                state={state}
                data={data}
                systemModel={systemModel}
                defaultDistancePx={defaultDistancePx}
                defaultOrbitsPx={defaultOrbitsPx}
                defaultSystemSizePx={defaultSystemSizePx}
                defaultSystemDistancePx={defaultSystemDistancePx}
                exportKind={item.kind}
                onChange={applyState}
              />
            </section>
          </aside>
        </div>
      </article>
      <FooterSection />
    </div>
  )
}
