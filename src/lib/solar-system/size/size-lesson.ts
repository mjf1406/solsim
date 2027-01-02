import { spokenNumberEnUsFromEnUsDisplay } from "@/lib/reading/spoken-number-en-us"
import {
  EARTH_CATALOG_ID,
  sphereVolumeKm3,
} from "@/lib/solar-system/size/body-size-math"

/** Same last paragraph for every body. Explains the circles once. */
export const SIZE_LESSON_SCREEN =
  "Drag the circles to compare their sizes. The bigger the circle, the wider the object. All the circles are scaled to help you see how the objects compare."

/** Width is "about the same width as Earth" when the diameter is within 10%. */
const SIMILAR_WIDTH_MIN = 0.9
const SIMILAR_WIDTH_MAX = 1.1

/** Volume is "about the same" from 0.8 to 1.25 times Earth's volume. */
const SIMILAR_VOLUME_MIN = 0.8
const SIMILAR_VOLUME_MAX = 1.25

export type SizeLessonCompareTarget = {
  catalogId: string
  name: string
  diameterKm: number
  radiusKm: number
}

export type SizeLessonInput = {
  catalogId: string
  name: string
  diameterKm: number
  radiusKm: number
  earthDiameterKm: number
  earthRadiusKm: number
  /**
   * Body used for "how many times wider" sentences.
   * Defaults to Earth (`earthDiameterKm` / `earthRadiusKm`).
   */
  compare?: SizeLessonCompareTarget
}

export type LessonPiece =
  | { kind: "text"; text: string }
  | { kind: "length"; km: number }
  | { kind: "count"; text: string }
  | {
      kind: "keyword"
      word: "diameter" | "radius" | "circumference" | "volume" | "Volume"
    }

/** Which body the lineup sentence uses as the ruler. */
export type SizeLessonLineupRuler = "compare" | "subject"

/**
 * Present when the width paragraph says how many copies line up across a diameter.
 * `rulerName` and `acrossName` are running names ("Earth", "the Moon", "the Sun").
 */
export type SizeLessonLineup = {
  ruler: SizeLessonLineupRuler
  rulerName: string
  acrossName: string
}

export type DiameterRulerSteps = {
  intro: string
  tapButton: string
  tapBody: string
  buttonLabel: string
}

export type SizeLesson = {
  paragraphs: LessonPiece[][]
  screen: string
  /** Set only when the width paragraph includes the lineup sentence. */
  lineup?: SizeLessonLineup
}

/** Short steps that teach the ruler for a diameter lineup sentence. */
export function diameterRulerSteps(
  lineup: SizeLessonLineup
): DiameterRulerSteps {
  const buttonLabel = `Use ${lineup.rulerName} as the ruler`
  return {
    intro: "Check this with the ruler.",
    tapButton: `Tap \u201C${buttonLabel}.\u201D`,
    tapBody: `Then tap ${lineup.acrossName} on the page.`,
    buttonLabel,
  }
}

export type ReadingUnitSystem = "metric" | "imperial"

/** Statute mile. Exact: 1 mile = 1.609344 kilometers. */
const KM_PER_MILE = 1.609344
/** International foot. Exact: 1 foot = 0.3048 meters. */
const METERS_PER_FOOT = 0.3048
/** Exact: 1 inch = 2.54 centimeters. */
const CM_PER_INCH = 2.54

export function bodySentenceStartName(name: string): string {
  const trimmed = name.trim()
  if (trimmed.toLowerCase() === "sun") return "The Sun"
  if (trimmed.toLowerCase() === "moon") return "The Moon"
  return trimmed
}

export function bodyRunningName(name: string): string {
  const trimmed = name.trim()
  if (trimmed.toLowerCase() === "sun") return "the Sun"
  if (trimmed.toLowerCase() === "moon") return "the Moon"
  return trimmed
}

/**
 * Length for the lesson. At least 10 km rounds to a whole kilometer.
 * Under 1 km the sentence uses meters (or centimeters) so it never says 0 km.
 */
