import { animationFrameCount } from "./capture-clock"
import { downloadBlob, slugFilename } from "./download"
import { withExportPixelRatio } from "./export-dpr"
import { encodeGif, canvasImageData } from "./gif"
import { encodeMp4, mp4Supported } from "./mp4"
import {
  canvasToStillBlob,
  prepareExportCanvas,
  rasterizeImageSrc,
} from "./raster"
import { sceneFillForItem } from "./scene-fill"
import { snapshotElement, waitForImages, waitForPaint } from "./snapshot"
import type {
  AnimationExportSettings,
  AnimationFormat,
  ExportCatalogItem,
  StillExportSettings,
} from "./types"
import { encodeWebm, webmMimeType } from "./webm"
import { zipFiles } from "./zip"

export const EXPORT_STAGE_WIDTH = 1280
export const EXPORT_STAGE_HEIGHT = 720
const CAPTURE_PROGRESS_SHARE = 0.85

export type AnimationFrameStepper = (
  frameIndex: number,
  frameCount: number
) => Promise<void>

function captureRatio(ratio: number): number {
  return ratio * CAPTURE_PROGRESS_SHARE
}

function encodeRatio(ratio: number): number {
  return CAPTURE_PROGRESS_SHARE + ratio * (1 - CAPTURE_PROGRESS_SHARE)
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
  return {
    format: "png",
    background: settings.format === "gif" ? true : settings.background,
    scale: settings.scale,
  }
}

async function snapshotPrepared(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: StillExportSettings
): Promise<HTMLCanvasElement> {
  const snapshot = await snapshotElement(node, settings, sceneFillForItem(item))
  return prepareExportCanvas(snapshot, settings, sceneFillForItem(item))
}

export async function exportStillFromNode(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: StillExportSettings
): Promise<Blob> {
  return withExportPixelRatio(settings.scale, async () => {
    await waitForImages(node)
    await waitForPaint()
    if (item.scene === "art" && item.artSrc) {
      const canvas = await rasterizeImageSrc(item.artSrc, settings)
      return canvasToStillBlob(canvas, settings)
    }
    const prepared = await snapshotPrepared(node, item, settings)
    return canvasToStillBlob(prepared, settings)
  })
}

export async function copyStillFromNode(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: StillExportSettings
): Promise<void> {
  const blob = await exportStillFromNode(node, item, {
    ...settings,
    format: "png",
  })
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
}

async function captureFrames(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: StillExportSettings,
  frameCount: number,
  stepFrame: AnimationFrameStepper | undefined,
  onProgress?: (ratio: number) => void
): Promise<HTMLCanvasElement[]> {
  const frames: HTMLCanvasElement[] = []
  for (let index = 0; index < frameCount; index += 1) {
    if (stepFrame) await stepFrame(index, frameCount)
    await waitForPaint()
    frames.push(await snapshotPrepared(node, item, settings))
    onProgress?.((index + 1) / frameCount)
  }
  return frames
}

async function encodeWebmFromFrames(
  frames: HTMLCanvasElement[],
  fps: number,
  onProgress?: (ratio: number) => void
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
    onProgress
  )
}

export async function exportAnimationFromNode(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: AnimationExportSettings,
  onProgress?: (ratio: number) => void,
  stepFrame?: AnimationFrameStepper
): Promise<Blob> {
  const fps = settings.fps
  const frameCount = animationFrameCount(item, settings)
  const frameSettings = stillSettingsFromAnimation(settings)
  await waitForImages(node)
  await waitForPaint()

  const frames = await withExportPixelRatio(settings.scale, () =>
    captureFrames(
      node,
      item,
      frameSettings,
      frameCount,
      stepFrame,
      onProgress ? (ratio) => onProgress(captureRatio(ratio)) : undefined
    )
  )

  if (settings.format === "webm") {
    onProgress?.(captureRatio(1))
    return encodeWebmFromFrames(
      frames,
      fps,
      onProgress ? (ratio) => onProgress(encodeRatio(ratio)) : undefined
    )
  }
  if (settings.format === "gif") {
    onProgress?.(captureRatio(1))
    return encodeGif(
      frames.map(canvasImageData),
      fps,
      onProgress ? (ratio) => onProgress(encodeRatio(ratio)) : undefined
    )
  }
  if (!mp4Supported()) {
    throw new Error("This browser cannot encode MP4. Try GIF or WEBM.")
  }
  onProgress?.(captureRatio(1))
  return encodeMp4(
    frames,
    fps,
    onProgress ? (ratio) => onProgress(encodeRatio(ratio)) : undefined
  )
}

export async function downloadStill(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: StillExportSettings
): Promise<void> {
  const blob = await exportStillFromNode(node, item, settings)
  downloadBlob(blob, stillFilename(item, settings))
}

export async function downloadAnimation(
  node: HTMLElement,
  item: ExportCatalogItem,
  settings: AnimationExportSettings,
  onProgress?: (ratio: number) => void,
  stepFrame?: AnimationFrameStepper
): Promise<void> {
  const blob = await exportAnimationFromNode(
    node,
    item,
    settings,
    onProgress,
    stepFrame
  )
  downloadBlob(blob, animationFilename(item, settings.format))
}

export async function downloadStillZip(
  files: Array<{ name: string; data: Uint8Array }>
): Promise<void> {
  downloadBlob(zipFiles(files), "solsim-diagrams.zip")
}
