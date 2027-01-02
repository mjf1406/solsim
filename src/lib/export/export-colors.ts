import { sceneFillForItem } from "./scene-fill"
import {
  DEFAULT_ANIMATION_FPS,
  DEFAULT_ANIMATION_SPEED,
  DEFAULT_ANIMATION_WIDTH,
  DEFAULT_STILL_WIDTH,
  type AnimationExportSettings,
  type ExportCatalogItem,
  type ExportTheme,
  type StillExportSettings,
} from "./types"

export const SPACE_EXPORT_BACKGROUND = "#020617"
export const LIGHT_EXPORT_BACKGROUND = "#ffffff"
export const SPACE_EXPORT_FONT = "#ffffff"
export const LIGHT_EXPORT_FONT = "#0f172a"
export const SPACE_EXPORT_MUTED_FONT = "rgba(248, 250, 252, 0.72)"
export const LIGHT_EXPORT_MUTED_FONT = "#475569"
export const SPACE_EXPORT_LINE = "rgba(248, 250, 252, 0.38)"
export const LIGHT_EXPORT_LINE = "rgba(15, 23, 42, 0.38)"
export const SPACE_EXPORT_CHIP = "rgba(15, 23, 42, 0.9)"
export const LIGHT_EXPORT_CHIP = "rgba(248, 250, 252, 0.94)"
export const SPACE_EXPORT_CHIP_BORDER = "rgba(255, 255, 255, 0.18)"
export const LIGHT_EXPORT_CHIP_BORDER = "rgba(15, 23, 42, 0.16)"

export type ExportThemeTokens = {
  theme: ExportTheme
  fontColor: string
  mutedFontColor: string
  backgroundColor: string
  lineColor: string
  chipFill: string
  chipBorder: string
  labelStroke: string
}

export function isLightExportItem(item: ExportCatalogItem): boolean {
  return sceneFillForItem(item) === LIGHT_EXPORT_BACKGROUND
}

export function defaultExportTheme(item?: ExportCatalogItem): ExportTheme {
  if (!item) return "dark"
  return isLightExportItem(item) ||
    item.scene === "art" ||
    item.scene === "worksheet-sun" ||
    item.scene === "solar-walk"
    ? "light"
    : "dark"
}

export function tokensForTheme(theme: ExportTheme): ExportThemeTokens {
  if (theme === "light") {
    return {
      theme,
      fontColor: LIGHT_EXPORT_FONT,
      mutedFontColor: LIGHT_EXPORT_MUTED_FONT,
      backgroundColor: LIGHT_EXPORT_BACKGROUND,
      lineColor: LIGHT_EXPORT_LINE,
      chipFill: LIGHT_EXPORT_CHIP,
      chipBorder: LIGHT_EXPORT_CHIP_BORDER,
      labelStroke: "#ffffff",
    }
  }
  return {
    theme,
    fontColor: SPACE_EXPORT_FONT,
    mutedFontColor: SPACE_EXPORT_MUTED_FONT,
    backgroundColor: SPACE_EXPORT_BACKGROUND,
    lineColor: SPACE_EXPORT_LINE,
    chipFill: SPACE_EXPORT_CHIP,
    chipBorder: SPACE_EXPORT_CHIP_BORDER,
    labelStroke: "#000000",
  }
}

export function isHexColor(value: string): boolean {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim())
}

export function defaultStillExportSettings(
  theme: ExportTheme = "dark"
): StillExportSettings {
  return {
    format: "png",
    background: true,
    width: DEFAULT_STILL_WIDTH,
    theme,
  }
}

export function defaultAnimationExportSettings(
  theme: ExportTheme = "dark"
): AnimationExportSettings {
  return {
    format: "webm",
    background: true,
    width: DEFAULT_ANIMATION_WIDTH,
    speed: DEFAULT_ANIMATION_SPEED,
    fps: DEFAULT_ANIMATION_FPS,
    theme,
  }
}

export function symbolShouldInvert(options: {
  theme: ExportTheme
  background: boolean
  darkTheme: boolean
}): boolean {
  if (!options.background) return options.theme === "dark"
  return options.theme === "dark"
}
