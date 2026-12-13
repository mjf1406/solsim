import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import {
  bodyRunningName,
  bodySentenceStartName,
} from "@/lib/solar-system/size/size-lesson"

import {
  classifyTilt,
  fromUprightDeg,
  mentionsRetrogradeSpin,
  type TiltBodyKind,
} from "./tilt-model"

export type TiltLessonView = "seasons" | "compare"

export type TiltLessonPiece =
  | { kind: "text"; text: string }
  | { kind: "keyword"; word: "axial tilt" }
  | { kind: "seasonsLink" }

export type TiltLesson = {
  paragraphs: TiltLessonPiece[][]
  screen: string
}

export type TiltLessonInput = {
  name: string
  kind: TiltBodyKind
  catalogId: string
  shownTiltDeg: number
  realTiltDeg: number
  custom: boolean
  view: TiltLessonView
}

const SEASONS_SCREEN =
  "Drag the world around the Sun, or press play. The axis keeps pointing the same way."

const COMPARE_SCREEN =
  "Each world uses its own tilt. Drag a world to change its tilt. Reset puts the real tilt back."

const MISSING_TILT =
  "Other dwarf planets and moons are not on this page. This dataset has no tilt angle for them."

function text(value: string): TiltLessonPiece {
  return { kind: "text", text: value }
}

const tiltKeyword: TiltLessonPiece = { kind: "keyword", word: "axial tilt" }

export function formatTiltNumber(deg: number): string {
  const n = Math.round(deg * 10) / 10
  return n.toFixed(1)
}

export function formatTiltDegrees(deg: number): string {
  const label = formatTiltNumber(deg)
  const n = Number(label)
  return `${label} ${n === 1 ? "degree" : "degrees"}`
}

function aboutTilt(deg: number): string {
  return `about ${formatTiltDegrees(deg)}`
}

function customEffect(shownTiltDeg: number, catalogId: string): string {
  const at = `At ${formatTiltDegrees(shownTiltDeg)}`
  const earth = catalogId === EARTH_CATALOG_ID
  if (fromUprightDeg(shownTiltDeg) < 1) {
    const sunlight = `${at}, both hemispheres get the same sunlight all year.`
    return earth ? `${sunlight} Seasons from tilt go away.` : sunlight
  }
  if (classifyTilt(shownTiltDeg) === "sideways") {
    return `${at}, one pole points at the Sun for about half the year.`
  }
  const lean = `${at}, one hemisphere leans toward the Sun for part of the year.`
  return earth ? `${lean} That half has summer.` : lean
}

function classifierSentence(
  catalogId: string,
  nameStart: string,
  obliquityDeg: number
): string {
  const tiltClass = classifyTilt(obliquityDeg)
  if (tiltClass === "upright") {
    return `${nameStart} is almost straight up.`
  }
  if (tiltClass === "upsideDown") {
    const few = Math.min(obliquityDeg, 180 - obliquityDeg)
    return `${nameStart} is almost upside down, so it spins the other way. The axis is only about ${formatTiltDegrees(few)} from straight up.`
  }
  if (tiltClass === "earthlike") {
    if (catalogId === EARTH_CATALOG_ID) {
      return "One hemisphere leans toward the Sun for part of the year. That half has summer."
    }
    return `${nameStart} is tilted, like Earth.`
  }
  const spin = mentionsRetrogradeSpin(obliquityDeg)
    ? " It also spins the other way."
    : ""
  return `${nameStart} is on its side. One pole can point at the Sun for a long time.${spin}`
}

function earthSeasonsLesson(realTiltDeg: number): TiltLesson {
  return {
    paragraphs: [
      [
        text("Earth is tilted "),
        tiltKeyword,
        text(
          ` ${aboutTilt(realTiltDeg)}. The tilt points the same way all year.`
        ),
      ],
      [
        text(
          "When the north pole leans toward the Sun, the north gets more direct sunlight and longer days. That is summer there. The south has winter at the same time."
        ),
      ],
      [
        text(
          "Six months later the north pole leans away. Summer and winter swap."
        ),
      ],
      [
        text(
          "Earth is closest to the Sun in early January. That is winter in the north. Distance does not make the seasons."
        ),
      ],
    ],
    screen: SEASONS_SCREEN,
  }
}

function realTiltParagraphs(input: TiltLessonInput): TiltLessonPiece[][] {
  const start = bodySentenceStartName(input.name)
  return [
    [
      text(`${start} is tilted `),
      tiltKeyword,
      text(` ${aboutTilt(input.shownTiltDeg)}.`),
    ],
    [text(classifierSentence(input.catalogId, start, input.shownTiltDeg))],
  ]
}

export function tiltLesson(input: TiltLessonInput): TiltLesson {
  if (
    input.view === "seasons" &&
    input.catalogId === EARTH_CATALOG_ID &&
    !input.custom
  ) {
    return earthSeasonsLesson(input.realTiltDeg)
  }

  const screen = input.view === "seasons" ? SEASONS_SCREEN : COMPARE_SCREEN
  const paragraphs: TiltLessonPiece[][] = []

  if (input.custom) {
    const running = bodyRunningName(input.name)
    const setTo = `You set ${running} to ${formatTiltDegrees(input.shownTiltDeg)}.`
    if (input.view === "compare") {
      paragraphs.push([text(`${setTo} This is a made-up tilt.`)])
    } else {
      paragraphs.push([text(setTo)])
    }
    paragraphs.push([text(customEffect(input.shownTiltDeg, input.catalogId))])
    paragraphs.push([
      text(
        `The real tilt is ${aboutTilt(input.realTiltDeg)}. Reset the slider to use it.`
      ),
    ])
  } else {
    paragraphs.push(...realTiltParagraphs(input))
    if (input.view === "seasons") {
      paragraphs.push([
        text(
          "The axis points the same way all year. The pole that leans toward the Sun gets summer."
        ),
      ])
    } else if (input.catalogId === EARTH_CATALOG_ID) {
      paragraphs.push([
        text("That tilt is why Earth has seasons. Open "),
        { kind: "seasonsLink" },
        text(" to watch a year."),
      ])
    }
  }

  if (input.view === "compare") {
    paragraphs.push([text(MISSING_TILT)])
  }

  return { paragraphs, screen }
}

function pieceText(piece: TiltLessonPiece): string {
  if (piece.kind === "text") return piece.text
  if (piece.kind === "seasonsLink") return "Seasons"
  return piece.word
}

/** Joined lesson text, for tests that check the words students read. */
export function tiltLessonText(lesson: TiltLesson): string {
  const body = lesson.paragraphs
    .map((paragraph) => paragraph.map(pieceText).join(""))
    .join(" ")
  return `${body} ${lesson.screen}`
}
