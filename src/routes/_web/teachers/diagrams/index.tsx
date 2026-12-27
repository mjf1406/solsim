import { lazy, Suspense, useMemo, useRef, useState } from "react"
import { createFileRoute } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useExportQueue } from "@/components/export/export-queue-provider"
import { EXPORT_CATALOG, catalogMatchesQuery } from "@/lib/export/catalog"
import {
  BY_NC_ATTRIBUTION,
  BY_NC_URL,
  BY_SA_ATTRIBUTION,
  BY_SA_URL,
} from "@/lib/export/license"
import { useDarkTheme } from "@/hooks/use-dark-theme"
import { loadExportData } from "@/lib/export/load-data"
import {
  copyStillFromNode,
  downloadStill,
  downloadStillZip,
  exportStillFromNode,
  EXPORT_STAGE_HEIGHT,
  EXPORT_STAGE_WIDTH,
  stillFilename,
} from "@/lib/export/run-export"
import {
  defaultAnimationExportSettings,
  defaultStillExportSettings,
  symbolShouldInvert,
} from "@/lib/export/export-colors"
import {
  EXPORT_TOPIC_LABEL,
  EXPORT_TOPICS,
  type AnimationExportSettings,
  type ExportCatalogItem,
  type ExportTopic,
  type StillExportSettings,
} from "@/lib/export/types"
import { blobBytes } from "@/lib/export/zip"

import { FooterSection } from "../../-home-components/footer"
import { ExportCard } from "./-components/export-card"
import { ExportDownloadButton } from "./-components/export-download-button"
import {
  AnimationExportSettingsFields,
  StillExportSettingsFields,
} from "./-components/export-settings-fields"
import { sceneStateFromItem, type SceneState } from "./-scene-state"

const ExportScene = lazy(async () => {
  const module = await import("./-components/export-scene")
  return { default: module.ExportScene }
})

export const Route = createFileRoute("/_web/teachers/diagrams/")({
  loader: () => loadExportData(),
  component: DiagramsExportPage,
})

const SECTION_LINKS = [
  { href: "#stills", label: "Stills" },
  { href: "#animations", label: "Animations" },
] as const