export function formatStudentLength(km: number): string {
  if (!Number.isFinite(km) || !(km > 0)) return ""
  if (km >= 10) {
    const n = Math.round(km)
    return `${n.toLocaleString("en-US")} ${n === 1 ? "kilometer" : "kilometers"}`
  }
  if (km >= 1) {
    const n = Math.round(km * 10) / 10
    const text = n.toLocaleString("en-US", { maximumFractionDigits: 1 })
    return `${text} ${text === "1" ? "kilometer" : "kilometers"}`
  }
  const meters = km * 1000
  if (meters >= 10) {
    const n = Math.round(meters)
    return `${n.toLocaleString("en-US")} ${n === 1 ? "meter" : "meters"}`
  }
  if (meters >= 1) {
    const n = Math.round(meters * 10) / 10
    const text = n.toLocaleString("en-US", { maximumFractionDigits: 1 })
    return `${text} ${text === "1" ? "meter" : "meters"}`
  }
  const centimeters = meters * 100
  const n = Math.max(0.1, Math.round(centimeters * 10) / 10)
  const text = n.toLocaleString("en-US", { maximumFractionDigits: 1 })
  return `${text} ${text === "1" ? "centimeter" : "centimeters"}`
}

function amountPhrase(
  n: number,
  singular: string,
  plural: string,
  decimals: number
): string {
  const rounded =
    decimals === 0
      ? Math.round(n)
      : Math.round(n * 10 ** decimals) / 10 ** decimals
  const text = rounded.toLocaleString("en-US", {
    maximumFractionDigits: decimals,
  })
  return `${text} ${text === "1" ? singular : plural}`
}

/**
 * Same size bands as {@link formatStudentLength}, in miles, feet, or inches.
 */
export function formatStudentLengthImperial(km: number): string {
  if (!Number.isFinite(km) || !(km > 0)) return ""
  if (km >= 1) {
    const miles = km / KM_PER_MILE
    return amountPhrase(miles, "mile", "miles", miles >= 10 ? 0 : 1)
  }
  const meters = km * 1000
  if (meters >= 1) {
    const feet = meters / METERS_PER_FOOT
    return amountPhrase(feet, "foot", "feet", feet >= 10 ? 0 : 1)
  }
  const inches = Math.max(0.1, (meters * 100) / CM_PER_INCH)
  return amountPhrase(inches, "inch", "inches", 1)
}

function sentenceFromDisplay(display: string): string {
  const splitAt = display.lastIndexOf(" ")
  if (splitAt <= 0) return display
  const words = spokenNumberEnUsFromEnUsDisplay(display.slice(0, splitAt))
  if (!words) return display
  const phrase = `${words} ${display.slice(splitAt + 1)}`
  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`
}

/** How to say the length in the lesson, for the current unit system. */
export function spokenStudentLength(
  km: number,
  system: ReadingUnitSystem
): string {
  const display =
    system === "metric"
      ? formatStudentLength(km)
      : formatStudentLengthImperial(km)
  return sentenceFromDisplay(display)
}

const COUNT_SCALE =
  /^([\d,.]+) (million|billion|trillion|quadrillion|quintillion|sextillion|septillion|octillion|nonillion)$/

/** How to say a comparison count such as "109" or "1.3 million". */
export function spokenStudentCount(display: string): string {
  const named = display.match(COUNT_SCALE)
  const numberPart = named?.[1] ?? display
  const scale = named?.[2] ?? ""
  const words = spokenNumberEnUsFromEnUsDisplay(numberPart)
  if (!words) return display
  const phrase = scale ? `${words} ${scale}` : words
  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`
}

/**
 * Whole numbers from 10 up to 100,000.
 * From 100,000 up, three significant figures.
 * Below 10, one decimal place.
 */
export function roundStudentCount(ratio: number): number {
  if (!Number.isFinite(ratio) || !(ratio > 0)) return Number.NaN
  if (ratio >= 100_000) return roundSigFigs(ratio, 3)
  if (ratio >= 10) return Math.round(ratio)
  return Math.round(ratio * 10) / 10
}

