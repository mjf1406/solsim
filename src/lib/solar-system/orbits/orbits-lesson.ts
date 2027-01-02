import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import {
  bodyRunningName,
  bodySentenceStartName,
  formatStudentLength,
} from "@/lib/solar-system/size/size-lesson"
import {
  formatEccentricity,
  lessonPeriod,
} from "@/lib/solar-system/systems/system-format"
import { makeSizeCanvasId } from "@/routes/_app/concepts/size/-data"
import type {
  SizeBodyKind,
  SolarSystemJson,
} from "@/routes/_app/concepts/size/-data"

export const VENUS_CATALOG_ID = "299"
export const SEDNA_CATALOG_ID = "90377"
export const MERCURY_CATALOG_ID = "199"
export const NEPTUNE_CATALOG_ID = "899"

export const VENUS_CANVAS_ID = makeSizeCanvasId("planet", VENUS_CATALOG_ID)
export const SEDNA_CANVAS_ID = makeSizeCanvasId("dwarf", SEDNA_CATALOG_ID)
export const MERCURY_CANVAS_ID = makeSizeCanvasId("planet", MERCURY_CATALOG_ID)
export const NEPTUNE_CANVAS_ID = makeSizeCanvasId("planet", NEPTUNE_CATALOG_ID)

export const ORBITS_TOPIC_IDS = ["eccentricity", "orbital-period"] as const

export type OrbitsTopicId = (typeof ORBITS_TOPIC_IDS)[number]

export function isOrbitsTopicId(value: string): value is OrbitsTopicId {
  return (ORBITS_TOPIC_IDS as readonly string[]).includes(value)
}

export type OrbitsLessonKeyword =
  | "eccentricity"
  | "orbital period"
  | "orbit"
  | "perihelion"
  | "aphelion"
  | "Perihelion"
  | "Aphelion"
  | "periapsis"
  | "apoapsis"

export type OrbitsLessonPiece =
  | { kind: "text"; text: string }
  | { kind: "keyword"; word: OrbitsLessonKeyword; display: string }
  | { kind: "length"; km: number }
  | { kind: "period"; seconds: number }
  | { kind: "eccentricity"; value: number }

export type OrbitsTopicViewHint = {
  /** Draw real oval paths when this topic opens. */
  kepler: boolean
  /** Zoom so Sedna's path fits. */
  fitSedna: boolean
  /** Zoom to Fit outer solar system. */
  fitOuter: boolean
}

export type OrbitsTopicLesson = {
  id: OrbitsTopicId
  title: string
  focusCanvasIds: string[]
  primaryCanvasId: string
  paragraphs: OrbitsLessonPiece[][]
  objectNotes: Record<string, string>
  viewHint: OrbitsTopicViewHint
}

export type OrbitsLearning = {
  overview: OrbitsLessonPiece[][]
  topics: OrbitsTopicLesson[]
}

export type OrbitsBodyLessonInput = {
  canvasId: string
  name: string
  kind: SizeBodyKind
  parentPlanetName: string | null
  eccentricity: number | null
  periodDays: number | null
  perihelionKm: number | null
  aphelionKm: number | null
}

export type OrbitLessonBody = {
  id: string
  canvasId: string
  name: string
  eccentricity: number
  periodDays: number
  perihelionKm: number
  aphelionKm: number
}