function DiagramsSectionNav({ className }: { className?: string }) {
  return (
    <nav aria-label="Diagram sections" className={className}>
      <ul className="flex gap-2 lg:flex-col">
        {SECTION_LINKS.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              className="inline-flex rounded-xl px-3 py-2 font-heading text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function DiagramsExportPage() {
  const data = Route.useLoaderData()
  const { enqueueAnimation, jobForItem } = useExportQueue()
  const [stillSettings, setStillSettings] = useState<StillExportSettings>(() =>
    defaultStillExportSettings()
  )
  const [animationSettings, setAnimationSettings] =
    useState<AnimationExportSettings>(() => defaultAnimationExportSettings())
  const [query, setQuery] = useState("")
  const [topic, setTopic] = useState<ExportTopic | "all">("all")
  const [busy, setBusy] = useState<string | null>(null)
  const [busyItemId, setBusyItemId] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const busyRef = useRef(false)
  const [stageItem, setStageItem] = useState<ExportCatalogItem | null>(null)
  const [stageState, setStageState] = useState<SceneState | null>(null)
  const [stageTransparent, setStageTransparent] = useState(false)
  const [stageTheme, setStageTheme] = useState<"light" | "dark">("dark")

  const visible = useMemo(() => {
    return EXPORT_CATALOG.filter((item) => {
      if (topic !== "all" && item.topic !== topic) return false
      return catalogMatchesQuery(item, query)
    })
  }, [query, topic])

  const stills = visible.filter((item) => item.kind === "still")
  const animations = visible.filter((item) => item.kind === "animation")
  const actionsDisabled = busy != null

  const mountStage = async (
    item: ExportCatalogItem,
    state: SceneState,
    transparent: boolean,
    theme: StillExportSettings["theme"]
  ) => {
    setStageItem(item)
    setStageState(state)
    setStageTransparent(transparent)
    setStageTheme(theme)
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

  const run = async (
    label: string,
    itemId: string | null,
    work: () => Promise<void>
  ) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(label)
    setBusyItemId(itemId)
    setError(null)
    setProgress(0)
    try {
      await work()
      setProgress(1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Export failed.")
    } finally {
      busyRef.current = false
      setBusy(null)
      setBusyItemId(null)
      setStageItem(null)
      setStageState(null)
    }
  }

  const darkTheme = useDarkTheme()

  const resolvedStill = (_item: ExportCatalogItem): StillExportSettings => {
    return stillSettings
  }

  const resolvedAnimation = (
    _item: ExportCatalogItem
  ): AnimationExportSettings => {
    return animationSettings
  }

  const downloadItem = (item: ExportCatalogItem) => {
    const nextState = sceneStateFromItem(item)
    if (item.kind === "animation") {
      enqueueAnimation({
        item,
        state: nextState,
        settings: resolvedAnimation(item),
      })
      return
    }
    void run(`Preparing ${item.title}`, item.id, async () => {
      const settings = resolvedStill(item)
      const root = await mountStage(
        item,
        nextState,
        !settings.background,
        settings.theme
      )
      await downloadStill(root, item, settings, {
        invertArt:
          item.id.startsWith("art-symbol-") &&
          symbolShouldInvert({
            theme: settings.theme,
            background: settings.background,
            darkTheme,
          }),
      })
    })
  }

  const copyItem = (item: ExportCatalogItem) => {
    const nextState = sceneStateFromItem(item)
    void run(`Copying ${item.title}`, item.id, async () => {
      const settings = resolvedStill(item)
      const root = await mountStage(
        item,
        nextState,
        !settings.background,
        settings.theme
      )
      await copyStillFromNode(root, item, settings, {
        invertArt:
          item.id.startsWith("art-symbol-") &&
          symbolShouldInvert({
            theme: settings.theme,
            background: settings.background,
            darkTheme,
          }),
      })
    })
  }

  const downloadAll = () => {
    void run("Preparing ZIP", "zip", async () => {
      const files: Array<{ name: string; data: Uint8Array }> = []
      for (let index = 0; index < stills.length; index += 1) {
        const item = stills[index]!
        const settings = resolvedStill(item)
        const root = await mountStage(
          item,
          sceneStateFromItem(item),
          !settings.background,
          settings.theme
        )
        const blob = await exportStillFromNode(root, item, settings, {
          invertArt:
            item.id.startsWith("art-symbol-") &&
            symbolShouldInvert({
              theme: settings.theme,
              background: settings.background,
              darkTheme,
            }),
        })
        files.push({
          name: stillFilename(item, settings),
          data: await blobBytes(blob),
        })
        setProgress((index + 1) / stills.length)
      }
      await downloadStillZip(files)
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-stretch gap-8">
      <article className="w-full space-y-8 px-0 pt-2 pb-14">
        <header className="space-y-3">
          <p className="font-heading text-sm font-medium tracking-wide text-muted-foreground">
            Teachers
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Diagrams
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Download lesson diagrams, art, and animations for slides and
            worksheets. Pick a still or animation format in that section, then
            download. Customize opens a full editor for that figure.
          </p>
        </header>

        <section className="space-y-3 rounded-2xl border bg-card p-5 text-card-foreground shadow-sm">
          <h2 className="font-heading text-lg font-semibold">License</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Original SolSim diagrams and art are free for non-commercial
            classroom use under{" "}
            <a
              href={BY_NC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-link underline underline-offset-2"
            >
              CC BY-NC 4.0
            </a>
            . Credit {BY_NC_ATTRIBUTION}. Planet symbols stay under{" "}
            <a
              href={BY_SA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-link underline underline-offset-2"
            >
              CC BY-SA 4.0
            </a>
            . Credit {BY_SA_ATTRIBUTION}.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(BY_NC_ATTRIBUTION)
            }}
          >
            Copy attribution
          </Button>
        </section>

        <section className="space-y-4 rounded-2xl border bg-background/95 p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search diagrams"
              aria-label="Search diagrams"
              className="md:max-w-xs"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={topic === "all" ? "default" : "outline"}
                onClick={() => setTopic("all")}
              >
                All
              </Button>
              {EXPORT_TOPICS.map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={topic === value ? "default" : "outline"}
                  onClick={() => setTopic(value)}
                >
                  {EXPORT_TOPIC_LABEL[value]}
                </Button>
              ))}
            </div>
            <ExportDownloadButton
              busy={busyItemId === "zip"}
              progress={progress}
              disabled={stills.length === 0 || actionsDisabled}
              size="default"
              idleLabel="Download all stills"
              busyLabel={`Packaging ${Math.round(progress * 100)}%`}
              onClick={downloadAll}
            />
          </div>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </section>

        <DiagramsSectionNav className="lg:hidden" />

        <div className="lg:grid lg:grid-cols-[9rem_minmax(0,1fr)] lg:gap-8">
          <DiagramsSectionNav className="sticky top-[calc(var(--app-header-h)+1rem)] hidden h-fit lg:block" />

          <div className="space-y-10">
            <section id="stills" className="scroll-mt-28 space-y-4">
              <h2 className="font-heading text-2xl font-semibold">Stills</h2>
              <div className="sticky top-(--app-header-h) z-20 space-y-4 rounded-2xl border bg-background/95 p-4 shadow-sm backdrop-blur">
                <StillExportSettingsFields
                  settings={stillSettings}
                  onChange={setStillSettings}
                  backgroundId="export-background"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {stills.map((item) => (
                  <ExportCard
                    key={item.id}
                    item={item}
                    busy={busyItemId === item.id}
                    progress={progress}
                    actionsDisabled={actionsDisabled}
                    onDownload={() => downloadItem(item)}
                    onCopy={() => copyItem(item)}
                  />
                ))}
              </div>
            </section>

            <section id="animations" className="scroll-mt-28 space-y-4">
              <h2 className="font-heading text-2xl font-semibold">
                Animations
              </h2>
              <div className="sticky top-(--app-header-h) z-20 rounded-2xl border bg-background/95 p-4 shadow-sm backdrop-blur">
                <AnimationExportSettingsFields
                  settings={animationSettings}
                  onChange={setAnimationSettings}
                  backgroundId="export-animation-background"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {animations.map((item) => {
                  const job = jobForItem(item.id)
                  const running =
                    job != null &&
                    job.status !== "queued" &&
                    job.status !== "done" &&
                    job.status !== "error"
                  return (
                    <ExportCard
                      key={item.id}
                      item={item}
                      busy={running}
                      queued={job?.status === "queued"}
                      progress={job?.progress ?? 0}
                      actionsDisabled={false}
                      onDownload={() => downloadItem(item)}
                    />
                  )
                })}
              </div>
            </section>
          </div>
        </div>
      </article>
      <FooterSection />

      {stageItem && stageState ? (
        <div
          className="pointer-events-none fixed top-0 left-[-10000px] overflow-hidden"
          style={{ width: EXPORT_STAGE_WIDTH, height: EXPORT_STAGE_HEIGHT }}
          aria-hidden
        >
          <div ref={stageRef} className="h-full w-full">
            <Suspense fallback={null}>
              <ExportScene
                item={stageItem}
                data={data}
                state={stageState}
                transparentBackground={stageTransparent}
                theme={stageTheme}
              />
            </Suspense>
          </div>
        </div>
      ) : null}
    </div>
  )
}
