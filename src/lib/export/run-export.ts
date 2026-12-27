import { animationFrameCount } from "./capture-clock"
import { downloadBlob, slugFilename } from "./download"
import { appearanceFromTheme, withExportAppearance } from "./export-appearance"
import { tokensForTheme } from "./export-colors"
import { exportRatioForWidth, withExportPixelRatio } from "./export-dpr"
import {
  animationExportRatio,
  type AnimationExportDetail,
} from "./export-queue"
import { encodeGif, canvasImageData } from "./gif"
import { encodeMp4, mp4Supported } from "./mp4"
import {
  canvasToStillBlob,
  prepareExportCanvas,
  rasterizeImageSrc,
} from "./raster"
import { snapshotElement, waitForImages, waitForPaint } from "./snapshot"
import {
  EXPORT_STAGE_HEIGHT,
  EXPORT_STAGE_WIDTH,
  type AnimationExportSettings,
  type AnimationFormat,
  type ExportCatalogItem,
  type StillExportSettings,
} from "./types"
import { encodeWebm, webmMimeType } from "./webm"
import { zipFiles } from "./zip"

export { EXPORT_STAGE_HEIGHT, EXPORT_STAGE_WIDTH }
export type { AnimationExportDetail }

export type AnimationFrameStepper = (
  frameIndex: number,
  frameCount: number
) => Promise<void>

export type AnimationExportProgressHandler = (ratio: number) => void
export type AnimationExportDetailHandler = (
  detail: AnimationExportDetail
) => void

function reportAnimationProgress(
  phase: AnimationExportDetail["phase"],
  completed: number,
  total: number,
  onProgress?: AnimationExportProgressHandler,
  onDetail?: AnimationExportDetailHandler
) {
  const ratio = animationExportRatio(phase, completed, total)
  onProgress?.(ratio)
  onDetail?.({ phase, completed, total, ratio })
}

export function stillFilename(
  item: ExportCatalogItem,
  settings: StillExportSettings
): string {
  return `${slugFilename(item.title)}.${settings.format === "jpg" ? "jpg" : settings.format}`
}

export function animationFilename(
  item: ExportCatalogItem,
  format: AnimationFormat
): string {
  return `${slugFilename(item.title)}.${format}`
}

function stillSettingsFromAnimation(
  settings: AnimationExportSettings
): StillExportSettings {
  const opaque =
    settings.format === "gif" ||
    settings.format === "mp4" ||
    settings.format === "webm"
  return {
    format: "png",
    background: opaque ? true : settings.background,
    width: settings.width,
    theme: settings.theme,
  }
}

function appearanceFor(settings: StillExportSettings) {
  return appearanceFromTheme(settings.theme, !settings.background)
}

async function snapshotPrepared(
  node: HTMLElement,
  settings: StillExportSettings
): Promise<HTMLCanvasElement> {
  const fill = tokensForTheme(settings.theme).backgroundColor
  const snapshot = await snapshotElement(node, settings, fill)
  return prepareExportCanvas(snapshot, settings, fill)
}

export async function exportStillFromNode(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: StillExportSettings,
  options?: { invertArt?: boolean }
): Promise<Blob> {
  const ratio = exportRatioForWidth(settings.width, EXPORT_STAGE_WIDTH)
  return withExportAppearance(appearanceFor(settings), () =>
    withExportPixelRatio(ratio, async () => {
      await waitForImages(node)
      await waitForPaint()
      await waitForPaint()
      if (item.scene === "art" && item.artSrc) {
        const canvas = await rasterizeImageSrc(item.artSrc, settings, {
          invert: options?.invertArt,
        })
        return canvasToStillBlob(canvas, settings)
      }
      const prepared = await snapshotPrepared(node, settings)
      return canvasToStillBlob(prepared, settings)
    })
  )
}

export async function copyStillFromNode(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: StillExportSettings,
  options?: { invertArt?: boolean }
): Promise<void> {
  const blob = await exportStillFromNode(
    node,
    item,
    {
      ...settings,
      format: "png",
    },
    options
  )
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
}