function pieces(
  strings: TemplateStringsArray,
  ...slots: Array<string | OrbitsLessonPiece | undefined>
): OrbitsLessonPiece[] {
  const out: OrbitsLessonPiece[] = []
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

function text(value: string): OrbitsLessonPiece {
  return { kind: "text", text: value }
}

function keyword(
  word: OrbitsLessonKeyword,
  display?: string
): OrbitsLessonPiece {
  return { kind: "keyword", word, display: display ?? word }
}

function length(km: number): OrbitsLessonPiece {
  return { kind: "length", km }
}

function period(periodDays: number): OrbitsLessonPiece {
  return { kind: "period", seconds: periodDays * 86_400 }
}

function eccentricity(value: number): OrbitsLessonPiece {
  return { kind: "eccentricity", value }
}

function startName(name: string): string {
  return bodySentenceStartName(name)
}

function runningName(name: string): string {
  return bodyRunningName(name)
}

function catalogPools(json: SolarSystemJson) {
  return [
    ...(json.categories.planets ?? []),
    ...(json.categories.dwarf_planets ?? []),
    ...(json.categories.moons ?? []),
    ...(json.categories.asteroids ?? []),
    ...(json.categories.comets ?? []),
  ]
}

function catalogKind(json: SolarSystemJson, id: string): SizeBodyKind | null {
  if ((json.categories.planets ?? []).some((body) => body.id === id)) {
    return "planet"
  }
  if ((json.categories.dwarf_planets ?? []).some((body) => body.id === id)) {
    return "dwarf"
  }
  if ((json.categories.moons ?? []).some((body) => body.id === id)) {
    return "moon"
  }
  if ((json.categories.asteroids ?? []).some((body) => body.id === id)) {
    return "asteroid"
  }
  if ((json.categories.comets ?? []).some((body) => body.id === id)) {
    return "comet"
  }
  return null
}

function catalogBody(
  json: SolarSystemJson,
  id: string
): OrbitLessonBody | null {
  const body = catalogPools(json).find((item) => item.id === id)
  const kind = catalogKind(json, id)
  const e = body?.elements?.e
  const periodDays = body?.elements?.period_days
  const periAu = body?.elements?.q_au
  const apoAu = body?.elements?.apoapsis_au
  if (
    !body ||
    !kind ||
    e == null ||
    !Number.isFinite(e) ||
    periodDays == null ||
    !Number.isFinite(periodDays) ||
    periAu == null ||
    !Number.isFinite(periAu) ||
    apoAu == null ||
    !Number.isFinite(apoAu)
  ) {
    return null
  }
  return {
    id: body.id,
    canvasId: makeSizeCanvasId(kind, body.id),
    name: body.name,
    eccentricity: e,
    periodDays,
    perihelionKm: periAu * KM_PER_AU,
    aphelionKm: apoAu * KM_PER_AU,
  }
}

export function venusOrbitLessonBody(
  json: SolarSystemJson
): OrbitLessonBody | null {
  return catalogBody(json, VENUS_CATALOG_ID)
}

export function sednaOrbitLessonBody(
  json: SolarSystemJson
): OrbitLessonBody | null {
  return catalogBody(json, SEDNA_CATALOG_ID)
}

export function mercuryOrbitLessonBody(
  json: SolarSystemJson
): OrbitLessonBody | null {
  return catalogBody(json, MERCURY_CATALOG_ID)
}

export function neptuneOrbitLessonBody(
  json: SolarSystemJson
): OrbitLessonBody | null {
  return catalogBody(json, NEPTUNE_CATALOG_ID)
}

export function orbitPeriodDisplay(periodDays: number): string {
  return lessonPeriod(periodDays * 86_400).display
}

function shapeNote(name: string, value: number): string {
  const start = startName(name)
  const shown = formatEccentricity(value)
  if (value < 0.08) {
    return `${start} has a nearly circular orbit. Scientists measure how round or stretched an orbit is with a number called eccentricity. ${start}'s eccentricity of ${shown} is close to a perfect circle.`
  }
  return `${start} has a stretched orbit. Scientists measure how round or stretched an orbit is with a number called eccentricity. ${start}'s eccentricity of ${shown} means the distance from the Sun changes.`
}

function yearNote(name: string, periodDays: number, longest: boolean): string {
  const start = startName(name)
  const time = orbitPeriodDisplay(periodDays)
  if (longest) {
    return `${start} takes much longer to orbit the Sun. One trip lasts ${time}.`
  }
  return `${start} has one of the shortest years here. One trip lasts ${time}.`
}

function eccentricityTopic(
  venus: OrbitLessonBody,
  sedna: OrbitLessonBody
): OrbitsTopicLesson {
  return {
    id: "eccentricity",
    title: "Orbit shape (eccentricity)",
    focusCanvasIds: [venus.canvasId, sedna.canvasId],
    primaryCanvasId: sedna.canvasId,
    viewHint: { kepler: true, fitSedna: true, fitOuter: false },
    objectNotes: {
      [venus.canvasId]: shapeNote(venus.name, venus.eccentricity),
      [sedna.canvasId]: shapeNote(sedna.name, sedna.eccentricity),
    },
    paragraphs: [
      pieces`Some orbits are almost circles, and others are long ovals. Scientists measure that stretch with a number called ${keyword("eccentricity")}. An eccentricity of 0 is a perfect circle.`,
      pieces`${startName(venus.name)} is close to a circle, with an eccentricity of ${eccentricity(venus.eccentricity)}. ${startName(sedna.name)} has an eccentricity of ${eccentricity(sedna.eccentricity)}. Its closest point, called ${keyword("perihelion")}, is ${length(sedna.perihelionKm)} from the Sun. Its farthest point, called ${keyword("aphelion")}, is ${length(sedna.aphelionKm)} from the Sun.`,
      pieces`The paths are drawn as real ovals. Look for the labeled ${keyword("perihelion")} and ${keyword("aphelion")} marks on ${runningName(sedna.name)}'s oval.`,
    ],
  }
}

function orbitalPeriodTopic(
  mercury: OrbitLessonBody,
  neptune: OrbitLessonBody
): OrbitsTopicLesson {
  return {
    id: "orbital-period",
    title: "One full trip (orbital period)",
    focusCanvasIds: [mercury.canvasId, neptune.canvasId],
    primaryCanvasId: mercury.canvasId,
    viewHint: { kepler: false, fitSedna: false, fitOuter: true },
    objectNotes: {
      [mercury.canvasId]: yearNote(mercury.name, mercury.periodDays, false),
      [neptune.canvasId]: yearNote(neptune.name, neptune.periodDays, true),
    },
    paragraphs: [
      pieces`An ${keyword("orbital period")} is the time one full trip around the Sun takes. That trip is this world's year. ${startName(mercury.name)} finishes in ${period(mercury.periodDays)}. ${startName(neptune.name)} takes ${period(neptune.periodDays)}.`,
      [text("A longer path usually takes more time.")],
      [text("Press play and watch which trip around the Sun takes longer.")],
    ],
  }
}

function buildOverview(
  venus: OrbitLessonBody | null,
  sedna: OrbitLessonBody | null
): OrbitsLessonPiece[][] {
  const paragraphs: OrbitsLessonPiece[][] = [
    [
      text(
        "This map shows how worlds travel around the Sun. Two ideas matter here: how round a path is, and how long one trip takes."
      ),
    ],
    pieces`How round or stretched an orbit is can be measured with a number called ${keyword("eccentricity")}. The time one full trip takes is the ${keyword("orbital period")}.`,
  ]
  if (venus && sedna) {
    paragraphs.push(
      pieces`${startName(venus.name)} has a nearly circular path. ${startName(sedna.name)} has a long oval. Click a world to look closer, or open Explore topics and pick a topic to explore.`
    )
  } else {
    paragraphs.push([
      text(
        "Click a world to look closer, or open Explore topics and pick a topic to explore."
      ),
    ])
  }
  return paragraphs
}

export function evaluateOrbitsLearning(json: SolarSystemJson): OrbitsLearning {
  const venus = venusOrbitLessonBody(json)
  const sedna = sednaOrbitLessonBody(json)
  const mercury = mercuryOrbitLessonBody(json)
  const neptune = neptuneOrbitLessonBody(json)
  const topics: OrbitsTopicLesson[] = []
  if (venus && sedna) topics.push(eccentricityTopic(venus, sedna))
  if (mercury && neptune) topics.push(orbitalPeriodTopic(mercury, neptune))
  return {
    overview: buildOverview(venus, sedna),
    topics,
  }
}

export function orbitsTopicById(
  learning: OrbitsLearning,
  topicId: OrbitsTopicId | null
): OrbitsTopicLesson | null {
  if (!topicId) return null
  return learning.topics.find((topic) => topic.id === topicId) ?? null
}

function usableNumber(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function sunLesson(): OrbitsLessonPiece[][] {
  return [
    [
      text(
        "The Sun is what the other worlds orbit. This page is about their paths, not a path for the Sun."
      ),
    ],
  ]
}

function moonLesson(input: OrbitsBodyLessonInput): OrbitsLessonPiece[][] {
  const start = startName(input.name)
  const running = runningName(input.name)
  const parent = input.parentPlanetName?.trim() || "its planet"
  const paragraphs: OrbitsLessonPiece[][] = [
    [
      text(
        `${start} orbits ${parent}, and travels with ${parent} around the Sun.`
      ),
    ],
  ]
  if (usableNumber(input.eccentricity)) {
    const round = input.eccentricity < 0.08
    paragraphs.push(
      pieces`${
        round
          ? `${start}'s path is close to a circle.`
          : `${start}'s path is a stretched oval, so the distance from ${parent} changes.`
      } Scientists measure that stretch with a number called ${keyword("eccentricity")}. ${start}'s eccentricity is ${eccentricity(input.eccentricity)}.`
    )
  }
  if (usableNumber(input.perihelionKm) && usableNumber(input.aphelionKm)) {
    paragraphs.push(
      pieces`As ${running} travels around ${parent}, its distance from ${parent} changes.`
    )
    paragraphs.push(
      pieces`The farthest point is called ${keyword("apoapsis")}. ${start}'s apoapsis is ${length(input.aphelionKm)} from ${parent}.`
    )
    paragraphs.push(
      pieces`The closest point is called ${keyword("periapsis")}. ${start}'s periapsis is ${length(input.perihelionKm)} from ${parent}.`
    )
  }
  if (usableNumber(input.periodDays) && input.periodDays > 0) {
    paragraphs.push(
      pieces`An ${keyword("orbital period")} is the time one full trip takes. ${start} finishes a trip around ${parent} in ${period(input.periodDays)}.`
    )
  }
  return paragraphs
}

function sunOrbiterLesson(input: OrbitsBodyLessonInput): OrbitsLessonPiece[][] {
  const start = startName(input.name)
  const running = runningName(input.name)
  const paragraphs: OrbitsLessonPiece[][] = []
  if (usableNumber(input.eccentricity)) {
    paragraphs.push(
      pieces`${
        input.eccentricity < 0.08
          ? `${start} has a nearly circular orbit.`
          : `${start} has a stretched orbit.`
      } Scientists measure how round or stretched an orbit is with a number called ${keyword("eccentricity")}. ${start}'s eccentricity is ${eccentricity(input.eccentricity)}.`
    )
    if (usableNumber(input.perihelionKm) && usableNumber(input.aphelionKm)) {
      paragraphs.push(
        pieces`As ${running} travels along its orbit, its distance from the Sun changes.`
      )
      paragraphs.push(
        pieces`The farthest point is called ${keyword("aphelion")}. ${start}'s aphelion is ${length(input.aphelionKm)} from the Sun.`
      )
      paragraphs.push(
        pieces`The closest point is called ${keyword("perihelion")}. ${start}'s perihelion is ${length(input.perihelionKm)} from the Sun.`
      )
      paragraphs.push(
        pieces`Remember: ${keyword("Aphelion")} starts with A, just like Away! ${keyword("Aphelion")} is the point where an object is farthest from the Sun. ${keyword("Perihelion")} is the point where it is closest.`
      )
    }
  } else {
    paragraphs.push([text(`${start} travels around the Sun.`)])
  }
  if (usableNumber(input.periodDays) && input.periodDays > 0) {
    paragraphs.push(
      pieces`An ${keyword("orbital period")} is the time one full trip around the Sun takes. ${start} finishes in ${period(input.periodDays)}. That is this world's year.`
    )
  }
  return paragraphs
}

export function orbitsBodyLesson(
  input: OrbitsBodyLessonInput
): OrbitsLessonPiece[][] {
  if (input.kind === "star") return sunLesson()
  if (input.kind === "moon") return moonLesson(input)
  return sunOrbiterLesson(input)
}

function piecePlainText(piece: OrbitsLessonPiece): string {
  switch (piece.kind) {
    case "text":
      return piece.text
    case "keyword":
      return piece.display
    case "length":
      return formatStudentLength(piece.km)
    case "period":
      return lessonPeriod(piece.seconds).display
    case "eccentricity":
      return formatEccentricity(piece.value)
  }
}

/** Joined lesson text, for tests that check the words students read. */
export function orbitsLessonPlainText(
  paragraphs: OrbitsLessonPiece[][]
): string {
  return paragraphs
    .map((paragraph) => paragraph.map(piecePlainText).join(""))
    .join(" ")
}
