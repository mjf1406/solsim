import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import { bodySentenceStartName } from "@/lib/solar-system/size/size-lesson"
import { lessonPeriod } from "@/lib/solar-system/systems/system-format"

import {
  CLOCK_DAY_HOURS,
  formatSiderealClock,
  type DayLengthBody,
} from "./day-length-model"

export type DayLengthLessonPiece =
  | { kind: "text"; text: string }
  | { kind: "keyword"; word: "solar day" }
  | { kind: "period"; seconds: number }

export type DayLengthLesson = {
  paragraphs: DayLengthLessonPiece[][]
  screen: string
}

export const DAY_LENGTH_LESSON_SCREEN =
  "Every circle is the same size. The mark shows the spin, not how big the world is. When the mark comes back to the top, that world has spun once."

const SAME_CLOCK_DAY = 0.01

function text(value: string): DayLengthLessonPiece {
  return { kind: "text", text: value }
}

function clockDayComparison(periodH: number): string {
  const hours = Math.abs(periodH)
  const ratio = hours / CLOCK_DAY_HOURS
  if (ratio > 1 - SAME_CLOCK_DAY && ratio < 1 + SAME_CLOCK_DAY) {
    return "That is about as long as a 24-hour clock day on Earth."
  }
  if (hours < CLOCK_DAY_HOURS) {
    return "That is shorter than a 24-hour clock day on Earth."
  }
  return "That is longer than a 24-hour clock day on Earth."
}

function earthLesson(body: DayLengthBody): DayLengthLesson {
  const start = bodySentenceStartName(body.name)
  const clock = formatSiderealClock(body.rotationPeriodH)
  return {
    paragraphs: [
      [text(`${start} spins once compared with the stars in ${clock}.`)],
      [
        text("Clocks use 24 hours. That is a "),
        { kind: "keyword", word: "solar day" },
        text(
          ": the time from noon to the next noon. Earth also moves along its path around the Sun, so it has to turn a little farther before the Sun is overhead again."
        ),
      ],
    ],
    screen: DAY_LENGTH_LESSON_SCREEN,
  }
}

function otherBodyLesson(body: DayLengthBody): DayLengthLesson {
  const start = bodySentenceStartName(body.name)
  const paragraphs: DayLengthLessonPiece[][] = [
    [
      text(`${start} spins once in `),
      { kind: "period", seconds: Math.abs(body.rotationPeriodH) * 3_600 },
      text("."),
    ],
    [text(clockDayComparison(body.rotationPeriodH))],
  ]
  if (body.rotationPeriodH < 0) {
    paragraphs.push([text(`${start} spins the other way.`)])
  }
  return { paragraphs, screen: DAY_LENGTH_LESSON_SCREEN }
}

export function dayLengthLesson(body: DayLengthBody): DayLengthLesson {
  if (body.id === EARTH_CATALOG_ID) return earthLesson(body)
  return otherBodyLesson(body)
}

function pieceText(piece: DayLengthLessonPiece): string {
  switch (piece.kind) {
    case "text":
      return piece.text
    case "keyword":
      return piece.word
    case "period":
      return lessonPeriod(piece.seconds).display
  }
}

/** Joined lesson text, for tests that check the words students read. */
export function dayLengthLessonText(lesson: DayLengthLesson): string {
  const body = lesson.paragraphs
    .map((paragraph) => paragraph.map(pieceText).join(""))
    .join(" ")
  return `${body} ${lesson.screen}`
}
