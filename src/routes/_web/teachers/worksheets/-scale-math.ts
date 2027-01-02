/**
 * Classroom scale for the planet size and distance worksheets.
 *
 * Size sheet: 1 mm on the page stands for 1,000 km.
 * Distance sheet: the teacher picks a scale. Distances are mean distances
 * (semi-major axis). Given values keep 4 significant figures so converting
 * them reproduces the printed answer.
 */

import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import {
  MM_PER_INCH,
  PAPER_FORMATS,
  PAPER_PRINT_MARGIN_MM,
  type PaperFormatId,
} from "@/lib/solar-system/scale/paper-formats"
import type { SizePageModel } from "@/routes/_app/concepts/size/-data"

export const SIZE_KM_PER_MM = 1000
export const SUN_EDGE_STRIP_MM = 12
export const DISTANCE_SUN_INSET_MM = 10
export const MIN_DRAW_MM = 1

export type WorksheetUnitSystem = "metric" | "imperial"
export type WorksheetSunArt = "outline" | "full"

export type ScaleWorksheetBody = {
  name: string
  diameterKm: number
  semiMajorAxisAu: number | null
  dwarf: boolean
}

export type SizePaperId = "a4" | "letter"
export type DistancePaperId = "a3" | "tabloid"

export type DistanceScaleId =
  | "cm-au"
  | "mm-10mkm"
  | "in-2.5au"
  | "in-250mkm"
  | "custom"

export type DistanceScale = {
  id: DistanceScaleId
  system: WorksheetUnitSystem
  label: string
  /** Page millimetres for one kilometre of real distance. */
  mmPerKm: number
}

export type ConversionRow = {
  name: string
  dwarf: boolean
  worked: boolean
  given: string
  factor: number
  work: string
  answer: string
  answerValue: number
  answerUnit: string
}

export type SizeWorksheetRow = ConversionRow & {
  radius: string
  diameterMm: number
}

export type DistanceWorksheetRow = {
  name: string
  dwarf: boolean
  worked: boolean
  distance: ConversionRow | null
  diameter: ConversionRow
  distanceMm: number
  diameterMm: number
  fits: boolean
  missMm: number
}

export type FitReportItem = {
  name: string
  fits: boolean
  missMm: number
  distanceMm: number
}

const SIZE_BODIES = [
  "Sun",
  "Mercury",
  "Venus",
  "Earth",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
] as const

const DISTANCE_BODIES = [...SIZE_BODIES, "Pluto"] as const

const METRIC_SIZE_UNIT: Record<(typeof SIZE_BODIES)[number], MetricUnit> = {
  Sun: "m",
  Mercury: "dm",
  Venus: "dam",
  Earth: "dam",
  Mars: "m",
  Jupiter: "km",
  Saturn: "km",
  Uranus: "dm",
  Neptune: "m",
}

const IMPERIAL_SIZE_UNIT: Record<(typeof SIZE_BODIES)[number], ImperialUnit> = {
  Sun: "ft",
  Mercury: "ft",
  Venus: "yd",
  Earth: "yd",
  Mars: "ft",
  Jupiter: "yd",
  Saturn: "ft",
  Uranus: "yd",
  Neptune: "ft",
}

type MetricUnit = "mm" | "cm" | "dm" | "m" | "dam" | "km"
type ImperialUnit = "in" | "ft" | "yd" | "mi"

const METRIC_TO_MM: Record<MetricUnit, number> = {
  mm: 1,
  cm: 10,
  dm: 100,
  m: 1000,
  dam: 10_000,
  km: 1_000_000,
}

const IMPERIAL_TO_IN: Record<ImperialUnit, number> = {
  in: 1,
  ft: 12,
  yd: 36,
  mi: 63_360,
}

export function scaleBodiesFromModel(
  model: SizePageModel
): ScaleWorksheetBody[] {
  const byName = new Map<string, ScaleWorksheetBody>()
  if (model.sun?.diameterKm != null) {
    byName.set("Sun", {
      name: "Sun",
      diameterKm: model.sun.diameterKm,
      semiMajorAxisAu: 0,
      dwarf: false,
    })
  }
  for (const section of model.planets) {
    if (section.body.diameterKm == null) continue
    byName.set(section.body.name, {
      name: section.body.name,
      diameterKm: section.body.diameterKm,
      semiMajorAxisAu: section.body.semiMajorAxisAu ?? null,
      dwarf: false,
    })
  }
  for (const section of model.dwarfPlanets) {
    if (section.body.name !== "Pluto" || section.body.diameterKm == null) {
      continue
    }
    byName.set("Pluto", {
      name: "Pluto",
      diameterKm: section.body.diameterKm,
      semiMajorAxisAu: section.body.semiMajorAxisAu ?? null,
      dwarf: true,
    })
  }
  return DISTANCE_BODIES.flatMap((name) => {
    const body = byName.get(name)
    return body ? [body] : []
  })
}

