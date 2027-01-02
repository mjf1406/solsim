import { useEffect, useState, type ReactNode } from "react"

import { SourcesPopoverButton } from "@/components/citations/sources-list"
import { LessonFinishButtons } from "@/components/lesson/lesson-finish-buttons"
import type { SourceBundle } from "@/lib/citations/lesson-sources"
import { GlossaryPopoverBody } from "@/components/reading/glossary-popover"
import { ReadingKeyword } from "@/components/reading/reading-keyword"
import { Button } from "@/components/ui/button"
import type { LessonFinishLinks } from "@/lib/lessons/sequence"
import type {
  LessonParagraph,
  LessonPiece,
  LessonStep,
} from "@/lib/lessons/types"

const POPOVER_CLASS =
  "border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"

const BODY_TEXT = "text-base leading-relaxed text-white/85 lg:text-lg"

function LessonPieceView({ piece }: { piece: LessonPiece }) {
  if (piece.kind === "text") return <>{piece.text}</>
  return (
    <ReadingKeyword
      variant="inline"
      popoverContent={<GlossaryPopoverBody word={piece.word} />}
      popoverContentProps={{
        side: "top",
        align: "start",
        className: POPOVER_CLASS,
      }}
    >
      {piece.display ?? piece.word}
    </ReadingKeyword>
  )
}

function paragraphVisible(paragraph: LessonParagraph, taskDone: boolean) {
  if (paragraph.reveal === "on-success") return taskDone
  return true
}

export function LessonWizardCard({
  step,
  stepCount,
  taskDone,
  wrong,
  wrongCount,
  extra,
  finish,
  sources,
  onStep,
  onChoice,
}: {
  step: LessonStep
  stepCount: number
  taskDone: boolean
  wrong: boolean
  wrongCount: number
  extra?: ReactNode
  finish: LessonFinishLinks
  sources?: SourceBundle
  onStep: (step: number) => void
  onChoice?: (choice: string, origin: { x: number; y: number }) => void
}) {
  const [hintsShown, setHintsShown] = useState(0)
  const [hintPulse, setHintPulse] = useState(false)
  const hints = step.hints ?? []
  const nextLocked = step.task.type !== "none" && !taskDone
  const isLastStep = step.id >= stepCount
  const hintsRemain = hintsShown < hints.length

  useEffect(() => {
    setHintsShown(0)
    setHintPulse(false)
  }, [step.id])

  useEffect(() => {
    if (taskDone) setHintPulse(false)
  }, [taskDone])

  useEffect(() => {
    if (wrongCount === 0 || taskDone || !hintsRemain) {
      setHintPulse(false)
      return
    }
    setHintPulse(true)
  }, [wrongCount, taskDone, hintsRemain])

  return (
    <div className="pointer-events-auto mx-auto flex max-h-[min(48svh,28rem)] w-full max-w-3xl shrink-0 flex-col gap-2 rounded-2xl border border-white/15 bg-[#0f172a]/92 px-3 py-2.5 text-white shadow-xl backdrop-blur-md md:max-h-[min(52svh,36rem)] md:gap-3 md:px-4 md:py-3 lg:max-h-none lg:max-w-4xl">
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-white/65 lg:text-sm">
            Step {step.id} of {stepCount}
          </p>
          {sources ? (
            <SourcesPopoverButton
              citationIds={sources.citationIds}
              simplifications={sources.simplifications}
              tone="lesson"
            />
          ) : null}
        </div>
        <h2 className="font-heading text-xl text-white lg:text-2xl">
          {step.title}
        </h2>
        <div className="space-y-2">
          {step.paragraphs.map((paragraph, index) => {
            if (!paragraphVisible(paragraph, taskDone)) {
              return null
            }
            return (
              <p key={index} className={BODY_TEXT}>
                {paragraph.pieces.map((piece, pieceIndex) => (
                  <LessonPieceView key={pieceIndex} piece={piece} />
                ))}
              </p>
            )
          })}
        </div>
        {step.task.type === "choice" && !taskDone ? (
          <div className="flex flex-wrap gap-2">
            {step.task.options.map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                variant="outline"
                className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect()
                  onChoice?.(option, {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                  })
                }}
              >
                {option}
              </Button>
            ))}
          </div>
        ) : null}
        {hintsShown > 0
          ? hints.slice(0, hintsShown).map((hint) => (
              <p key={hint} role="status" className={BODY_TEXT}>
                {hint}
              </p>
            ))
          : null}
        {hintsRemain ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={`self-start border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white${hintPulse ? " lesson-hint-pulse" : ""}`}
            onClick={() => {
              setHintPulse(false)
              setHintsShown((shown) => shown + 1)
            }}
          >
            {hintsShown === 0 ? "Give me a hint" : "Give me another hint"}
          </Button>
        ) : null}
        {wrong ? (
          <p
            role="status"
            className="text-base leading-relaxed font-medium text-white lg:text-lg"
          >
            Try again.
          </p>
        ) : null}
        {extra}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          className="min-w-[5.5rem] flex-1 border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          disabled={step.id <= 1}
          onClick={() => onStep(step.id - 1)}
        >
          Back
        </Button>
        {!isLastStep ? (
          <Button
            type="button"
            className="min-w-[5.5rem] flex-1"
            disabled={nextLocked}
            onClick={() => onStep(step.id + 1)}
          >
            Next
          </Button>
        ) : (
          <LessonFinishButtons finish={finish} locked={nextLocked} />
        )}
      </div>
    </div>
  )
}
