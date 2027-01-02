import type { LessonGlossaryWord } from "./glossary"

export type LessonPiece =
  | { kind: "text"; text: string }
  | { kind: "keyword"; word: LessonGlossaryWord; display?: string }

export type LessonParagraph = {
  pieces: LessonPiece[]
  reveal?: "on-success"
}

export type LessonTask =
  | { type: "none" }
  | { type: "click"; target: string }
  | { type: "choice"; answer: string; options: string[] }
  | { type: "reach"; target: string }

export type LessonStep = {
  id: number
  title: string
  screen: string
  paragraphs: LessonParagraph[]
  hints?: string[]
  task: LessonTask
}

export function lessonStep(steps: LessonStep[], id: number): LessonStep {
  return steps.find((step) => step.id === id) ?? steps[0]!
}

export function textOf(step: LessonStep): string {
  return step.paragraphs
    .flatMap((paragraph) =>
      paragraph.pieces.map((piece) =>
        piece.kind === "text" ? piece.text : (piece.display ?? piece.word)
      )
    )
    .join("")
}

export function isTaskStep(step: LessonStep): boolean {
  return (
    step.task.type === "click" ||
    step.task.type === "choice" ||
    step.task.type === "reach"
  )
}

export function lessonText(text: string): LessonParagraph {
  return { pieces: [{ kind: "text", text }] }
}

export function lessonSuccess(text: string): LessonParagraph {
  return { reveal: "on-success", pieces: [{ kind: "text", text }] }
}