export function sizePaperLandscape(paperId: SizePaperId): {
  widthMm: number
  heightMm: number
} {
  return landscape(paperId)
}

export function distancePaperLandscape(paperId: DistancePaperId): {
  widthMm: number
  heightMm: number
} {
  return landscape(paperId)
}

function landscape(paperId: PaperFormatId): {
  widthMm: number
  heightMm: number
} {
  const format = PAPER_FORMATS[paperId]
  return { widthMm: format.heightMm, heightMm: format.widthMm }
}

export function sizeDiameterMm(diameterKm: number): number {
  return diameterKm / SIZE_KM_PER_MM
}

export function distanceScalesFor(
  system: WorksheetUnitSystem
): readonly DistanceScale[] {
  if (system === "metric") {
    return [
      {
        id: "cm-au",
        system,
        label: "1 cm = 1 AU",
        mmPerKm: 10 / KM_PER_AU,
      },
      {
        id: "mm-10mkm",
        system,
        label: "1 mm = 10,000,000 km",
        mmPerKm: 1 / 10_000_000,
      },
    ]
  }
  return [
    {
      id: "in-2.5au",
      system,
      label: "1 in = 2.5 AU",
      mmPerKm: MM_PER_INCH / (2.5 * KM_PER_AU),
    },
    {
      id: "in-250mkm",
      system,
      label: "1 in = 250,000,000 km",
      mmPerKm: MM_PER_INCH / 250_000_000,
    },
  ]
}

export function defaultDistanceScaleId(
  system: WorksheetUnitSystem
): DistanceScaleId {
  return system === "metric" ? "cm-au" : "in-2.5au"
}

export function resolveDistanceScale(
  system: WorksheetUnitSystem,
  scaleId: DistanceScaleId,
  customKmPerUnit: number
): DistanceScale {
  const presets = distanceScalesFor(system)
  const preset = presets.find((scale) => scale.id === scaleId)
  if (preset) return preset
  if (system === "metric") {
    const km = customKmPerUnit > 0 ? customKmPerUnit : 10_000_000
    return {
      id: "custom",
      system,
      label: `1 mm = ${formatPlain(km)} km`,
      mmPerKm: 1 / km,
    }
  }
  const km = customKmPerUnit > 0 ? customKmPerUnit : 250_000_000
  return {
    id: "custom",
    system,
    label: `1 in = ${formatPlain(km)} km`,
    mmPerKm: MM_PER_INCH / km,
  }
}

export function sizeWorksheetRows(
  bodies: readonly ScaleWorksheetBody[],
  system: WorksheetUnitSystem
): SizeWorksheetRow[] {
  return SIZE_BODIES.flatMap((name) => {
    const body = bodies.find((entry) => entry.name === name)
    if (!body) return []
    const diameterMm = sizeDiameterMm(body.diameterKm)
    const row =
      system === "metric"
        ? metricSizeRow(body, diameterMm)
        : imperialSizeRow(body, diameterMm)
    return [row]
  })
}

function metricSizeRow(
  body: ScaleWorksheetBody,
  diameterMm: number
): SizeWorksheetRow {
  const unit = METRIC_SIZE_UNIT[body.name as (typeof SIZE_BODIES)[number]]
  const factor = METRIC_TO_MM[unit]
  const givenValue = sigFigs(diameterMm / factor, 4)
  const answerValue = snap(givenValue * factor)
  const worked = body.name === "Sun" || body.name === "Mercury"
  return {
    name: body.name,
    dwarf: false,
    worked,
    given: `${formatPlain(givenValue)} ${unit}`,
    factor,
    work: `${formatPlain(givenValue)} × ${formatPlain(factor)} = ${formatPlain(answerValue)}`,
    answer: `${formatPlain(answerValue)} mm`,
    answerValue,
    answerUnit: "mm",
    radius: `${formatPlain(snap(answerValue / 2))} mm`,
    diameterMm,
  }
}

