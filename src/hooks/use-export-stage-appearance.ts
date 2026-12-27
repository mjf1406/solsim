import { useEffect, useState, type RefObject } from "react"

import {
  exportAppearanceForNode,
  subscribeExportAppearance,
  type ExportAppearance,
} from "@/lib/export/export-appearance"

/** Theme tokens for a figure, or null when the figure is a live Learn canvas. */
export function useExportStageAppearance(
  ref: RefObject<Element | null>
): ExportAppearance | null {
  const [appearance, setAppearance] = useState<ExportAppearance | null>(null)

  useEffect(() => {
    const update = () => {
      setAppearance(exportAppearanceForNode(ref.current))
    }
    update()
    return subscribeExportAppearance(update)
  }, [ref])

  return appearance
}
