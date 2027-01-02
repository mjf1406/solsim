import { useMemo, useState } from "react"
import { createFileRoute, Link } from "@tanstack/react-router"

import { SourcesList } from "@/components/citations/sources-list"
import { WorksheetSunFigure } from "@/components/solar-system/worksheet-sun-figure"
import { Input } from "@/components/ui/input"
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
  defaultDistanceScaleId,
  distanceFitReport,
  distancePaperLandscape,
  distanceScalesFor,
  distanceWorksheetRows,
  formatMiss,
  resolveDistanceScale,
  scaleBodiesFromModel,
  type DistancePaperId,
  type DistanceScaleId,
  type WorksheetSunArt,
  type WorksheetUnitSystem,
} from "./-scale-math"
import type { WorksheetPrintMode } from "./-types"
import "./-print.css"

const SOURCE_IDS = [
  "jpl-phys-par",
  "jpl-horizons",
  "nasa-solar-system",
] as const

export const Route = createFileRoute(
  "/_web/teachers/worksheets/planet-distance"
)({
  loader: async () => {
    const data = await loadExportData()
    return { data }
  },
  component: PlanetDistanceWorksheetPage,
})

function PlanetDistanceWorksheetPage() {
  const { data } = Route.useLoaderData()
  const [paperId, setPaperId] = useState<DistancePaperId>("a3")
  const [system, setSystem] = useState<WorksheetUnitSystem>("metric")
  const [scaleId, setScaleId] = useState<DistanceScaleId>("cm-au")
  const [customKm, setCustomKm] = useState("10000000")
  const [art, setArt] = useState<WorksheetSunArt>("outline")
  const [mode, setMode] = useState<WorksheetPrintMode>("student")
  const paper = distancePaperLandscape(paperId)
  useWorksheetPageSize(paperId, paper)

  const bodies = useMemo(
    () => scaleBodiesFromModel(data.sizeModel),
    [data.sizeModel]
  )
  const scale = resolveDistanceScale(system, scaleId, Number(customKm))
  const rows = distanceWorksheetRows(bodies, scale, paper)
  const fit = distanceFitReport(rows)
  const sun = rows.find((row) => row.name === "Sun")

  const changeSystem = (next: WorksheetUnitSystem) => {
    setSystem(next)
    setScaleId(defaultDistanceScaleId(next))
    setCustomKm(next === "metric" ? "10000000" : "250000000")
  }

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
            Planet distance comparison
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Convert each scaled distance and diameter, then draw the Solar
            System on the back. Distances are mean distances from the Sun.
          </p>
        </header>

        <ScaleWorksheetControls
          papers={[
            { id: "a3", label: "A3" },
            { id: "tabloid", label: "Tabloid" },
          ]}
          paperId={paperId}
          onPaperId={(id) => setPaperId(id as DistancePaperId)}
          system={system}
          onSystem={changeSystem}
          art={art}
          onArt={setArt}
          mode={mode}
          onMode={setMode}
          onPrint={printMode}
        >
          <div className="flex flex-wrap items-end gap-2">
            {distanceScalesFor(system).map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`rounded-full border px-3 py-1 text-sm ${
                  scaleId === preset.id
                    ? "border-transparent bg-primary text-primary-foreground"
                    : "border-border"
                }`}
                onClick={() => setScaleId(preset.id)}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              className={`rounded-full border px-3 py-1 text-sm ${
                scaleId === "custom"
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border"
              }`}
              onClick={() => setScaleId("custom")}
            >
              Custom
            </button>
            {scaleId === "custom" ? (
              <label className="flex items-center gap-2 text-sm">
                {system === "metric" ? "1 mm =" : "1 in ="}
                <Input
                  className="w-36"
                  inputMode="decimal"
                  value={customKm}
                  onChange={(event) => setCustomKm(event.target.value)}
                />
                km
              </label>
            ) : null}
          </div>
          <div className="text-sm">
            <p className="font-medium">
              What fits on this page at {scale.label}
            </p>
            <ul className="mt-1 grid gap-1 sm:grid-cols-2">
              {fit.map((item) => (
                <li key={item.name}>
                  {item.name}:{" "}
                  {item.fits
                    ? "fits"
                    : `runs off the page by ${formatMiss(item.missMm, system)}`}
                </li>
              ))}
            </ul>
          </div>
        </ScaleWorksheetControls>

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
            title="Planet distance comparison"
            widthMm={paper.widthMm}
            heightMm={paper.heightMm}
            pageNumber={1}
            pageCount={2}
            mode={mode}
            sourceIds={SOURCE_IDS}
            className="shadow-md"
          >
            <DistanceFront
              rows={rows}
              system={system}
              mode={mode}
              scaleLabel={scale.label}
            />
          </ScaleWorksheetPage>
        </WorksheetPreviewFrame>
        <WorksheetPreviewFrame
          widthMm={paper.widthMm}
          heightMm={paper.heightMm}
        >
          <ScaleWorksheetPage
            title="Planet distance comparison"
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
                Draw the Solar System to scale. Measure each distance from the
                Sun. Use the diameter from the front, or a small dot if the
                planet is too small to draw.
              </p>
              <div className="min-h-0 flex-1">
                <WorksheetSunFigure
                  variant="distance-dot"
                  art={art}
                  widthMm={paper.widthMm}
                  heightMm={paper.heightMm - 36}
                  sunDiameterMm={sun?.diameterMm ?? 0.1}
                  sunSizeLabel={sun?.diameter.answer ?? ""}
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

function DistanceFront({
  rows,
  system,
  mode,
  scaleLabel,
}: {
  rows: ReturnType<typeof distanceWorksheetRows>
  system: WorksheetUnitSystem
  mode: WorksheetPrintMode
  scaleLabel: string
}) {
  const keyMode = mode === "key"
  const target = system === "metric" ? "millimetres" : "inches"

  return (
    <div className="flex h-full flex-col gap-2 text-[10px] leading-snug">
      <p className="text-[11px]">
        The scale is {scaleLabel}. Convert each distance and diameter into{" "}
        {target}. Distances round to 0.1. Diameters use 2 significant figures.
        Then say whether the planet fits on the back of this page. The Sun and
        Mercury are examples. Pluto is a dwarf planet.
      </p>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-black">
            <th className="py-1 pr-1 font-semibold">Body</th>
            <th className="py-1 pr-1 font-semibold">Distance</th>
            <th className="py-1 pr-1 font-semibold">Work</th>
            <th className="py-1 pr-1 font-semibold">On the page</th>
            <th className="py-1 pr-1 font-semibold">Diameter</th>
            <th className="py-1 pr-1 font-semibold">Work</th>
            <th className="py-1 pr-1 font-semibold">On the page</th>
            <th className="py-1 font-semibold">Fits?</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-b border-black/30 align-top">
              <td className="py-1 pr-1 font-medium">
                {row.name}
                {row.dwarf ? " (dwarf planet)" : ""}
              </td>
              <td className="py-1 pr-1">
                {row.distance ? row.distance.given : "0"}
              </td>
              <td className="py-1 pr-1">
                {row.distance
                  ? row.worked || keyMode
                    ? row.distance.work
                    : ""
                  : "—"}
              </td>
              <td className="py-1 pr-1">
                {row.distance
                  ? row.worked || keyMode
                    ? row.distance.answer
                    : "______"
                  : "0"}
              </td>
              <td className="py-1 pr-1">{row.diameter.given}</td>
              <td className="py-1 pr-1">
                {row.worked || keyMode ? row.diameter.work : ""}
              </td>
              <td className="py-1 pr-1">
                {row.worked || keyMode ? row.diameter.answer : "______"}
              </td>
              <td className="py-1">
                {row.name === "Sun"
                  ? "—"
                  : keyMode
                    ? row.fits
                      ? "Yes"
                      : `No, by ${formatMiss(row.missMm, system)}`
                    : "______"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ScaleCheckBar system={system} />
    </div>
  )
}