function imperialSizeRow(
  body: ScaleWorksheetBody,
  diameterMm: number
): SizeWorksheetRow {
  const unit = IMPERIAL_SIZE_UNIT[body.name as (typeof SIZE_BODIES)[number]]
  const factor = IMPERIAL_TO_IN[unit]
  const inches = diameterMm / MM_PER_INCH
  const givenValue = sigFigs(inches / factor, 4)
  const raw = snap(givenValue * factor)
  const answerValue = roundTo(raw, 1)
  const worked = body.name === "Sun" || body.name === "Mercury"
  return {
    name: body.name,
    dwarf: false,
    worked,
    given: `${formatPlain(givenValue)} ${unit}`,
    factor,
    work: `${formatPlain(givenValue)} × ${formatPlain(factor)} = ${formatFixed(answerValue, 1)}`,
    answer: `${formatFixed(answerValue, 1)} in`,
    answerValue,
    answerUnit: "in",
    radius: `${formatFixed(roundTo(answerValue / 2, 2), 2)} in`,
    diameterMm,
  }
}

export function distanceWorksheetRows(
  bodies: readonly ScaleWorksheetBody[],
  scale: DistanceScale,
  paper: { widthMm: number; heightMm: number }
): DistanceWorksheetRow[] {
  return DISTANCE_BODIES.flatMap((name) => {
    const body = bodies.find((entry) => entry.name === name)
    if (!body || body.semiMajorAxisAu == null) return []
    const distanceMm = body.semiMajorAxisAu * KM_PER_AU * scale.mmPerKm
    const diameterMm = body.diameterKm * scale.mmPerKm
    const worked = body.name === "Sun" || body.name === "Mercury"
    const fit = bodyFitsOnDistancePage(distanceMm, diameterMm / 2, paper)
    return [
      {
        name: body.name,
        dwarf: body.dwarf,
        worked,
        distance:
          body.name === "Sun"
            ? null
            : distanceConversion(body.name, distanceMm, scale.system, worked),
        diameter: diameterConversion(
          body.name,
          diameterMm,
          scale.system,
          worked,
          body.dwarf
        ),
        distanceMm,
        diameterMm,
        fits: fit.fits,
        missMm: fit.missMm,
      },
    ]
  })
}

function distanceConversion(
  name: string,
  distanceMm: number,
  system: WorksheetUnitSystem,
  worked: boolean
): ConversionRow {
  if (system === "metric") {
    const unit = pickMetricGivenUnit(distanceMm)
    const factor = METRIC_TO_MM[unit]
    const givenValue = sigFigs(distanceMm / factor, 4)
    const answerValue = roundTo(snap(givenValue * factor), 1)
    return conversionRow({
      name,
      dwarf: false,
      worked,
      givenValue,
      unit,
      factor,
      answerValue,
      answerUnit: "mm",
      decimals: 1,
    })
  }
  const inches = distanceMm / MM_PER_INCH
  const unit = pickImperialGivenUnit(inches)
  const factor = IMPERIAL_TO_IN[unit]
  const givenValue = sigFigs(inches / factor, 4)
  const answerValue = roundTo(snap(givenValue * factor), 1)
  return conversionRow({
    name,
    dwarf: false,
    worked,
    givenValue,
    unit,
    factor,
    answerValue,
    answerUnit: "in",
    decimals: 1,
  })
}

function diameterConversion(
  name: string,
  diameterMm: number,
  system: WorksheetUnitSystem,
  worked: boolean,
  dwarf: boolean
): ConversionRow {
  if (system === "metric") {
    const unit = pickMetricGivenUnit(diameterMm)
    const factor = METRIC_TO_MM[unit]
    const givenValue = sigFigs(Math.max(diameterMm, 1e-12) / factor, 4)
    const answerValue = sigFigs(snap(givenValue * factor), 2)
    return conversionRow({
      name,
      dwarf,
      worked,
      givenValue,
      unit,
      factor,
      answerValue,
      answerUnit: "mm",
      decimals: null,
    })
  }
  const inches = diameterMm / MM_PER_INCH
  const unit = pickImperialGivenUnit(inches)
  const factor = IMPERIAL_TO_IN[unit]
  const givenValue = sigFigs(Math.max(inches, 1e-12) / factor, 4)
  const answerValue = sigFigs(snap(givenValue * factor), 2)
  return conversionRow({
    name,
    dwarf,
    worked,
    givenValue,
    unit,
    factor,
    answerValue,
    answerUnit: "in",
    decimals: null,
  })
}

function conversionRow(input: {
  name: string
  dwarf: boolean
  worked: boolean
  givenValue: number
  unit: string
  factor: number
  answerValue: number
  answerUnit: string
  decimals: number | null
}): ConversionRow {
  const answerText =
    input.decimals == null
      ? formatPlain(input.answerValue)
      : formatFixed(input.answerValue, input.decimals)
  return {
    name: input.name,
    dwarf: input.dwarf,
    worked: input.worked,
    given: `${formatPlain(input.givenValue)} ${input.unit}`,
    factor: input.factor,
    work: `${formatPlain(input.givenValue)} × ${formatPlain(input.factor)} = ${answerText}`,
    answer: `${answerText} ${input.answerUnit}`,
    answerValue: input.answerValue,
    answerUnit: input.answerUnit,
  }
}