async function captureFrames(
  node: HTMLElement,
  settings: StillExportSettings,
  frameCount: number,
  stepFrame: AnimationFrameStepper | undefined,
  onProgress?: AnimationExportProgressHandler,
  onDetail?: AnimationExportDetailHandler
): Promise<HTMLCanvasElement[]> {
  const frames: HTMLCanvasElement[] = []
  for (let index = 0; index < frameCount; index += 1) {
    if (stepFrame) await stepFrame(index, frameCount)
    await waitForPaint()
    frames.push(await snapshotPrepared(node, settings))
    reportAnimationProgress(
      "capturing",
      index + 1,
      frameCount,
      onProgress,
      onDetail
    )
  }
  return frames
}

async function encodeWebmFromFrames(
  frames: HTMLCanvasElement[],
  fps: number,
  onProgress?: AnimationExportProgressHandler,
  onDetail?: AnimationExportDetailHandler
): Promise<Blob> {
  const first = frames[0]
  if (!first) throw new Error("No frames to encode.")
  if (!webmMimeType()) throw new Error("This browser cannot record WEBM.")
  const canvas = document.createElement("canvas")
  canvas.width = first.width
  canvas.height = first.height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Could not prepare the WEBM canvas.")
  ctx.drawImage(first, 0, 0)
  return encodeWebm(
    canvas,
    fps,
    async (index) => {
      const frame = frames[index]
      if (!frame) return
      ctx.drawImage(frame, 0, 0)
    },
    frames.length,
    (ratio) =>
      reportAnimationProgress(
        "encoding",
        Math.round(ratio * frames.length),
        frames.length,
        onProgress,
        onDetail
      )
  )
}

export async function exportAnimationFromNode(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: AnimationExportSettings,
  onProgress?: AnimationExportProgressHandler,
  stepFrame?: AnimationFrameStepper,
  onDetail?: AnimationExportDetailHandler
): Promise<Blob> {
  const fps = settings.fps
  const frameCount = animationFrameCount(item, settings)
  const frameSettings = stillSettingsFromAnimation(settings)
  await waitForImages(node)
  await waitForPaint()

  const ratio = exportRatioForWidth(settings.width, EXPORT_STAGE_WIDTH)
  const frames = await withExportAppearance(appearanceFor(frameSettings), () =>
    withExportPixelRatio(ratio, () =>
      captureFrames(
        node,
        frameSettings,
        frameCount,
        stepFrame,
        onProgress,
        onDetail
      )
    )
  )

  const encodeProgress = (encodeRatioValue: number) =>
    reportAnimationProgress(
      "encoding",
      Math.round(encodeRatioValue * frames.length),
      frames.length,
      onProgress,
      onDetail
    )

  reportAnimationProgress("encoding", 0, frames.length, onProgress, onDetail)

  if (settings.format === "webm") {
    return encodeWebmFromFrames(frames, fps, onProgress, onDetail)
  }
  if (settings.format === "gif") {
    return encodeGif(frames.map(canvasImageData), fps, encodeProgress)
  }
  if (!mp4Supported()) {
    throw new Error("This browser cannot encode MP4. Try GIF or WEBM.")
  }
  return encodeMp4(frames, fps, encodeProgress)
}

export async function downloadStill(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: StillExportSettings,
  options?: { invertArt?: boolean }
): Promise<void> {
  const blob = await exportStillFromNode(node, item, settings, options)
  downloadBlob(blob, stillFilename(item, settings))
}

export async function downloadAnimation(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: AnimationExportSettings,
  onProgress?: AnimationExportProgressHandler,
  stepFrame?: AnimationFrameStepper,
  onDetail?: AnimationExportDetailHandler
): Promise<void> {
  const blob = await exportAnimationFromNode(
    node,
    item,
    settings,
    onProgress,
    stepFrame,
    onDetail
  )
  downloadBlob(blob, animationFilename(item, settings.format))
}

export async function downloadStillZip(
  files: Array<{ name: string; data: Uint8Array }>
): Promise<void> {
  downloadBlob(zipFiles(files), "solsim-diagrams.zip")
}