/** Prose count: "3.7", "109", "1,316", "1.3 million". */
export function formatStudentCount(ratio: number): string {
  if (!Number.isFinite(ratio) || !(ratio > 0)) return ""
  if (ratio >= 1_000_000) return formatNamedScale(ratio)
  const rounded = roundStudentCount(ratio)
  if (!Number.isFinite(rounded)) return ""
  if (rounded >= 1_000_000) return formatNamedScale(rounded)
  if (Number.isInteger(rounded)) return rounded.toLocaleString("en-US")
  return rounded.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

const NAMED_SCALES = [
  { value: 1e30, name: "nonillion" },
  { value: 1e27, name: "octillion" },
  { value: 1e24, name: "septillion" },
  { value: 1e21, name: "sextillion" },
  { value: 1e18, name: "quintillion" },
  { value: 1e15, name: "quadrillion" },
  { value: 1e12, name: "trillion" },
  { value: 1e9, name: "billion" },
  { value: 1e6, name: "million" },
] as const

function formatNamedScale(ratio: number): string {
  let index = NAMED_SCALES.findIndex((scale) => ratio >= scale.value)
  if (index < 0) return ""
  let scale = NAMED_SCALES[index]!
  let rounded = roundSigFigs(ratio / scale.value, 2)
  if (rounded >= 1000 && index > 0) {
    index -= 1
    scale = NAMED_SCALES[index]!
    rounded = roundSigFigs(ratio / scale.value, 2)
  }
  const text = Number.isInteger(rounded)
    ? rounded.toLocaleString("en-US")
    : rounded.toLocaleString("en-US", { maximumFractionDigits: 2 })
  return `${text} ${scale.name}`
}

function roundSigFigs(n: number, sigFigs: number): number {
  if (n === 0) return 0
  const digits = Math.ceil(Math.log10(Math.abs(n)))
  const power = sigFigs - digits
  const magnitude = 10 ** power
  return Math.round(n * magnitude) / magnitude
}

function countIsOne(ratio: number): boolean {
  if (!Number.isFinite(ratio) || ratio >= 1_000_000) return false
  return roundStudentCount(ratio) === 1
}

/** "Moons", or "copies of Mars" when a plain plural would read badly. */
function bodyCountNoun(name: string, ratio: number): string {
  const one = countIsOne(ratio)
  const trimmed = name.trim()
  const noteMatch = trimmed.match(/^(.*?)(\s*\([^)]*\))$/)
  const bare = (noteMatch?.[1] ?? trimmed).trim()
  const hasNote = noteMatch != null
  const oneWord = bare.length > 0 && !/\s/.test(bare)
  const smoothPlural =
    oneWord && /^[A-Za-z]+$/.test(bare) && !/(s|x|z|ch|sh|y)$/i.test(bare)
  if (!hasNote && smoothPlural) {
    return one ? bare : `${bare}s`
  }
  const running = bodyRunningName(trimmed)
  return one ? `copy of ${running}` : `copies of ${running}`
}

function diameterIntro(
  start: string,
  widthRatio: number,
  isReference: boolean,
  compareRunning: string,
  compareIsEarth: boolean
): string {
  if (isReference) {
    return compareIsEarth
      ? `${start} is the planet we compare the others with.`
      : `${start} is the body we compare the others with.`
  }
  if (widthRatio >= 50) return `${start} is enormous!`
  if (widthRatio >= 8) return `${start} is gigantic!`
  if (widthRatio > SIMILAR_WIDTH_MAX)
    return `${start} is much bigger than ${compareRunning}.`
  if (widthRatio >= SIMILAR_WIDTH_MIN)
    return `${start} is close to ${compareRunning} in size.`
  if (widthRatio >= 0.2) return `${start} is smaller than ${compareRunning}.`
  if (widthRatio >= 0.05)
    return `${start} is a small world next to ${compareRunning}.`
  return `${start} is tiny next to ${compareRunning}.`
}

function volumeIntro(
  start: string,
  running: string,
  comparedVolume: number,
  compareRunning: string
): string | null {
  if (comparedVolume > SIMILAR_VOLUME_MAX) {
    if (comparedVolume >= 1_000_000) {
      return `${start} has an incredible amount of space inside it.`
    }
    if (comparedVolume >= 100) {
      return `${start} has a huge amount of space inside it.`
    }
    if (comparedVolume >= 10) {
      return `There is a lot of space inside ${running}.`
    }
    return `${start} has more space inside than ${compareRunning}.`
  }
  if (comparedVolume < SIMILAR_VOLUME_MIN) {
    if (comparedVolume <= 1e-6) {
      return `${start} takes up only a tiny speck of space.`
    }
    if (comparedVolume <= 0.05) {
      return `${start} has very little space inside it.`
    }
    return `There is less space inside ${running} than inside ${compareRunning}.`
  }
  return null
}

