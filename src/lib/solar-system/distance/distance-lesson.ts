import { spokenIntegerDigitsEnUs } from "@/lib/reading/spoken-number-en-us"
import {
  KM_PER_AU,
  LIGHT_SPEED_KM_PER_S,
} from "@/lib/solar-system/distance/distance-units"
import {
  bodyRunningName,
  bodySentenceStartName,
  formatStudentLength,
  formatStudentLengthImperial,
  spokenStudentLength,
  type ReadingUnitSystem,
} from "@/lib/solar-system/size/size-lesson"
import {
  sizeBodyKindPredicationPhrase,
  type SizeBodyKind,
} from "@/routes/_app/solar-system/size/-data"

export type DistanceLessonKeyword =
  | "semi-major axis"
  | "aphelion"
  | "perihelion"
  | "Aphelion"
  | "Perihelion"
  | "apoapsis"
  | "periapsis"
  | "Apoapsis"
  | "Periapsis"

export type DistanceLessonPiece =
  | { kind: "text"; text: string }
  | { kind: "length"; km: number }
  | { kind: "lightTime"; km: number }
  | { kind: "emphasis"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "keyword"; word: DistanceLessonKeyword }

export type DistanceLesson = {
  paragraphs: DistanceLessonPiece[][]
}

export type DistanceLessonInput = {
  name: string
  kind: SizeBodyKind
  parentPlanetName: string | null
  /** Mean distance from the Sun. For a moon, this is the parent's distance. */
  distanceFromSunKm: number
  /**
   * Own orbital semi-major axis. Heliocentric for Sun-orbiters.
   * Distance from the parent for moons. Ignored for the Sun.
   */
  semiMajorAxisKm: number | null
  perihelionKm: number | null
  aphelionKm: number | null
}

const DAY_SECONDS = 86_400
const HOUR_SECONDS = 3_600
const MINUTE_SECONDS = 60

type SpokenPhrase = {
  display: string
  spoken: string
}

function pieces(
  strings: TemplateStringsArray,
  ...slots: Array<string | DistanceLessonPiece>
): DistanceLessonPiece[] {
  const out: DistanceLessonPiece[] = []
  for (let index = 0; index < strings.length; index += 1) {
    const chunk = strings[index]
    if (chunk) out.push({ kind: "text", text: chunk })
    const slot = slots[index]
    if (typeof slot === "string") {
      if (slot) out.push({ kind: "text", text: slot })
    } else if (slot) {
      out.push(slot)
    }
  }
  return out
}

function length(km: number): DistanceLessonPiece {
  return { kind: "length", km }
}

function lightTime(km: number): DistanceLessonPiece {
  return { kind: "lightTime", km }
}

function emphasis(text: string): DistanceLessonPiece {
  return { kind: "emphasis", text }
}

function bold(text: string): DistanceLessonPiece {
  return { kind: "bold", text }
}

function keyword(word: DistanceLessonKeyword): DistanceLessonPiece {
  return { kind: "keyword", word }
}

function usableKm(km: number | null | undefined): km is number {
  return typeof km === "number" && Number.isFinite(km) && km >= 0
}

function positiveKm(km: number | null | undefined): km is number {
  return typeof km === "number" && Number.isFinite(km) && km > 0
}

/** "0 kilometers" is the Sun. The shared length helper rejects zero. */
export function formatLessonLength(
  km: number,
  system: ReadingUnitSystem
): string {
  if (km === 0) return system === "metric" ? "0 kilometers" : "0 miles"
  return system === "metric"
    ? formatStudentLength(km)
    : formatStudentLengthImperial(km)
}

export function spokenLessonLength(
  km: number,
  system: ReadingUnitSystem
): string {
  if (km === 0) return system === "metric" ? "Zero kilometers" : "Zero miles"
  return spokenStudentLength(km, system)
}

