import type { ReactNode } from "react"

import { citationsFor, type CitationId } from "@/lib/citations/registry"
import { APP_NAME, SITE_HOST } from "@/lib/constants"
import { BY_NC_ATTRIBUTION } from "@/lib/export/license"
import { PAPER_PRINT_MARGIN_MM } from "@/lib/solar-system/scale/paper-formats"
import { cn } from "@/lib/utils"

import type { WorksheetPrintMode } from "../-types"

export function ScaleWorksheetPage({
  title,
  widthMm,
  heightMm,
  pageNumber,
  pageCount,
  mode,
  sourceIds,
  children,
  className,
  padded = true,
}: {
  title: string
  widthMm: number
  heightMm: number
  pageNumber: number
  pageCount: number
  mode: WorksheetPrintMode
  sourceIds: readonly CitationId[]
  children: ReactNode
  className?: string
  padded?: boolean
}) {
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
        padding: padded ? `${PAPER_PRINT_MARGIN_MM}mm` : 0,
      }}
    >
      <header
        className={cn(
          "flex items-start justify-between gap-3 border-b border-black pb-1",
          padded ? null : "px-[10mm] pt-[8mm]"
        )}
      >
        <div className="flex items-center gap-2">
          <img
            src="/sun-with-sunglasses.webp"
            alt=""
            className="size-7 object-contain"
          />
          <div>
            <p className="font-heading text-xs font-semibold tracking-wide">
              {APP_NAME}
            </p>
            <h1 className="font-heading text-base leading-tight font-semibold">
              {title}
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

      <div className="mt-2 min-h-0 flex-1">{children}</div>

      {keyMode && pageNumber === 1 ? (
        <p className="mt-1 text-[9px] leading-snug">
          Sources:{" "}
          {sourceIds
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

      <footer
        className={cn(
          "mt-1 flex items-end justify-between border-t border-black pt-1 text-[10px]",
          padded ? null : "px-[10mm] pb-[6mm]"
        )}
      >
        <span>{SITE_HOST}</span>
        <span>{BY_NC_ATTRIBUTION}</span>
      </footer>
    </article>
  )
}