function lessonCompareTarget(input: SizeLessonInput): SizeLessonCompareTarget {
  if (input.compare) return input.compare
  return {
    catalogId: EARTH_CATALOG_ID,
    name: "Earth",
    diameterKm: input.earthDiameterKm,
    radiusKm: input.earthRadiusKm,
  }
}

/**
 * One size lesson for every body. Only the name and the numbers change.
 * Returns null when a size or the Earth comparison is missing.
 */
export function sizeLesson(input: SizeLessonInput): SizeLesson | null {
  if (!(input.diameterKm > 0) || !Number.isFinite(input.diameterKm)) return null
  if (!(input.radiusKm > 0) || !Number.isFinite(input.radiusKm)) return null
  if (!(input.earthDiameterKm > 0) || !Number.isFinite(input.earthDiameterKm)) {
    return null
  }
  if (!(input.earthRadiusKm > 0) || !Number.isFinite(input.earthRadiusKm)) {
    return null
  }

  const start = bodySentenceStartName(input.name)
  const running = bodyRunningName(input.name)
  const length = formatStudentLength(input.diameterKm)
  if (!start || !length) return null

  const compare = lessonCompareTarget(input)
  if (!(compare.diameterKm > 0) || !Number.isFinite(compare.diameterKm)) {
    return null
  }
  if (!(compare.radiusKm > 0) || !Number.isFinite(compare.radiusKm)) return null

  const compareRunning = bodyRunningName(compare.name)
  const compareStart = bodySentenceStartName(compare.name)
  const compareIsEarth = compare.catalogId === EARTH_CATALOG_ID
  const isReference = input.catalogId === compare.catalogId
  const comparedWidth = input.diameterKm / compare.diameterKm
  const comparedVolume =
    sphereVolumeKm3(input.radiusKm) / sphereVolumeKm3(compare.radiusKm)
  if (!Number.isFinite(comparedWidth) || !Number.isFinite(comparedVolume)) {
    return null
  }

  const intro: LessonPiece[] = [
    text(
      `${diameterIntro(start, comparedWidth, isReference, compareRunning, compareIsEarth)} It measures `
    ),
    { kind: "length", km: input.diameterKm },
    text(
      " across. This distance, measured through the center from one side to the other, is called its "
    ),
    { kind: "keyword", word: "diameter" },
    text(". Half of that distance, from the center to the edge, is the "),
    { kind: "keyword", word: "radius" },
    text(". The distance around the outside is the "),
    { kind: "keyword", word: "circumference" },
    text("."),
  ]

  const similarWidth =
    !isReference &&
    comparedWidth >= SIMILAR_WIDTH_MIN &&
    comparedWidth <= SIMILAR_WIDTH_MAX

  let width: LessonPiece[]
  let lineup: SizeLessonLineup | undefined = undefined
  if (isReference) {
    width = [
      text(
        compareIsEarth
          ? "Every other body on this page is compared with Earth's width."
          : `Every other body on this page is compared with ${compareRunning}'s width.`
      ),
    ]
  } else if (similarWidth) {
    width = [text(`${start} is about the same width as ${compareRunning}.`)]
  } else if (comparedWidth > 1) {
    const times = formatStudentCount(comparedWidth)
    if (!times) return null
    const noun = compareIsEarth
      ? countIsOne(comparedWidth)
        ? "Earth"
        : "Earths"
      : bodyCountNoun(compare.name, comparedWidth)
    width = comparisonPieces(
      `${start} is about `,
      times,
      ` times wider than ${compareRunning}.`,
      noun,
      running
    )
    if (lineupSentenceIncluded(noun)) {
      lineup = {
        ruler: "compare",
        rulerName: compareRunning,
        acrossName: running,
      }
    }
  } else {
    const copies = compare.diameterKm / input.diameterKm
    const times = formatStudentCount(copies)
    if (!times) return null
    const noun = bodyCountNoun(input.name, copies)
    const acrossName = compareIsEarth ? "Earth" : compareRunning
    width = comparisonPieces(
      `${compareStart} is about `,
      times,
      ` times wider than ${running}.`,
      noun,
      acrossName
    )
    if (lineupSentenceIncluded(noun)) {
      lineup = {
        ruler: "subject",
        rulerName: running,
        acrossName,
      }
    }
  }

  const similarVolume =
    !isReference &&
    comparedVolume >= SIMILAR_VOLUME_MIN &&
    comparedVolume <= SIMILAR_VOLUME_MAX

  let volume: LessonPiece[]
  if (isReference) {
    volume = [
      { kind: "keyword", word: "Volume" },
      text(
        compareIsEarth
          ? " is the space inside a body. Every other body is compared with Earth's volume."
          : ` is the space inside a body. Every other body is compared with ${compareRunning}'s volume.`
      ),
    ]
  } else if (similarVolume) {
    volume = [
      text(`${start} has about the same `),
      { kind: "keyword", word: "volume" },
      text(` as ${compareRunning}.`),
    ]
  } else if (comparedVolume > 1) {
    const times = formatStudentCount(comparedVolume)
    if (!times) return null
    const noun = compareIsEarth
      ? countIsOne(comparedVolume)
        ? "Earth"
        : "Earths"
      : bodyCountNoun(compare.name, comparedVolume)
    const lead = volumeIntro(start, running, comparedVolume, compareRunning)
    volume = volumeComparisonPieces(
      lead,
      times,
      ` ${noun} could fit inside ${running}.`,
      "about "
    )
  } else {
    const copies = 1 / comparedVolume
    const times = formatStudentCount(copies)
    if (!times) return null
    const noun = bodyCountNoun(input.name, copies)
    const lead = volumeIntro(start, running, comparedVolume, compareRunning)
    volume = volumeComparisonPieces(
      lead,
      times,
      ` ${noun} inside ${compareIsEarth ? "Earth" : compareRunning}.`,
      "you could fit about "
    )
  }

  if (width.length === 0 || volume.length === 0) return null

  return {
    paragraphs: [intro, width, volume],
    screen: SIZE_LESSON_SCREEN,
    ...(lineup ? { lineup } : {}),
  }
}

