import { useEffect, useRef } from "react"

import { PAPER_FORMATS } from "@/lib/solar-system/scale/paper-formats"

import type { WorksheetPaperId } from "../-types"
import { worksheetPaperSize } from "./worksheet-sheet"

export type WorksheetPageSizeId = WorksheetPaperId | "a3" | "tabloid"

export function worksheetPageSizeCss(
  paperId: WorksheetPageSizeId,
  widthMm: number,
  heightMm: number
): string {
  const orientation = widthMm > heightMm ? "landscape" : "portrait"
  const named = cssPageName(paperId)
  if (named) {
    return `@page { size: ${named} ${orientation}; margin: 0; }`
  }
  return `@page { size: ${widthMm.toFixed(2)}mm ${heightMm.toFixed(2)}mm; margin: 0; }`
}

export function defaultWorksheetSheetSize(paperId: WorksheetPageSizeId): {
  widthMm: number
  heightMm: number
} {
  if (paperId === "letter" || paperId === "a4") {
    return worksheetPaperSize(paperId)
  }
  const format = PAPER_FORMATS[paperId]
  return { widthMm: format.heightMm, heightMm: format.widthMm }
}

export function useWorksheetPageSize(
  paperId: WorksheetPageSizeId,
  size?: { widthMm: number; heightMm: number }
) {
  const styleRef = useRef<HTMLStyleElement | null>(null)
  const fallback = defaultWorksheetSheetSize(paperId)
  const widthMm = size?.widthMm ?? fallback.widthMm
  const heightMm = size?.heightMm ?? fallback.heightMm

  useEffect(() => {
    const css = worksheetPageSizeCss(paperId, widthMm, heightMm)
    const apply = () => {
      if (styleRef.current) {
        styleRef.current.textContent = css
        return
      }
      const el = document.createElement("style")
      el.setAttribute("data-worksheet-page-size", String(paperId))
      el.textContent = css
      document.head.appendChild(el)
      styleRef.current = el
    }
    apply()
    window.addEventListener("beforeprint", apply)
    return () => {
      window.removeEventListener("beforeprint", apply)
      styleRef.current?.remove()
      styleRef.current = null
    }
  }, [heightMm, paperId, widthMm])
}

export async function triggerWorksheetPrint(): Promise<void> {
  const images = [...document.querySelectorAll(".worksheet-print-area img")]
  await Promise.all(
    images.map(async (image) => {
      if (!(image instanceof HTMLImageElement)) return
      if (image.complete && image.naturalWidth > 0) return
      try {
        await image.decode()
      } catch {
        /* print the rest of the sheet even if one image is missing */
      }
    })
  )
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve))
  })
  window.print()
}

function cssPageName(paperId: WorksheetPageSizeId): string | null {
  switch (paperId) {
    case "a3":
      return "A3"
    case "a4":
      return "A4"
    case "letter":
      return "letter"
    case "tabloid":
      // CSS names 11×17 in paper “ledger”. Landscape is 17×11 in.
      return "ledger"
    default:
      return null
  }
}
