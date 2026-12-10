import type {
  PaperOrientation,
  ScalePrintPaperId,
} from "@/lib/solar-system/scale/paper-formats"

import type { ScaleBodyRow } from "./-data"
import type { SunSizeUnit } from "./-scale-math"

export type PrintArtMode = "outline" | "full"

export type PlanetLayoutMode = "pack" | "one_per_page"

export type SunPrintMode = "fit_if_possible" | "tile" | "limb_edge" | "none"

export type TileCoverage = "partial" | "full"

export type TileNeighbors = {
  top?: string
  right?: string
  bottom?: string
  left?: string
}

export type PrintPageSection =
  | "sun"
  | "planets"
  | "moons"
  | "belts"
  | "appendix"

export type PrintConfig = {
  paperId: ScalePrintPaperId
  orientation: PaperOrientation
  sunMm: number
  artMode: PrintArtMode
  planetLayout: PlanetLayoutMode
  sunMode: SunPrintMode
  includeMoons: boolean
  includeBelts: boolean
  includeAppendix: boolean
  marginMm: number
  /** Repeated mm on adjacent tiles for gluing (sun and oversized bodies). */
  tileOverlapMm: number
  /** Unit used for the page-1 scale check bar. */
  unit: SunSizeUnit
}

export type PlacementKind =
  | "body"
  | "body_tile"
  | "sun_tile"
  | "sun_limb"
  | "sun_single"
  | "appendix_line"

export type BodyPlacement = {
  kind: PlacementKind
  body?: ScaleBodyRow
  /** Disk center X on sheet (mm from left edge). */
  centerXMm: number
  /** Disk center Y on sheet (mm from top edge). */
  centerYMm: number
  diameterMm: number
  label: string
  subtitle?: string
  /** Horizontal space reserved for label (>= diameterMm); used by pack layout. */
  labelWidthMm?: number
  /** Clip viewport for sun tiles / limb (sheet coords). */
  clipLeftMm?: number
  clipTopMm?: number
  clipWidthMm?: number
  clipHeightMm?: number
  tileRow?: number
  tileCol?: number
  tileRows?: number
  tileCols?: number
  showRegistrationMarks?: boolean
  /** Whether this tile's clip is fully inside the disk or only crosses the edge. */
  tileCoverage?: TileCoverage
  /** Overlap used when this tile was laid out. */
  tileOverlapMm?: number
  /** Labels of neighboring tiles that were actually printed. */
  tileNeighbors?: TileNeighbors
}

export type ScaleCheckBar = {
  xMm: number
  yMm: number
  lengthMm: number
  tickStepMm: number
  label: string
}

export type PrintPage = {
  section: PrintPageSection
  pageNumber: number
  sheetWidthMm: number
  sheetHeightMm: number
  marginMm: number
  printableWidthMm: number
  printableHeightMm: number
  placements: BodyPlacement[]
  title?: string
  /** Printed on page 1 so a ruler can confirm 100% scale. */
  scaleCheckBar?: ScaleCheckBar
}

export type OmittedBody = {
  body: ScaleBodyRow
  reason: "too_small" | "unknown_size"
  scaledMm?: number
  context?: string
}

export type SunSectionPlan =
  | { mode: "single"; pages: 1 }
  | { mode: "tile"; pages: number; rows: number; cols: number }
  | { mode: "limb"; pages: 1 }
  | { mode: "none"; pages: 0 }

export type PrintLayoutSummary = {
  totalPages: number
  sunPages: number
  planetPages: number
  moonPages: number
  beltPages: number
  appendixPages: number
}

export type PrintLayoutResult = {
  pages: PrintPage[]
  sunSection: SunSectionPlan | null
  omitted: OmittedBody[]
  summary: PrintLayoutSummary
  sunTileWarning?: string
}

export const MIN_PRINT_MM = 3
export const PACK_GAP_MM = 8
export const LABEL_HEIGHT_MM = 8
/** Approx. mm per character at 3mm name label size. */
export const LABEL_NAME_CHAR_MM = 1.65
/** Approx. mm per character at 2.5mm subtitle size. */
export const LABEL_SUBTITLE_CHAR_MM = 1.35
/** Minimum horizontal label slot when packing small disks. */
export const MIN_LABEL_WIDTH_MM = 14
export const APPENDIX_COL_GAP_MM = 8
export const SUN_TILE_PREVIEW_CAP = 50
/** Reserved above tiled disks so the tile label stays inside the printable area. */
export const TILE_HEADER_MM = 9
/** Height of the page-1 scale check bar, including its label. */
export const SCALE_BAR_HEIGHT_MM = 10
/** Width reserved for the page-1 scale check bar. */
export const SCALE_BAR_BOX_WIDTH_MM = 64