function unitPhrase(
  count: number,
  singular: string,
  plural: string
): SpokenPhrase | null {
  if (count <= 0) return null
  const word = count === 1 ? singular : plural
  return {
    display: `${count.toLocaleString("en-US")} ${word}`,
    spoken: `${spokenIntegerDigitsEnUs(String(count))} ${word}`,
  }
}

function joinEnglish(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? ""
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`
}

function phraseFromParts(parts: SpokenPhrase[]): SpokenPhrase {
  if (parts.length === 0) {
    return { display: "about 0 seconds", spoken: "About zero seconds" }
  }
  return {
    display: `about ${joinEnglish(parts.map((part) => part.display))}`,
    spoken: `About ${joinEnglish(parts.map((part) => part.spoken))}`,
  }
}

/** Student light-travel time from a distance in kilometers. */
export function studentLightTimePhrase(km: number): SpokenPhrase | null {
  if (!Number.isFinite(km) || km < 0) return null
  const totalSeconds = Math.round(km / LIGHT_SPEED_KM_PER_S)
  if (totalSeconds <= 0) {
    return { display: "about 0 seconds", spoken: "About zero seconds" }
  }

  if (totalSeconds >= DAY_SECONDS) {
    const days = Math.floor(totalSeconds / DAY_SECONDS)
    const hours = Math.floor((totalSeconds % DAY_SECONDS) / HOUR_SECONDS)
    return phraseFromParts(
      [
        unitPhrase(days, "day", "days"),
        unitPhrase(hours, "hour", "hours"),
      ].filter((part): part is SpokenPhrase => part != null)
    )
  }

  if (totalSeconds >= HOUR_SECONDS) {
    const hours = Math.floor(totalSeconds / HOUR_SECONDS)
    const minutes = Math.floor((totalSeconds % HOUR_SECONDS) / MINUTE_SECONDS)
    return phraseFromParts(
      [
        unitPhrase(hours, "hour", "hours"),
        unitPhrase(minutes, "minute", "minutes"),
      ].filter((part): part is SpokenPhrase => part != null)
    )
  }

  const minutes = Math.floor(totalSeconds / MINUTE_SECONDS)
  const seconds = totalSeconds % MINUTE_SECONDS
  return phraseFromParts(
    [
      unitPhrase(minutes, "minute", "minutes"),
      unitPhrase(seconds, "second", "seconds"),
    ].filter((part): part is SpokenPhrase => part != null)
  )
}

export function formatStudentLightTime(km: number): string {
  return studentLightTimePhrase(km)?.display ?? ""
}

export function spokenStudentLightTime(km: number): string {
  return studentLightTimePhrase(km)?.spoken ?? ""
}

function sunLesson(): DistanceLesson {
  return {
    paragraphs: [
      pieces`The Sun is the starting point for every distance on this page. Its distance from itself is ${length(0)} (${bold("0 AU")}).`,
      pieces`An ${emphasis("astronomical unit")} (AU) is Earth's average distance from the Sun: ${length(KM_PER_AU)}. Scientists call that average the ${keyword("semi-major axis")}.`,
      pieces`Light takes ${lightTime(KM_PER_AU)} to travel from the Sun to Earth at that average distance.`,
    ],
  }
}

