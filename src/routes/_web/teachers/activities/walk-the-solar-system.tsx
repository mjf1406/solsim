import { useMemo, useState } from "react"
import { createFileRoute, Link } from "@tanstack/react-router"

import { SourcesList } from "@/components/citations/sources-list"
import { useReadingUnitSystem } from "@/hooks/use-reading-unit-system"
import { loadExportData } from "@/lib/export/load-data"

import { FooterSection } from "../../-home-components/footer"
import { ScaleWorksheetPage } from "../worksheets/-components/scale-worksheet-page"
import {
  WorksheetPreviewFrame,
  WorksheetPrintArea,
} from "../worksheets/-components/worksheet-preview"
import {
  triggerWorksheetPrint,
  useWorksheetPageSize,
} from "../worksheets/-components/worksheet-print"
import { scaleBodiesFromModel } from "../worksheets/-scale-math"
import { SolarWalkCards } from "./-components/solar-walk-cards"
import { SolarWalkControls } from "./-components/solar-walk-controls"
import { SolarWalkGuide } from "./-components/solar-walk-guide"
import { layoutWalkCards } from "./-walk-layout"
import {
  buildWalkModel,
  DEFAULT_STEP_LENGTH_M,
  DEFAULT_WALK_LAST_STOP,
  DEFAULT_WALK_LENGTH_M,
  DEFAULT_WALK_SPACE_ID,
  walkBodiesFromScale,
  walkPaperSize,
  type WalkArtMode,
  type WalkLastStop,
  type WalkPaperId,
  type WalkSizeMode,
  type WalkSpaceId,
} from "./-walk-math"
import "../worksheets/-print.css"

const SOURCE_IDS = [
  "jpl-phys-par",
  "jpl-horizons",
  "nasa-solar-system",
] as const

export const Route = createFileRoute(
  "/_web/teachers/activities/walk-the-solar-system"
)({
  loader: async () => {
    const data = await loadExportData()
    return { data }
  },
  component: WalkTheSolarSystemPage,
})

function WalkTheSolarSystemPage() {
  const { data } = Route.useLoaderData()
  const { unitSystem, setUnitSystem } = useReadingUnitSystem()
  const [spaceId, setSpaceId] = useState<WalkSpaceId>(DEFAULT_WALK_SPACE_ID)
  const [customLengthM, setCustomLengthM] = useState(DEFAULT_WALK_LENGTH_M)
  const [lastStop, setLastStop] = useState<WalkLastStop>(DEFAULT_WALK_LAST_STOP)
  const [sizeMode, setSizeMode] = useState<WalkSizeMode>("match")
  const [sunPreset, setSunPreset] = useState("basketball_sun")
  const [separateSunMm, setSeparateSunMm] = useState(239)
  const [art, setArt] = useState<WalkArtMode>("outline")
  const [paperId, setPaperId] = useState<WalkPaperId>("letter")
  const [stepLengthM, setStepLengthM] = useState(DEFAULT_STEP_LENGTH_M)

  const paper = walkPaperSize(paperId)
  useWorksheetPageSize(paperId, paper)

  const bodies = useMemo(
    () => walkBodiesFromScale(scaleBodiesFromModel(data.sizeModel)),
    [data.sizeModel]
  )
  const model = useMemo(
    () =>
      buildWalkModel({
        bodies,
        spaceId,
        customLengthM,
        lastStop,
        sizeMode,
        separateSunMm,
        stepLengthM,
        system: unitSystem,
      }),
    [
      bodies,
      customLengthM,
      lastStop,
      separateSunMm,
      sizeMode,
      spaceId,
      stepLengthM,
      unitSystem,
    ]
  )
  const layout = useMemo(
    () => (model ? layoutWalkCards(model.stops, paperId) : null),
    [model, paperId]
  )

  if (!model || !layout) {
    return (
      <p className="px-4 py-8 text-sm text-muted-foreground">
        Solar System distances are not available for this walk.
      </p>
    )
  }

  const pageCount = 1 + layout.pages.length

  return (
    <div className="flex w-full flex-col items-stretch gap-8">
      <article className="mx-auto w-full max-w-6xl space-y-8 px-0 pt-2">
        <header className="space-y-3">
          <p className="font-heading text-sm font-medium tracking-wide text-muted-foreground">
            <Link to="/teachers/activities" className="hover:text-foreground">
              Activities
            </Link>
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Walk the Solar System
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Walk with students from the Sun to a last stop, placing each body at
            its scaled size. Choose whether sizes match the walking distances.
          </p>
        </header>

        <SolarWalkControls
          spaceId={spaceId}
          onSpaceId={setSpaceId}
          customLengthM={customLengthM}
          onCustomLengthM={setCustomLengthM}
          lastStop={lastStop}
          onLastStop={setLastStop}
          sizeMode={sizeMode}
          onSizeMode={setSizeMode}
          sunPreset={sunPreset}
          onSunPreset={setSunPreset}
          separateSunMm={separateSunMm}
          onSeparateSunMm={setSeparateSunMm}
          art={art}
          onArt={setArt}
          system={unitSystem}
          onSystem={setUnitSystem}
          paperId={paperId}
          onPaperId={setPaperId}
          stepLengthM={stepLengthM}
          onStepLengthM={setStepLengthM}
          model={model}
          onPrint={() => {
            void triggerWorksheetPrint()
          }}
        />

        <section className="rounded-2xl border bg-card p-4 text-card-foreground shadow-sm">
          <h2 className="font-heading text-lg font-semibold">Sources</h2>
          <div className="mt-3">
            <SourcesList citationIds={SOURCE_IDS} />
          </div>
        </section>
      </article>

      <WorksheetPrintArea sheetWidthMm={paper.widthMm}>
        <WorksheetPreviewFrame
          widthMm={paper.widthMm}
          heightMm={paper.heightMm}
        >
          <ScaleWorksheetPage
            title="Walk the Solar System"
            widthMm={paper.widthMm}
            heightMm={paper.heightMm}
            pageNumber={1}
            pageCount={pageCount}
            mode="student"
            sourceIds={SOURCE_IDS}
            className="shadow-md"
          >
            <SolarWalkGuide model={model} system={unitSystem} />
          </ScaleWorksheetPage>
        </WorksheetPreviewFrame>
        {layout.pages.map((page, index) => (
          <WorksheetPreviewFrame
            key={page.pageNumber}
            widthMm={paper.widthMm}
            heightMm={paper.heightMm}
          >
            <ScaleWorksheetPage
              title="Walk stop cards"
              widthMm={paper.widthMm}
              heightMm={paper.heightMm}
              pageNumber={index + 2}
              pageCount={pageCount}
              mode="student"
              sourceIds={SOURCE_IDS}
              className="shadow-md"
            >
              <SolarWalkCards
                layout={layout}
                model={model}
                art={art}
                system={unitSystem}
                pageIndex={index}
              />
            </ScaleWorksheetPage>
          </WorksheetPreviewFrame>
        ))}
      </WorksheetPrintArea>

      <div className="mx-auto w-full max-w-6xl pb-14">
        <FooterSection />
      </div>
    </div>
  )
}
