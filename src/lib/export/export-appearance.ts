import { tokensForTheme, type ExportThemeTokens } from "./export-colors"
import type { ExportTheme } from "./types"

type Listener = () => void

export const EXPORT_ROOT_SELECTOR = "[data-export-root]"

export type ExportAppearance = ExportThemeTokens & {
  transparent: boolean
}

let appearance: ExportAppearance | null = null
let holdCount = 0
const listeners = new Set<Listener>()

export function appearanceFromTheme(
  theme: ExportTheme,
  transparent: boolean
): ExportAppearance {
  return {
    ...tokensForTheme(theme),
    transparent,
  }
}

export function getExportAppearance(): ExportAppearance | null {
  return appearance
}

export function isExportStageNode(
  node: EventTarget | null | undefined
): boolean {
  return node instanceof Element && node.closest(EXPORT_ROOT_SELECTOR) != null
}

/** Export tokens apply only when this node sits inside an export or worksheet stage. */
export function exportAppearanceForNode(
  node: Element | null | undefined
): ExportAppearance | null {
  if (!appearance || !node) return null
  return node.closest(EXPORT_ROOT_SELECTOR) ? appearance : null
}

export function exportAppearanceForCanvas(
  canvas: HTMLCanvasElement | OffscreenCanvas | null | undefined
): ExportAppearance | null {
  if (!(canvas instanceof HTMLCanvasElement)) return null
  return exportAppearanceForNode(canvas)
}

function appearancesEqual(
  left: ExportAppearance | null,
  right: ExportAppearance | null
): boolean {
  return (
    left === right ||
    (left != null &&
      right != null &&
      left.theme === right.theme &&
      left.fontColor === right.fontColor &&
      left.backgroundColor === right.backgroundColor &&
      left.transparent === right.transparent)
  )
}

function notifyAppearanceListeners(): void {
  for (const listener of listeners) listener()
}

export function setExportAppearance(next: ExportAppearance | null): void {
  if (appearancesEqual(appearance, next)) return
  appearance = next
  if (next == null) holdCount = 0
  notifyAppearanceListeners()
}

/** Keep export colors active while more than one figure is mounted. */
export function retainExportAppearance(next: ExportAppearance): () => void {
  holdCount += 1
  if (!appearancesEqual(appearance, next)) {
    appearance = next
    notifyAppearanceListeners()
  }
  return () => {
    holdCount = Math.max(0, holdCount - 1)
    if (holdCount === 0 && appearance != null) {
      appearance = null
      notifyAppearanceListeners()
    }
  }
}

export function subscribeExportAppearance(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function exportFontColor(
  fallback: string,
  node: Element | null | undefined
): string {
  return exportAppearanceForNode(node)?.fontColor ?? fallback
}

export function exportMutedFontColor(
  fallback: string,
  node: Element | null | undefined
): string {
  return exportAppearanceForNode(node)?.mutedFontColor ?? fallback
}

export function exportBackgroundFill(
  fallback: string,
  node: Element | null | undefined
): string {
  return exportAppearanceForNode(node)?.backgroundColor ?? fallback
}

export function exportLineColor(
  fallback: string,
  node: Element | null | undefined
): string {
  return exportAppearanceForNode(node)?.lineColor ?? fallback
}

export function exportIsTransparent(node: Element | null | undefined): boolean {
  return exportAppearanceForNode(node)?.transparent === true
}

export function exportFigureStyle(
  transparent: boolean,
  node: Element | null | undefined
): { backgroundColor: string; color: string } | undefined {
  const scoped = exportAppearanceForNode(node)
  if (!scoped) return undefined
  return {
    backgroundColor: transparent ? "transparent" : scoped.backgroundColor,
    color: scoped.fontColor,
  }
}

export function exportFrameRadiusClass(
  fallback: string,
  node: Element | null | undefined
): string {
  return exportAppearanceForNode(node) ? "" : fallback
}

export function exportLabelStroke(fontColor: string): string {
  const hex = fontColor.trim().replace("#", "")
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : hex
  if (full.length !== 6) return "#000000"
  const r = Number.parseInt(full.slice(0, 2), 16)
  const g = Number.parseInt(full.slice(2, 4), 16)
  const b = Number.parseInt(full.slice(4, 6), 16)
  if (![r, g, b].every((channel) => Number.isFinite(channel))) return "#000000"
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  return luminance > 0.55 ? "#000000" : "#ffffff"
}

export function exportStageLabelPaint(
  node: Element | null | undefined,
  fallbackFill = "#ffffff",
  fallbackStroke = "#000000"
): { fill: string; stroke: string } {
  const scoped = exportAppearanceForNode(node)
  if (!scoped) return { fill: fallbackFill, stroke: fallbackStroke }
  return { fill: scoped.fontColor, stroke: scoped.labelStroke }
}

export async function withExportAppearance<T>(
  next: ExportAppearance,
  work: () => Promise<T>
): Promise<T> {
  const release = retainExportAppearance(next)
  try {
    return await work()
  } finally {
    release()
  }
}
