import type { CitationId } from "@/lib/citations/registry"
import type { MoonSkyView } from "@/lib/solar-system/moon/moon-phase-model"
import type { MoonPhasesCanvasView } from "@/routes/_app/concepts/moon-phases/-components/moon-phases-canvas"
import type { SizeCanvasLabelMode } from "@/routes/_app/concepts/size/-data"
import type { SizeLayoutMode } from "@/lib/solar-system/size/size-layout"

export type WorksheetPaperId = "letter" | "a4"

export type WorksheetPrintMode = "student" | "key"

export type WorksheetFigurePatch = {
  sizeLayout?: SizeLayoutMode
  sizeLabels?: SizeCanvasLabelMode
  sizeHideStar?: boolean
  /** Earth disk width in CSS pixels. Other planets stay to scale. */
  sizeEarthPx?: number
  moonView?: MoonPhasesCanvasView
  moonShowPhaseName?: boolean
  moonShowLitPercent?: boolean
  moonShowWaxingWaning?: boolean
  moonSkyView?: MoonSkyView
  seasonsLabelRays?: boolean
  sunlightCompact?: boolean
  dayLengthSimTimeSec?: number
  distanceFit?: "inner" | "outer"
  orbitsFit?: "inner" | "outer"
}

export type WorksheetFigure = {
  catalogId: string
  caption?: string
  /** Printed diagram height in millimetres. */
  heightMm?: number
  patch?: WorksheetFigurePatch
}

export type WorksheetQuestion = {
  id: string
  prompt: string
  answer: string
  lines?: number
}

export type WorksheetPage = {
  figures: WorksheetFigure[]
  questions: WorksheetQuestion[]
  /** Stack figures full width when a side-by-side pair would crop the diagram. */
  stackFigures?: boolean
}

export type Worksheet = {
  id: string
  title: string
  topic: string
  summary: string
  relatedLabel: string
  sourceIds: readonly CitationId[]
  pages: WorksheetPage[]
}
