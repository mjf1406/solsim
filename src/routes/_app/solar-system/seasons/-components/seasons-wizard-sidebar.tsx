import { useEffect, useState, type ReactNode } from "react"

import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { Button } from "@/components/ui/button"
import {
  SEASON_PART_TRY_AGAIN,
  SEASON_WIZARD_STEP_COUNT,
  seasonWizardStep,
  type SeasonPartPhase,
  type SeasonWizardParagraph,
  type SeasonWizardPiece,
} from "@/lib/solar-system/tilt/seasons-wizard"

const POPOVER_CLASS =
  "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"

const AXIAL_TILT_GLOSSARY =
  "The angle between a world's spin axis and straight up from its orbit. Zero means the axis stands straight up. Earth is tilted about 23.4 degrees, and that tilt is why the seasons swap."

function LessonPiece({ piece }: { piece: SeasonWizardPiece }) {
  if (piece.kind === "text") return <>{piece.text}</>
  return (
    <ReadingKeyword
      variant="inline"
      popoverContent={
        <p className="max-w-xs text-sm leading-snug">{AXIAL_TILT_GLOSSARY}</p>
      }
      popoverContentProps={{
        side: "top",
        align: "start",
        className: POPOVER_CLASS,
      }}
    >
      {piece.word}
    </ReadingKeyword>
  )
}

function ParagraphText({ paragraph }: { paragraph: SeasonWizardParagraph }) {
  return (
    <>
      {paragraph.pieces.map((piece, index) => (
        <LessonPiece key={index} piece={piece} />
      ))}
    </>
  )
}

function paragraphVisible(
  paragraph: SeasonWizardParagraph,
  partPhase: SeasonPartPhase,
  answerRevealed: boolean
) {
  if (paragraph.reveal === "on-answer") return answerRevealed
  if (paragraph.reveal === "june-part") return partPhase === "june"
  if (paragraph.reveal === "december-part") return partPhase === "december"
  if (paragraph.reveal === "parts-done") return partPhase === "done"
  return true
}

export function SeasonsWizardCard({
  step,
  partPhase,
  partWrong,
  shaking,
  extra,
  onStep,
  onOpenSandbox,
}: {
  step: number
  partPhase: SeasonPartPhase
  partWrong: boolean
  shaking: boolean
  /** Optional control under the copy (e.g. the step-8 tilt slider). */
  extra?: ReactNode
  onStep: (step: number) => void
  onOpenSandbox: () => void
}) {
  const [hintsShown, setHintsShown] = useState(0)
  const [answerRevealed, setAnswerRevealed] = useState(false)
  const lesson = seasonWizardStep(step)
  const hints = lesson.hints ?? []
  const hintButtonLabel =
    hintsShown === 0 ? "Give me a hint" : "Give me another hint"
  /** Steps 1 and 3: Next stays off until the answer is revealed. */
  const answerLocked =
    (lesson.id === 1 || lesson.id === 3) && !answerRevealed
  /** Step 7: Next stays off until both hemisphere clicks succeed. */
  const nextLocked = answerLocked || (lesson.id === 7 && partPhase !== "done")

  useEffect(() => {
    setHintsShown(0)
    setAnswerRevealed(false)
  }, [step])

  return (
    <div
      className={`pointer-events-auto flex shrink-0 flex-col gap-2 rounded-2xl border border-white/15 bg-[#0f172a]/92 px-3 py-2.5 text-white shadow-xl backdrop-blur-md md:gap-3 md:px-4 md:py-3${shaking ? " seasons-page-shake" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-white/65">
          Step {lesson.id} of {SEASON_WIZARD_STEP_COUNT}
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          onClick={onOpenSandbox}
        >
          Sandbox
        </Button>
      </div>
      <h2 className="font-heading text-lg text-white">{lesson.title}</h2>
      <div className="space-y-2">
        {lesson.paragraphs.map((paragraph, index) => {
          if (!paragraphVisible(paragraph, partPhase, answerRevealed))
            return null
          return (
            <p key={index} className="text-sm leading-snug text-white/85">
              <ParagraphText paragraph={paragraph} />
            </p>
          )
        })}
      </div>
      {(lesson.id === 1 || lesson.id === 3) && !answerRevealed ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          onClick={() => setAnswerRevealed(true)}
        >
          {lesson.id === 3 ? "Show answer" : "Reveal the answer"}
        </Button>
      ) : null}
      {lesson.id === 6 && hintsShown > 0
        ? hints.slice(0, hintsShown).map((hint) => (
            <p
              key={hint}
              role="status"
              className="text-sm leading-snug text-white/85"
            >
              {hint}
            </p>
          ))
        : null}
      {lesson.id === 6 && hintsShown < hints.length ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          onClick={() => setHintsShown((shown) => shown + 1)}
        >
          {hintButtonLabel}
        </Button>
      ) : null}
      {lesson.id === 7 && partWrong ? (
        <p role="status" className="text-sm font-medium text-white">
          {SEASON_PART_TRY_AGAIN}
        </p>
      ) : null}
      {extra}
      <div className="flex gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          className="flex-1 border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          disabled={lesson.id <= 1}
          onClick={() => onStep(lesson.id - 1)}
        >
          Back
        </Button>
        {lesson.id < SEASON_WIZARD_STEP_COUNT ? (
          <Button
            type="button"
            className="flex-1"
            disabled={nextLocked}
            onClick={() => onStep(lesson.id + 1)}
          >
            Next
          </Button>
        ) : (
          <Button type="button" className="flex-1" onClick={onOpenSandbox}>
            Open sandbox
          </Button>
        )}
      </div>
    </div>
  )
}