function moonLesson(input: DistanceLessonInput): DistanceLesson {
  const start = bodySentenceStartName(input.name)
  const running = bodyRunningName(input.name)
  const parent = input.parentPlanetName?.trim() || null
  const parentLabel = parent ?? "its planet"
  const parentSubject = parent ?? "That planet"
  const paragraphs: DistanceLessonPiece[][] = [
    pieces`${start} orbits ${parentLabel}. It does not orbit the Sun. ${parentSubject} does.`,
  ]

  if (positiveKm(input.distanceFromSunKm)) {
    paragraphs.push(
      pieces`On this page, ${running} is about as far from the Sun as ${parentLabel}: ${length(input.distanceFromSunKm)}. That number is ${parentLabel}'s average distance from the Sun, called the ${keyword("semi-major axis")}.`
    )
  }

  if (positiveKm(input.semiMajorAxisKm)) {
    paragraphs.push(
      pieces`${start}'s own orbit stays around ${parentLabel}. Its average distance from ${parentLabel} is ${length(input.semiMajorAxisKm)}. That average is the ${keyword("semi-major axis")} of its path around ${parentLabel}.`
    )
  }

  const apoOk = usableKm(input.aphelionKm)
  const periOk = usableKm(input.perihelionKm)
  if (apoOk || periOk) {
    paragraphs.push(
      pieces`As ${running} travels around ${parentLabel}, its distance from ${parentLabel} changes.`
    )
    if (apoOk) {
      paragraphs.push(
        pieces`The farthest point is called ${keyword("apoapsis")}. ${start}'s apoapsis is ${length(input.aphelionKm!)} from ${parentLabel}.`
      )
    }
    if (periOk) {
      paragraphs.push(
        pieces`The closest point is called ${keyword("periapsis")}. ${start}'s periapsis is ${length(input.perihelionKm!)} from ${parentLabel}.`
      )
    }
  }

  return { paragraphs }
}

function sunOrbiterLesson(input: DistanceLessonInput): DistanceLesson {
  const start = bodySentenceStartName(input.name)
  const running = bodyRunningName(input.name)
  const phrase = sizeBodyKindPredicationPhrase(input.kind)
  const paragraphs: DistanceLessonPiece[][] = []
  const semiKm = input.semiMajorAxisKm

  if (phrase && usableKm(semiKm)) {
    paragraphs.push(
      pieces`${start} is ${phrase}. Its average distance from the Sun is ${length(semiKm)}. That average is called the ${keyword("semi-major axis")}.`
    )
  } else if (phrase) {
    paragraphs.push(pieces`${start} is ${phrase}.`)
  } else {
    paragraphs.push(pieces`${start} is a body in space.`)
  }

  if (positiveKm(semiKm)) {
    paragraphs.push(
      pieces`Light from the Sun takes ${lightTime(semiKm)} to reach ${running} when it is at its average distance from the Sun. This time uses the ${keyword("semi-major axis")}. It is not the time for ${running}'s current distance, or for its closest or farthest point.`
    )
  }

  const apOk = usableKm(input.aphelionKm)
  const periOk = usableKm(input.perihelionKm)
  if (apOk || periOk) {
    paragraphs.push(
      pieces`As ${running} travels along its orbit, its distance from the Sun changes.`
    )
    if (apOk) {
      paragraphs.push(
        pieces`The farthest point is called ${keyword("aphelion")}. ${start}'s aphelion is ${length(input.aphelionKm!)} from the Sun.`
      )
    }
    if (periOk) {
      paragraphs.push(
        pieces`The closest point is called ${keyword("perihelion")}. ${start}'s perihelion is ${length(input.perihelionKm!)} from the Sun.`
      )
    }
    paragraphs.push(
      pieces`Remember: ${keyword("Aphelion")} starts with A, just like Away! ${keyword("Aphelion")} is the point where an object is farthest from the Sun. ${keyword("Perihelion")} is the point where it is closest.`
    )
  }

  return { paragraphs }
}

export function distanceLesson(input: DistanceLessonInput): DistanceLesson {
  if (input.kind === "star") return sunLesson()
  if (input.kind === "moon") return moonLesson(input)
  return sunOrbiterLesson(input)
}

function lessonPieceText(part: DistanceLessonPiece): string {
  switch (part.kind) {
    case "text":
    case "emphasis":
    case "bold":
      return part.text
    case "keyword":
      return part.word
    case "length":
      return formatLessonLength(part.km, "metric")
    case "lightTime":
      return formatStudentLightTime(part.km)
  }
}

/** Joined lesson text, for tests that check the words students read. */
export function distanceLessonText(lesson: DistanceLesson): string {
  return lesson.paragraphs
    .map((paragraph) => paragraph.map(lessonPieceText).join(""))
    .join(" ")
}
