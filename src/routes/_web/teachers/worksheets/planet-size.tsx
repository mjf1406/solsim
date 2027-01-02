import { useMemo, useState } from "react"
import { createFileRoute, Link } from "@tanstack/react-router"

import { WorksheetSunFigure } from "@/components/solar-system/worksheet-sun-figure"
import { SourcesList } from "@/components/citations/sources-list"
import { loadExportData } from "@/lib/export/load-data"

import { FooterSection } from "../../-home-components/footer"
import { ScaleCheckBar } from "./-components/scale-check-bar"
import { ScaleWorksheetControls } from "./-components/scale-worksheet-controls"
import { ScaleWorksheetPage } from "./-components/scale-worksheet-page"
import {
  WorksheetPreviewFrame,
  WorksheetPrintArea,
} from "./-components/worksheet-preview"
import {
  triggerWorksheetPrint,
  useWorksheetPageSize,
} from "./-components/worksheet-print"
import {
  scaleBodiesFromModel,
  sizeDiameterMm,
  sizePaperLandscape,
  sizeWorksheetRows,
  type SizePaperId,
  type WorksheetSunArt,
  type WorksheetUnitSystem,
} from "./-scale-math"
import type { WorksheetPrintMode } from "./-types"
import "./-print.css"

const SOURCE_IDS = ["jpl-phys-par", "nasa-solar-system"] as const

export const Route = createFileRoute("/_web/teachers/worksheets/planet-size")({
  loader: async () => {
    const data = await loadExportData()
    return { data }
  },
  component: PlanetSizeWorksheetPage,
})

function PlanetSizeWorksheetPage() {
  const { data } = Route.useLoaderData()
  const [paperId, setPaperId] = useState<SizePaperId>("a4")
  const [system, setSystem] = useState<WorksheetUnitSystem>("metric")
  const [art, setArt] = useState<WorksheetSunArt>("outline")
  const [mode, setMode] = useState<WorksheetPrintMode>("student")
  const paper = sizePaperLandscape(paperId)
  useWorksheetPageSize(paperId, paper)

  const bodies = useMemo(
    () => scaleBodiesFromModel(data.sizeModel),
    [data.sizeModel]
  )
  const rows = sizeWorksheetRows(bodies, system)
  const sun = bodies.find((body) => body.name === "Sun")
  const sunDiameterMm = sun ? sizeDiameterMm(sun.diameterKm) : 0
  const sunLabel =
    system === "metric"
      ? `${(rows.find((row) => row.name === "Sun")?.answerValue ?? 0).toFixed(0)} mm`
      : (rows.find((row) => row.name === "Sun")?.answer ?? "")

  const printMode = (next: WorksheetPrintMode) => {
    setMode(next)
    window.setTimeout(() => {
      void triggerWorksheetPrint()
    }, 300)
  }

  return (
    <div className="flex w-full flex-col items-stretch gap-8">
      <article className="mx-auto w-full max-w-6xl space-y-8 px-0 pt-2">
        <header className="space-y-3">
          <p className="font-heading text-sm font-medium tracking-wide text-muted-foreground">
            <Link to="/teachers/worksheets" className="hover:text-foreground">
              Worksheets
            </Link>
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Planet size comparison
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Convert each scaled diameter into millimetres or inches, then draw
            the planets with a compass. The scale is 1 mm = 1,000 km. The Sun is
            wider than the page, so the back shows only its edge.
          </p>
        </header>

        <ScaleWorksheetControls
          papers={[
            { id: "a4", label: "A4" },
            { id: "letter", label: "Letter" },
          ]}
          paperId={paperId}
          onPaperId={(id) => setPaperId(id as SizePaperId)}
          system={system}
          onSystem={setSystem}
          art={art}
          onArt={setArt}
          mode={mode}
          onMode={setMode}
          onPrint={printMode}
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
            title="Planet size comparison"
            widthMm={paper.widthMm}
            heightMm={paper.heightMm}
            pageNumber={1}
            pageCount={2}
            mode={mode}
            sourceIds={SOURCE_IDS}
            className="shadow-md"
          >
            <SizeFront rows={rows} system={system} mode={mode} />
          </ScaleWorksheetPage>
        </WorksheetPreviewFrame>
        <WorksheetPreviewFrame
          widthMm={paper.widthMm}
          heightMm={paper.heightMm}
        >
          <ScaleWorksheetPage
            title="Planet size comparison"
            widthMm={paper.widthMm}
            heightMm={paper.heightMm}
            pageNumber={2}
            pageCount={2}
            mode={mode}
            sourceIds={SOURCE_IDS}
            className="shadow-md"
            padded={false}
          >
            <div className="flex h-full flex-col">
              <p className="px-[10mm] text-[11px] leading-snug">
                Draw each planet to scale. Set the compass to the radius from
                the front. Label each planet with its name and diameter.
              </p>
              <div className="relative min-h-0 flex-1">
                <WorksheetSunFigure
                  variant="size-edge"
                  art={art}
                  widthMm={paper.widthMm}
                  heightMm={paper.heightMm - 36}
                  sunDiameterMm={sunDiameterMm}
                  sunSizeLabel={sunLabel}
                />
              </div>
            </div>
          </ScaleWorksheetPage>
        </WorksheetPreviewFrame>
      </WorksheetPrintArea>
      <div className="mx-auto w-full max-w-6xl pb-14">
        <FooterSection />
      </div>
    </div>
  )
}

function SizeFront({
  rows,
  system,
  mode,
}: {
  rows: ReturnType<typeof sizeWorksheetRows>
  system: WorksheetUnitSystem
  mode: WorksheetPrintMode
}) {
  const keyMode = mode === "key"
  const target = system === "metric" ? "millimetres" : "inches"

  return (
    <div className="flex h-full flex-col gap-2 text-[11px] leading-snug">
      <p>
        The scale is 1 mm = 1,000 km. Convert each scaled diameter into {target}
        . Show your work. Then write the compass radius, which is half the
        diameter. The Sun and Mercury are examples.
      </p>
      <div className="grid grid-cols-[1fr_42mm] gap-3">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-black">
              <th className="py-1 pr-2 font-semibold">Body</th>
              <th className="py-1 pr-2 font-semibold">Scaled diameter</th>
              <th className="py-1 pr-2 font-semibold">Show your work</th>
              <th className="py-1 pr-2 font-semibold">Diameter</th>
              <th className="py-1 font-semibold">Radius</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-b border-black/30">
                <td className="py-1 pr-2 font-medium">{row.name}</td>
                <td className="py-1 pr-2">{row.given}</td>
                <td className="py-1 pr-2">
                  {row.worked || keyMode ? row.work : ""}
                </td>
                <td className="py-1 pr-2">
                  {row.worked || keyMode ? row.answer : "________"}
                </td>
                <td className="py-1">
                  {row.worked || keyMode ? row.radius : "________"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <aside className="border border-black p-2 text-[10px] leading-snug">
          <p className="font-semibold">Units</p>
          {system === "metric" ? (
            <ul className="mt-1 space-y-0.5">
              <li>1 cm = 10 mm</li>
              <li>1 dm = 100 mm</li>
              <li>1 m = 1,000 mm</li>
              <li>1 dam = 10,000 mm</li>
              <li>1 km = 1,000,000 mm</li>
            </ul>
          ) : (
            <ul className="mt-1 space-y-0.5">
              <li>1 ft = 12 in</li>
              <li>1 yd = 36 in</li>
              <li>1 mi = 63,360 in</li>
              <li>Round to 0.1 in</li>
            </ul>
          )}
        </aside>
      </div>
      <ScaleCheckBar system={system} />
    </div>
  )
}
