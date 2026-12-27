import { useEffect, useRef } from "react"

import type { WorksheetPaperId } from "../-types"
import { worksheetPaperSize } from "./worksheet-sheet"

export function useWorksheetPageSize(paperId: WorksheetPaperId) {
  const styleRef = useRef<HTMLStyleElement | null>(null)
  const { widthMm, heightMm } = worksheetPaperSize(paperId)

  useEffect(() => {
    const css = `@page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }`
    const apply = () => {
      if (styleRef.current) {
        styleRef.current.textContent = css
        return
      }
      const el = document.createElement("style")
      el.setAttribute("data-worksheet-page-size", paperId)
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
