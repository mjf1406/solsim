import { toCanvas } from "html-to-image"

import { exportRatioForWidth } from "./export-dpr"
import { fillForExport } from "./raster"
import { EXPORT_STAGE_WIDTH, type StillExportSettings } from "./types"

export async function snapshotElement(
  node: HTMLElement,
  settings: StillExportSettings,
  sceneFill?: string
): Promise<HTMLCanvasElement> {
  const fill = fillForExport(settings.format, settings.background, sceneFill)
  return toCanvas(node, {
    pixelRatio: exportRatioForWidth(settings.width, EXPORT_STAGE_WIDTH),
    cacheBust: true,
    backgroundColor: fill ?? undefined,
    skipFonts: false,
  })
}

export async function waitForPaint(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })
}

export async function waitForImages(node: HTMLElement): Promise<void> {
  const images = [...node.querySelectorAll("img")]
  await Promise.all(
    images.map(async (image) => {
      if (image.complete && image.naturalWidth > 0) return
      try {
        await image.decode()
      } catch {
        /* missing art still exports the rest of the figure */
      }
    })
  )
}
