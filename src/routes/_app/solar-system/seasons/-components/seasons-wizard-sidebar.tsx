import { useEffect, useState, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"

import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { Button } from "@/components/ui/button"
import { SEASONS_PAGE_DEFAULT_LINK_SEARCH } from "@/routes/_app/solar-system/seasons/-url-search"
import {
  SEASON_COLOR_TRY_AGAIN,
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
  answerRevealed: boolean,
  rayFound: boolean,
  colorFound: boolean
) {
  if (paragraph.reveal === "on-answer") return answerRevealed
  if (paragraph.reveal === "ray-found") return rayFound
  if (paragraph.reveal === "color-found") return colorFound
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
  onWatchAgain,
  onRevealAnswer,
  rayFound = false,
  colorFound = false,
}: {
  step: number
  partPhase: SeasonPartPhase
  partWrong: boolean
  shaking: boolean
  /** Optional control under the copy. */
  extra?: ReactNode
  onStep: (step: number) => void
  /** Step 10. Plays the tilt from 0° to 23.4° again. */
  onWatchAgain?: () => void
  /** Steps 1, 3, and 4. Fires when the student clicks the answer button. */
  onRevealAnswer?: () => void
  /** Step 6. True after the indirect ray is clicked. */
  rayFound?: boolean
  /** Step 8. True after the direct color is clicked. */
  colorFound?: boolean
}) {
  const [hintsShown, setHintsShown] = useState(0)
  const [answerRevealed, setAnswerRevealed] = useState(false)
  const lesson = seasonWizardStep(step)
  const hints = lesson.hints ?? []
  const hintButtonLabel =
    hintsShown === 0 ? "Give me a hint" : "Give me another hint"
  /** Steps 1, 3, and 4: Next stays off until the answer is revealed. */
  const asksForAnswer = lesson.id === 1 || lesson.id === 3 || lesson.id === 4
  const answerLocked = asksForAnswer && !answerRevealed
  /** Step 6: Next stays off until the indirect ray is clicked. Step 7: until both hemisphere clicks succeed. Step 8: until the direct color is clicked. */
  const nextLocked =
    answerLocked ||
    (lesson.id === 6 && !rayFound) ||
    (lesson.id === 7 && partPhase !== "done") ||
    (lesson.id === 8 && !colorFound)

  useEffect(() => {
    setHintsShown(0)
    setAnswerRevealed(false)
  }, [step])

  return (
    <div
      className={`pointer-events-auto flex shrink-0 flex-col gap-2 rounded-2xl border border-white/15 bg-[#0f172a]/92 px-3 py-2.5 text-white shadow-xl backdrop-blur-md md:gap-3 md:px-4 md:py-3${shaking ? " seasons-page-shake" : ""}`}
    >
      <p className="text-xs font-medium text-white/65">
        Step {lesson.id} of {SEASON_WIZARD_STEP_COUNT}
      </p>
      <h2 className="font-heading text-lg text-white">{lesson.title}</h2>
      <div className="space-y-2">
        {lesson.paragraphs.map((paragraph, index) => {
          if (
            !paragraphVisible(
              paragraph,
              partPhase,
              answerRevealed,
              rayFound,
              colorFound
            )
          )
            return null
          return (
            <p key={index} className="text-sm leading-snug text-white/85">
              <ParagraphText paragraph={paragraph} />
            </p>
          )
        })}
      </div>
      {asksForAnswer && !answerRevealed ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          onClick={() => {
            setAnswerRevealed(true)
            onRevealAnswer?.()
          }}
        >
          {lesson.id === 1 ? "Reveal the answer" : "Show answer"}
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
      {lesson.id === 8 && partWrong ? (
        <p role="status" className="text-sm font-medium text-white">
          {SEASON_COLOR_TRY_AGAIN}
        </p>
      ) : null}
      {extra}
      {lesson.id === SEASON_WIZARD_STEP_COUNT ? (
        <Button asChild className="w-full">
          <Link
            to="/solar-system/seasons"
            search={SEASONS_PAGE_DEFAULT_LINK_SEARCH}
          >
            Explore in 3D
          </Link>
        </Button>
      ) : null}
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
        {onWatchAgain ? (
          <Button
            type="button"
            variant="outline"
            className="flex-1 border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={onWatchAgain}
          >
            Watch again
          </Button>
        ) : lesson.id < SEASON_WIZARD_STEP_COUNT ? (
          <Button
            type="button"
            className="flex-1"
            disabled={nextLocked}
            onClick={() => onStep(lesson.id + 1)}
          >
            Next
          </Button>
        ) : null}
      </div>
    </div>
  )
}