function pickMetricGivenUnit(mm: number): MetricUnit {
  if (mm >= 1000) return "m"
  if (mm >= 100) return "cm"
  if (mm >= 10) return "cm"
  if (mm >= 1) return "cm"
  return "cm"
}

function pickImperialGivenUnit(inches: number): ImperialUnit {
  if (inches >= 36) return "yd"
  return "ft"
}

export function bodyFitsOnDistancePage(
  distanceMm: number,
  radiusMm: number,
  paper: { widthMm: number; heightMm: number }
): { fits: boolean; missMm: number } {
  const rightLimit = paper.widthMm - PAPER_PRINT_MARGIN_MM
  const farEdge = DISTANCE_SUN_INSET_MM + distanceMm + radiusMm
  const missMm = Math.max(0, farEdge - rightLimit)
  return { fits: missMm <= 0.05, missMm }
}

export function distanceFitReport(
  rows: readonly DistanceWorksheetRow[]
): FitReportItem[] {
  return rows
    .filter((row) => row.name !== "Sun")
    .map((row) => ({
      name: row.name,
      fits: row.fits,
      missMm: row.missMm,
      distanceMm: row.distanceMm,
    }))
}

export type PackedCircle = {
  name: string
  diameterMm: number
  xMm: number
  yMm: number
}

/**
 * Reference packing used to check that the eight planets fit beside the Sun
 * edge. Students place the circles themselves.
 */
export function packSizePlanets(
  rows: readonly SizeWorksheetRow[],
  paper: { widthMm: number; heightMm: number }
): { fits: boolean; placements: PackedCircle[] } {
  const planets = rows
    .filter((row) => row.name !== "Sun")
    .map((row) => ({ name: row.name, diameterMm: row.diameterMm }))
    .sort((a, b) => b.diameterMm - a.diameterMm)

  const gap = 2
  const left = SUN_EDGE_STRIP_MM + gap
  const right = paper.widthMm - 3
  const top = 8
  const bottom = paper.heightMm - 6
  const placements: PackedCircle[] = []

  let cursorX = left
  let cursorY = top
  let rowHeight = 0

  for (const planet of planets) {
    const size = planet.diameterMm
    if (cursorX + size > right && cursorX > left) {
      cursorX = left
      cursorY += rowHeight + gap
      rowHeight = 0
    }
    if (cursorX + size > right || cursorY + size > bottom) {
      return { fits: false, placements }
    }
    placements.push({
      name: planet.name,
      diameterMm: size,
      xMm: cursorX,
      yMm: cursorY,
    })
    cursorX += size + gap
    rowHeight = Math.max(rowHeight, size)
  }

  return { fits: placements.length === planets.length, placements }
}

export function tooSmallToDraw(diameterMm: number): boolean {
  return diameterMm < MIN_DRAW_MM
}

export function convertGiven(givenValue: number, factor: number): number {
  return snap(givenValue * factor)
}

export function sigFigs(value: number, figs: number): number {
  if (!Number.isFinite(value) || value === 0) return 0
  const exp = Math.floor(Math.log10(Math.abs(value)))
  const factor = 10 ** (figs - 1 - exp)
  return Math.round(value * factor) / factor
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

function snap(value: number): number {
  if (!Number.isFinite(value) || value === 0) return 0
  return Number(value.toPrecision(12))
}

export function formatPlain(value: number): string {
  if (!Number.isFinite(value)) return "—"
  const snapped = snap(value)
  if (Object.is(snapped, -0) || snapped === 0) return "0"
  const abs = Math.abs(snapped)
  if (abs >= 1_000_000 && Number.isInteger(snapped)) return String(snapped)
  if (abs >= 1e-6) {
    const text = snapped
      .toFixed(8)
      .replace(/(\.\d*?)0+$/, "$1")
      .replace(/\.$/, "")
    return text === "-0" ? "0" : text
  }
  return snapped.toExponential(3)
}

export function formatFixed(value: number, decimals: number): string {
  return value.toFixed(decimals)
}

export function formatMiss(
  missMm: number,
  system: WorksheetUnitSystem
): string {
  if (system === "metric") return `${formatFixed(missMm, 1)} mm`
  return `${formatFixed(missMm / MM_PER_INCH, 2)} in`
}
