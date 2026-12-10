import {
  spokenIntegerDigitsEnUs,
  spokenNumberEnUsFromEnUsDisplay,
} from "@/lib/reading/spoken-number-en-us"

/** Earth in `solar_system_data.json` (Horizons id). */
export const EARTH_CATALOG_ID = "399"

export type PhysicalSizeInput = {
  diameter_km?: number | null
  mean_radius_km?: number | null
  mass_kg?: number | null
} | null

export type SphereSize = {
  diameterKm: number
  radiusKm: number
}

function finitePositive(value: number | null | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || !(value > 0)) {
    return null
  }
  return value
}

/**
 * Sphere size from the snapshot.
 * Radius is `mean_radius_km` when that is a positive number, otherwise half
 * the diameter. Diameter is `diameter_km` when present, otherwise twice the
 * mean radius.
 */
export function sphereSizeFromPhysical(
  physical: PhysicalSizeInput | undefined
): SphereSize | null {
  if (!physical) return null
  const meanRadiusKm = finitePositive(physical.mean_radius_km)
  const listedDiameterKm = finitePositive(physical.diameter_km)

  if (meanRadiusKm != null) {
    return {
      radiusKm: meanRadiusKm,
      diameterKm: listedDiameterKm ?? meanRadiusKm * 2,
    }
  }
  if (listedDiameterKm != null) {
    return {
      diameterKm: listedDiameterKm,
      radiusKm: listedDiameterKm / 2,
    }
  }
  return null
}

/** Kilograms from the snapshot. Missing or non-positive mass is null. */
export function massKgFromPhysical(
  physical: PhysicalSizeInput | undefined
): number | null {
  if (!physical) return null
  return finitePositive(physical.mass_kg)
}

export function sphereCircumferenceKm(diameterKm: number): number {
  return Math.PI * diameterKm
}

export function sphereVolumeKm3(radiusKm: number): number {
  return (4 / 3) * Math.PI * radiusKm ** 3
}

/**
 * Scale that makes `diameterKm` about `fraction` of the shorter viewport side.
 * Caller clamps the result to the active slider range.
 */
export function pxPerKmToFitBody(
  diameterKm: number,
  viewportMinPx: number,
  fraction = 0.45
): number {
  if (!(diameterKm > 0) || !(viewportMinPx > 0) || !(fraction > 0)) return 0
  return (viewportMinPx * fraction) / diameterKm
}

export function widthRatio(
  diameterKm: number,
  earthDiameterKm: number
): number {
  return diameterKm / earthDiameterKm
}

export function volumeRatio(radiusKm: number, earthRadiusKm: number): number {
  return sphereVolumeKm3(radiusKm) / sphereVolumeKm3(earthRadiusKm)
}

