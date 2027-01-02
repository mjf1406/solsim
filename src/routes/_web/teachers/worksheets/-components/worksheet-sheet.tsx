import { citationsFor } from "@/lib/citations/registry"
import { APP_NAME, SITE_HOST } from "@/lib/constants"
import { BY_NC_ATTRIBUTION } from "@/lib/export/license"
import type { ExportData } from "@/lib/export/types"
import {
  PAPER_FORMATS,
  PAPER_PRINT_MARGIN_MM,
} from "@/lib/solar-system/scale/paper-formats"
import { cn } from "@/lib/utils"

import type {
  Worksheet,
  WorksheetPage,
  WorksheetPaperId,
  WorksheetPrintMode,
} from "../-types"
import { WorksheetDiagram } from "./worksheet-diagram"

export function worksheetPaperSize(paperId: WorksheetPaperId) {
  const format = PAPER_FORMATS[paperId]
  return { widthMm: format.widthMm, heightMm: format.heightMm }
}

export function WorksheetSheet({
  worksheet,
  page,
  pageNumber,
  pageCount,
  data,
  paperId,
  mode,
  className,
}: {
  worksheet: Worksheet
  page: WorksheetPage
  pageNumber: number
  pageCount: number
  data: ExportData
  paperId: WorksheetPaperId
  mode: WorksheetPrintMode
  className?: string
}) {
  const { widthMm, heightMm } = worksheetPaperSize(paperId)
  const keyMode = mode === "key"

  return (
    <article
      className={cn(
        "worksheet-print-page flex flex-col bg-white text-black",
        className
      )}
      style={{
        width: `${widthMm}mm`,
        height: `${heightMm}mm`,
        padding: `${PAPER_PRINT_MARGIN_MM}mm`,
      }}
    >
      <header className="flex items-start justify-between gap-3 border-b border-black pb-2">
        <div className="flex items-center gap-2">
          <img
            src="/sun-with-sunglasses.webp"
            alt=""
            className="size-8 object-contain"
          />
          <div>
            <p className="font-heading text-sm font-semibold tracking-wide">
              {APP_NAME}
            </p>
            <h1 className="font-heading text-lg leading-tight font-semibold">
              {worksheet.title}
            </h1>
          </div>
        </div>
        <div className="min-w-[48mm] text-right text-[11px] leading-5">
          {keyMode ? (
            <p className="font-heading text-sm font-semibold">Answer key</p>
          ) : (
            <>
              <p>Name _______________________</p>
              <p>Date _______________________</p>
            </>
          )}
          <p className="text-[10px]">
            Page {pageNumber} of {pageCount}
          </p>
        </div>
      </header>

      <div className="mt-2 grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-2">
        <div
          className={cn(
            "grid gap-2",
            page.figures.length > 1 && !page.stackFigures
              ? "grid-cols-2"
              : "grid-cols-1"
          )}
        >
          {page.figures.map((figure) => (
            <WorksheetDiagram
              key={`${figure.catalogId}-${figure.caption ?? ""}`}
              figure={figure}
              data={data}
            />
          ))}
        </div>

        <ol className="min-h-0 space-y-2 overflow-hidden text-[12px] leading-snug">
          {page.questions.map((question, index) => (
            <li key={question.id}>
              <p>
                <span className="font-semibold">{index + 1}. </span>
                {question.prompt}
              </p>
              {keyMode ? (
                <p className="mt-0.5 border-b border-black/40 pb-0.5 font-medium">
                  {question.answer}
                </p>
              ) : (
                <div className="mt-1 space-y-2">
                  {Array.from({ length: question.lines ?? 1 }, (_, line) => (
                    <div key={line} className="h-5 border-b border-black/50" />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>

      {keyMode && pageNumber === pageCount ? (
        <p className="mt-1 text-[9px] leading-snug">
          Sources:{" "}
          {worksheet.sourceIds
            .map((id) => {
              const citation = citationsFor([id])[0]
              return citation
                ? `${citation.publisher}, ${citation.title}`
                : null
            })
            .filter((label) => label != null)
            .join("; ")}
        </p>
      ) : null}

      <footer className="mt-2 flex items-end justify-between border-t border-black pt-1 text-[10px]">
        <span>{SITE_HOST}</span>
        <span>{BY_NC_ATTRIBUTION}</span>
      </footer>
    </article>
  )
}