function text(value: string): LessonPiece {
  return { kind: "text", text: value }
}

/** Same gate as the lineup sentence: singular "copy of …" skips it. "copies of …" does not. */
function lineupSentenceIncluded(noun: string): boolean {
  return !noun.startsWith("copy ")
}

function comparisonPieces(
  before: string,
  times: string,
  after: string,
  noun: string,
  across: string
): LessonPiece[] {
  const pieces: LessonPiece[] = [
    text(before),
    { kind: "count", text: times },
    text(after),
  ]
  if (!lineupSentenceIncluded(noun)) return pieces
  pieces.push(
    text(" It would take about "),
    { kind: "count", text: times },
    text(` ${noun} lined up side by side to stretch across ${across}.`)
  )
  return pieces
}

function countIsHardToPicture(times: string): boolean {
  return / (quadrillion|quintillion|sextillion|septillion|octillion|nonillion)$/.test(
    times
  )
}

function volumeComparisonPieces(
  lead: string | null,
  times: string,
  ending: string,
  afterKeyword: string
): LessonPiece[] {
  const pieces: LessonPiece[] = []
  if (lead) pieces.push(text(`${lead} `))
  if (countIsHardToPicture(times)) {
    pieces.push(text("That is far too many to picture. "))
  }
  pieces.push(
    text("By "),
    { kind: "keyword", word: "volume" },
    text(`, ${afterKeyword}`),
    { kind: "count", text: times },
    text(ending)
  )
  return pieces
}

function lessonPieceText(part: LessonPiece): string {
  switch (part.kind) {
    case "text":
      return part.text
    case "length":
      return formatStudentLength(part.km)
    case "count":
      return part.text
    case "keyword":
      return part.word
  }
}

/** Joined lesson text, for tests that check the words students read. */
export function sizeLessonText(lesson: SizeLesson): string {
  const body = lesson.paragraphs
    .map((paragraph) => paragraph.map(lessonPieceText).join(""))
    .join(" ")
  return `${body} ${lesson.screen}`
}
