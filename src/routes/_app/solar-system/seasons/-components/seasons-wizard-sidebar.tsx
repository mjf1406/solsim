import { useState } from "react"
import { createPortal } from "react-dom"
import { Pause, Play } from "lucide-react"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { Button } from "@/components/ui/button"
import {
  SEASON_AXIS_ORBITS_BEFORE_ANSWER,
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
        side: "bottom",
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
  showAnswer: boolean,
  partPhase: SeasonPartPhase
) {
  if (paragraph.reveal === "orbit") return showAnswer
  if (paragraph.reveal === "june-part") return partPhase === "june"
  if (paragraph.reveal === "december-part") return partPhase === "december"
  if (paragraph.reveal === "parts-done") return partPhase === "done"
  return true
}

export function SeasonsWizardSidebar({
  step,
  orbitPlaying,
  orbitAnswerVisible,
  orbitsFinished,
  partPhase,
  partWrong,
  shaking,
  onStep,
  onToggleOrbit,
  onOpenSandbox,
  onTryFlatTilt,
}: {
  step: number
  orbitPlaying: boolean
  orbitAnswerVisible: boolean
  orbitsFinished: number
  partPhase: SeasonPartPhase
  partWrong: boolean
  shaking: boolean
  onStep: (step: number) => void
  onToggleOrbit: () => void
  onOpenSandbox: () => void
  onTryFlatTilt: () => void
}) {
  const { leftSidebarContentMount, leftSidebarFooterMount } =
    useAppHeaderSlots()
  const [forcedReveal, setForcedReveal] = useState(false)
  const [hintsShown, setHintsShown] = useState(0)
  const lesson = seasonWizardStep(step)
  const showAnswer = orbitAnswerVisible || forcedReveal
  const hints = lesson.hints ?? []
  const hintButtonLabel =
    hintsShown === 0 ? "Give me a hint" : "Give me another hint"

  if (!leftSidebarContentMount) return null

  return (
    <>
      {createPortal(
        <div
          className={`flex flex-col gap-3 px-1${shaking ? " seasons-page-shake" : ""}`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-sidebar-foreground/70">
              Step {lesson.id} of {SEASON_WIZARD_STEP_COUNT}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onOpenSandbox}
            >
              Sandbox
            </Button>
          </div>
          <h2 className="font-heading text-lg text-sidebar-foreground">
            {lesson.title}
          </h2>
          <div className="space-y-3">
            {lesson.paragraphs.map((paragraph, index) => {
              if (!paragraphVisible(paragraph, showAnswer, partPhase)) {
                return null
              }
              if (paragraph.play) {
                return (
                  <div key={index} className="flex items-stretch gap-3">
                    <Button
                      type="button"
                      className="!h-auto w-12 shrink-0 self-stretch !rounded-2xl px-0"
                      aria-label={
                        orbitPlaying ? "Pause the orbit" : "Play one orbit"
                      }
                      aria-pressed={orbitPlaying}
                      onClick={onToggleOrbit}
                    >
                      {orbitPlaying ? <Pause /> : <Play />}
                    </Button>
                    <p className="text-sm leading-snug text-sidebar-foreground/85">
                      <ParagraphText paragraph={paragraph} />
                    </p>
                  </div>
                )
              }
              return (
                <p
                  key={index}
                  className="text-sm leading-snug text-sidebar-foreground/85"
                >
                  <ParagraphText paragraph={paragraph} />
                </p>
              )
            })}
          </div>
          {lesson.id === 4 && hintsShown > 0
            ? hints.slice(0, hintsShown).map((hint) => (
                <p
                  key={hint}
                  role="status"
                  className="text-sm leading-snug text-sidebar-foreground/85"
                >
                  {hint}
                </p>
              ))
            : null}
          {lesson.id === 4 && hintsShown < hints.length ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="self-start"
              onClick={() => setHintsShown((shown) => shown + 1)}
            >
              {hintButtonLabel}
            </Button>
          ) : null}
          {lesson.id === 1 && !showAnswer ? (
            <p className="text-sm text-sidebar-foreground/70">
              Watched {orbitsFinished} of {SEASON_AXIS_ORBITS_BEFORE_ANSWER}
            </p>
          ) : null}
          {lesson.id === 1 && !showAnswer ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="self-start"
              onClick={() => setForcedReveal(true)}
            >
              Show answer
            </Button>
          ) : null}
          {lesson.id === 5 && partWrong ? (
            <p
              role="status"
              className="text-sm font-medium text-sidebar-foreground"
            >
              {SEASON_PART_TRY_AGAIN}
            </p>
          ) : null}
          {lesson.id === SEASON_WIZARD_STEP_COUNT ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="self-start"
              onClick={onTryFlatTilt}
            >
              Try Earth at 0° tilt
            </Button>
          ) : null}
        </div>,
        leftSidebarContentMount
      )}
      {leftSidebarFooterMount
        ? createPortal(
            <div className="flex gap-2 border-t border-sidebar-border p-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                disabled={lesson.id <= 1}
                onClick={() => onStep(lesson.id - 1)}
              >
                Back
              </Button>
              {lesson.id < SEASON_WIZARD_STEP_COUNT ? (
                <Button
                  type="button"
                  className="flex-1"
                  onClick={() => onStep(lesson.id + 1)}
                >
                  Next
                </Button>
              ) : (
                <Button
                  type="button"
                  className="flex-1"
                  onClick={onOpenSandbox}
                >
                  Open sandbox
                </Button>
              )}
            </div>,
            leftSidebarFooterMount
          )
        : null}
    </>
  )
}
