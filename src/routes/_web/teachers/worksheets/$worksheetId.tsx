import { useState } from "react"
import { createFileRoute, Link, redirect } from "@tanstack/react-router"

import { SourcesList } from "@/components/citations/sources-list"
import { Button } from "@/components/ui/button"
import { loadExportData } from "@/lib/export/load-data"

import { FooterSection } from "../../-home-components/footer"
import { worksheetById } from "./-catalog"
import {
  WorksheetPreviewFrame,
  WorksheetPrintArea,
} from "./-components/worksheet-preview"
import {
  triggerWorksheetPrint,
  useWorksheetPageSize,
} from "./-components/worksheet-print"
import {
  WorksheetSheet,
  worksheetPaperSize,
} from "./-components/worksheet-sheet"
import type { WorksheetPaperId, WorksheetPrintMode } from "./-types"
import "./-print.css"

export const Route = createFileRoute("/_web/teachers/worksheets/$worksheetId")({
  loader: async ({ params }) => {
    const worksheet = worksheetById(params.worksheetId)
    if (!worksheet) {
      throw redirect({ to: "/teachers/worksheets" })
    }
    const data = await loadExportData()
    return { worksheet, data }
  },
  component: WorksheetDetailPage,
})

function WorksheetDetailPage() {
  const { worksheet, data } = Route.useLoaderData()
  const [paperId, setPaperId] = useState<WorksheetPaperId>("letter")
  const [mode, setMode] = useState<WorksheetPrintMode>("student")
  const paper = worksheetPaperSize(paperId)
  useWorksheetPageSize(paperId, paper)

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
            {worksheet.title}
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            {worksheet.summary} Use this after students have worked on{" "}
            {worksheet.relatedLabel}.
          </p>
        </header>

        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={paperId === "letter" ? "default" : "outline"}
              onClick={() => setPaperId("letter")}
            >
              Letter
            </Button>
            <Button
              type="button"
              size="sm"
              variant={paperId === "a4" ? "default" : "outline"}
              onClick={() => setPaperId("a4")}
            >
              A4
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "student" ? "default" : "outline"}
              onClick={() => setMode("student")}
            >
              Student sheet
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "key" ? "default" : "outline"}
              onClick={() => setMode("key")}
            >
              Answer key
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => printMode("student")}>
              Print student sheet
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => printMode("key")}
            >
              Print answer key
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-4 text-card-foreground shadow-sm">
          <h2 className="font-heading text-lg font-semibold">Sources</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            These references support the ideas on this sheet. They print on the
            answer key.
          </p>
          <div className="mt-3">
            <SourcesList citationIds={worksheet.sourceIds} />
          </div>
        </section>
      </article>

      <WorksheetPrintArea sheetWidthMm={paper.widthMm}>
        {worksheet.pages.map((page, index) => (
          <WorksheetPreviewFrame
            key={`${mode}-${paperId}-${index}`}
            widthMm={paper.widthMm}
            heightMm={paper.heightMm}
          >
            <WorksheetSheet
              worksheet={worksheet}
              page={page}
              pageNumber={index + 1}
              pageCount={worksheet.pages.length}
              data={data}
              paperId={paperId}
              mode={mode}
              className="shadow-md"
            />
          </WorksheetPreviewFrame>
        ))}
      </WorksheetPrintArea>
      <div className="mx-auto w-full max-w-6xl pb-14">
        <FooterSection />
      </div>
    </div>
  )
}