/** Group a non-negative integer digit string with thousands separators. */
function groupDigits(intStr: string): string {
  const trimmed = intStr.replace(/^0+(?=\d)/, "")
  return trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

/**
 * Kilometer measurement with the stored decimals kept (trailing zeros dropped).
 * Example: `3474.8` → `3,474.8`.
 */
export function formatStoredKm(km: number): string {
  if (!Number.isFinite(km)) return "—"
  const rounded = Math.round(km * 1e6) / 1e6
  const negative = rounded < 0
  const abs = Math.abs(rounded)
  const intPart = Math.trunc(abs)
  const frac = abs - intPart
  const grouped = intPart.toLocaleString("en-US")
  const sign = negative ? "-" : ""
  if (frac < 5e-7) return `${sign}${grouped}`
  const fracDigits = frac.toFixed(6).slice(2).replace(/0+$/, "")
  return `${sign}${grouped}.${fracDigits}`
}

/**
 * Up to `sigFigs` significant figures, written in full with thousands separators.
 * Never uses `e` notation.
 */
export function formatSigFigsGrouped(value: number, sigFigs = 4): string {
  if (!Number.isFinite(value)) return "—"
  const negative = value < 0
  const abs = Math.abs(value)
  if (abs === 0) return "0"
  const body = expandPrecision(abs.toPrecision(sigFigs))
  return negative ? `-${body}` : body
}

function expandPrecision(precise: string): string {
  const lower = precise.toLowerCase()
  if (!lower.includes("e")) {
    const [intRaw, fracRaw] = lower.split(".")
    const intGrouped = groupDigits(intRaw ?? "0")
    if (!fracRaw) return intGrouped
    const frac = fracRaw.replace(/0+$/, "")
    return frac ? `${intGrouped}.${frac}` : intGrouped
  }

  const [mantissa, expRaw] = lower.split("e")
  const exp = Number(expRaw)
  const [mInt, mFrac = ""] = (mantissa ?? "").split(".")
  const digits = `${mInt}${mFrac}`.replace("-", "")
  const zeroPad = exp - mFrac.length
  if (zeroPad >= 0) {
    return groupDigits(`${digits}${"0".repeat(zeroPad)}`)
  }
  const point = digits.length + zeroPad
  if (point <= 0) {
    return `0.${"0".repeat(-point)}${digits}`
  }
  const intPart = digits.slice(0, point)
  const frac = digits.slice(point).replace(/0+$/, "")
  const grouped = groupDigits(intPart)
  return frac ? `${grouped}.${frac}` : grouped
}

/** Show powers of ten when a quantity is at least this large, or this small. */
const SCIENTIFIC_AT_LEAST = 1_000_000
const SCIENTIFIC_BELOW = 0.01

const SUPER_DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹"

export type MeasurementPower = {
  mantissa: string
  exponent: number
}

export type SizeMeasurementRow = {
  label: string
  /** Visible text, including the unit. Large values use × and a superscript power. */
  value: string
  /** How to say `value`. Not a sentence, so it has no final period. */
  spoken: string
  unit: string
  /** Set when `value` is scientific notation. The stored number is not changed. */
  power: MeasurementPower | null
  /** Full digits for `power`, including the unit. Null when `power` is null. */
  expanded: string | null
  /** How to say {@link expanded}. */
  expandedSpoken: string | null
}

function superscriptInteger(n: number): string {
  const sign = n < 0 ? "⁻" : ""
  const digits = Math.abs(n)
    .toString()
    .replace(/\d/g, (digit) => SUPER_DIGITS[Number(digit)] ?? digit)
  return sign + digits
}

function trimMantissa(mantissa: string): string {
  if (!mantissa.includes(".")) return mantissa
  return mantissa.replace(/0+$/, "").replace(/\.$/, "")
}

/** Three significant figures, split into a mantissa and a power of ten. */
export function toScientificParts(
  value: number,
  sigFigs = 3
): MeasurementPower | null {
  const abs = Math.abs(value)
  if (!Number.isFinite(abs) || abs === 0) return null
  const exponent = Math.floor(Math.log10(abs))
  const precise = (abs / 10 ** exponent).toPrecision(sigFigs)
  const lower = precise.toLowerCase()
  if (lower.includes("e")) {
    const [mantissaRaw, expRaw] = lower.split("e")
    return {
      mantissa: trimMantissa(mantissaRaw ?? precise),
      exponent: exponent + Number(expRaw),
    }
  }
  if (Number(precise) >= 10) {
    return {
      mantissa: trimMantissa((Number(precise) / 10).toPrecision(sigFigs)),
      exponent: exponent + 1,
    }
  }
  return { mantissa: trimMantissa(precise), exponent }
}

function needsScientificNotation(value: number): boolean {
  const abs = Math.abs(value)
  return abs >= SCIENTIFIC_AT_LEAST || (abs > 0 && abs < SCIENTIFIC_BELOW)
}

/** Exact: 1 mile = 1.609344 kilometers. */
const KM_PER_MILE = 1.609344
/** Exact: 1 pound = 0.45359237 kilograms. */
const KG_PER_POUND = 0.45359237

export type MeasurementUnitSystem = "metric" | "imperial"

function unitSpoken(unit: string, one: boolean): string {
  switch (unit) {
    case "km":
      return one ? "kilometer" : "kilometers"
    case "mi":
      return one ? "mile" : "miles"
    case "km³":
      return one ? "cubic kilometer" : "cubic kilometers"
    case "mi³":
      return one ? "cubic mile" : "cubic miles"
    case "kg":
      return one ? "kilogram" : "kilograms"
    case "lb":
      return one ? "pound" : "pounds"
    default:
      return unit
  }
}

function spokenExponent(exponent: number): string {
  if (exponent < 0) return `minus ${Math.abs(exponent)}`
  return String(exponent)
}

function measurementRow(
  label: string,
  quantity: string,
  unit: string,
  power: MeasurementPower | null
): SizeMeasurementRow {
  const value = power
    ? `${power.mantissa} × 10${superscriptInteger(power.exponent)} ${unit}`
    : `${quantity} ${unit}`
  const spokenUnit = unitSpoken(unit, quantity === "1")
  const phrase = power
    ? `${power.mantissa} times 10 to the ${spokenExponent(power.exponent)} ${spokenUnit}`
    : `${spokenNumberEnUsFromEnUsDisplay(quantity) || quantity} ${spokenUnit}`
  const bare = phrase.replace(/\.$/, "")
  const spoken = `${bare.charAt(0).toUpperCase()}${bare.slice(1)}`
  const expandedNumber = power ? expandScientific(power) : null
  const expanded = expandedNumber ? `${expandedNumber} ${unit}` : null
  const expandedWords = expandedNumber
    ? spokenExpandedNumber(expandedNumber)
    : ""
  const expandedSpoken =
    expandedWords === ""
      ? null
      : capitalizePhrase(
          `${expandedWords} ${unitSpoken(unit, expandedNumber === "1")}`
        )
  return { label, value, spoken, unit, power, expanded, expandedSpoken }
}

/** Digits for the rounded scientific value, with thousands separators. */
function expandScientific(power: MeasurementPower): string {
  const mantissa = power.mantissa.replace(/^-/, "")
  const [whole = "", fraction = ""] = mantissa.split(".")
  const digits = `${whole}${fraction}`.replace(/^0+(?=\d)/, "") || "0"
  const shift = power.exponent - fraction.length
  if (shift >= 0) return groupDigits(`${digits}${"0".repeat(shift)}`)
  const places = -shift
  if (places < digits.length) {
    const point = digits.length - places
    const intPart = digits.slice(0, point).replace(/^0+(?=\d)/, "") || "0"
    const fracPart = digits.slice(point)
    return `${groupDigits(intPart)}.${fracPart}`
  }
  return `0.${"0".repeat(places - digits.length)}${digits}`
}

function spokenExpandedNumber(expanded: string): string {
  const noCommas = expanded.replace(/,/g, "")
  const dot = noCommas.indexOf(".")
  const intRaw = dot === -1 ? noCommas : noCommas.slice(0, dot)
  const fracRaw = dot === -1 ? "" : noCommas.slice(dot + 1)
  let words = spokenIntegerDigitsEnUs(intRaw)
  if (fracRaw !== "") {
    const digitWords = Array.from(fracRaw, (digit) =>
      spokenIntegerDigitsEnUs(digit)
    )
    words += ` point ${digitWords.join(" ")}`
  }
  return words
}

function capitalizePhrase(phrase: string): string {
  if (!phrase) return phrase
  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`
}

function formatMiles(km: number): {
  quantity: string
  power: MeasurementPower | null
} {
  const miles = km / KM_PER_MILE
  if (needsScientificNotation(miles)) {
    const power = toScientificParts(miles)
    if (power) return { quantity: "", power }
  }
  if (miles >= 10) {
    return { quantity: Math.round(miles).toLocaleString("en-US"), power: null }
  }
  if (miles >= 1) {
    const rounded = Math.round(miles * 10) / 10
    return {
      quantity: rounded.toLocaleString("en-US", { maximumFractionDigits: 1 }),
      power: null,
    }
  }
  return {
    quantity: miles.toLocaleString("en-US", { maximumFractionDigits: 3 }),
    power: null,
  }
}

function plainRow(
  label: string,
  quantity: string,
  unit: string
): SizeMeasurementRow {
  return measurementRow(label, quantity, unit, null)
}

function scientificWhenHuge(
  label: string,
  value: number,
  unit: string
): SizeMeasurementRow {
  if (needsScientificNotation(value)) {
    const power = toScientificParts(value)
    if (power) return measurementRow(label, "", unit, power)
  }
  return plainRow(label, formatSigFigsGrouped(value), unit)
}

/**
 * Measurement rows for the sidebar.
 * Diameter and radius keep the stored kilometers.
 * Volume and mass switch to scientific notation when the digits would be hard to scan.
 * Mass is omitted when the snapshot has no mass.
 */
export function sizeMeasurementRows(input: {
  diameterKm: number
  radiusKm: number
  massKg: number | null
  unitSystem?: MeasurementUnitSystem
}): SizeMeasurementRow[] {
  const system = input.unitSystem ?? "metric"
  if (system === "imperial") {
    const diameter = formatMiles(input.diameterKm)
    const radius = formatMiles(input.radiusKm)
    const rows: SizeMeasurementRow[] = [
      measurementRow("Diameter", diameter.quantity, "mi", diameter.power),
      measurementRow("Radius", radius.quantity, "mi", radius.power),
      scientificWhenHuge(
        "Circumference",
        sphereCircumferenceKm(input.diameterKm) / KM_PER_MILE,
        "mi"
      ),
      scientificWhenHuge(
        "Volume",
        sphereVolumeKm3(input.radiusKm) / KM_PER_MILE ** 3,
        "mi³"
      ),
    ]
    if (input.massKg != null) {
      rows.push(scientificWhenHuge("Mass", input.massKg / KG_PER_POUND, "lb"))
    }
    return rows
  }

  const rows: SizeMeasurementRow[] = [
    plainRow("Diameter", formatStoredKm(input.diameterKm), "km"),
    plainRow("Radius", formatStoredKm(input.radiusKm), "km"),
    plainRow(
      "Circumference",
      formatSigFigsGrouped(sphereCircumferenceKm(input.diameterKm)),
      "km"
    ),
    scientificWhenHuge("Volume", sphereVolumeKm3(input.radiusKm), "km³"),
  ]
  if (input.massKg != null) {
    rows.push(scientificWhenHuge("Mass", input.massKg, "kg"))
  }
  return rows
}
