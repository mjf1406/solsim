import { useEffect, useState, type PointerEvent, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  MOON_PHASES,
  moonPhaseById,
  type MoonPhaseId,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"
import {
  MOON_PHASE_PLACE_CHOICES,
  MOON_PHASE_PLACE_TRY_AGAIN,
  MOON_PHASE_TRY_AGAIN,
  MOON_PHASE_WIZARD_STEP_COUNT,
  moonLessonBeats,
  moonPhasePlacementDone,
  moonPhaseQuizConfirm,
  moonWizardStep,
  type MoonWizardParagraph,
} from "@/lib/solar-system/moon/moon-phases-wizard"
import { serializeMoonPhasesPageSearch } from "@/routes/_app/solar-system/moon-phases/-url-search"

import { EarthViewMoons } from "./earth-view-moons"

function paragraphVisible(
  paragraph: MoonWizardParagraph,
  answerRevealed: boolean,
  compareFound: boolean,
  quizFound: boolean,
  orderDone: boolean
) {
  if (paragraph.reveal === "on-answer") return answerRevealed
  if (paragraph.reveal === "compare-found") return compareFound
  if (paragraph.reveal === "order-done") return orderDone
  if (paragraph.hide === "on-answer") return !answerRevealed
  if (paragraph.hide === "compare-found") return !compareFound
  if (paragraph.hide === "quiz-found") return !quizFound
  if (paragraph.hide === "order-done") return !orderDone
  return true
}

export function MoonPhasesWizardCard({
  step,
  beat = 0,
  shaking,
  compareFound,
  compareWrong,
  quizFound,
  quizWrong,
  quizId,
  placedPhases,
  selectedPhase,
  placeWrong,
  extra,
  skyView = "both",
  onStep,
  onPickPhase,
  onSelectPhase,
  onPhasePointerDown,
  onRevealAnswer,
}: {
  step: number
  beat?: number
  shaking: boolean
  compareFound: boolean
  compareWrong: boolean
  quizFound: boolean
  quizWrong: boolean
  quizId?: MoonPhaseId
  placedPhases: MoonPhaseId[]
  selectedPhase: MoonPhaseId | null
  placeWrong: boolean
  extra?: ReactNode
  skyView?: MoonSkyView
  onStep: (step: number) => void
  onPickPhase?: (id: MoonPhaseId) => void
  onSelectPhase?: (id: MoonPhaseId) => void
  onPhasePointerDown?: (
    id: MoonPhaseId,
    event: PointerEvent<HTMLButtonElement>
  ) => void
  onRevealAnswer?: () => void
}) {
  const [hintsShown, setHintsShown] = useState(0)
  const [answerRevealed, setAnswerRevealed] = useState(false)
  const lesson = moonWizardStep(step, skyView)
  const beatText = moonLessonBeats(step, skyView)[beat]?.text
  const hints = lesson.hints ?? []
  const hintButtonLabel =
    hintsShown === 0 ? "Give me a hint" : "Give me another hint"
  const asksForAnswer = lesson.id === 1 || lesson.id === 3 || lesson.id === 4
  const orderDone = moonPhasePlacementDone(placedPhases)
  const nextLocked =
    (asksForAnswer && !answerRevealed) ||
    (lesson.id === 2 && !compareFound) ||
    (lesson.id === 10 && !quizFound) ||
    (lesson.id === 11 && !orderDone)

  useEffect(() => {
    setHintsShown(0)
    setAnswerRevealed(false)
  }, [step])

  return (
    <div
      className={`pointer-events-auto mx-auto flex w-full max-w-3xl shrink-0 flex-col gap-2 rounded-2xl border border-white/15 bg-[#0f172a]/92 px-3 py-2.5 text-white shadow-xl backdrop-blur-md md:gap-3 md:px-4 md:py-3${shaking ? " seasons-page-shake" : ""}`}
    >
      <p className="text-xs font-medium text-white/65">
        Step {lesson.id} of {MOON_PHASE_WIZARD_STEP_COUNT}
      </p>
      <h2 className="font-heading text-xl text-white">{lesson.title}</h2>
      <div className="space-y-2">
        {beatText ? (
          <p className="text-base leading-relaxed text-white/85">{beatText}</p>
        ) : (
          lesson.paragraphs.map((paragraph, index) => {
            if (
              !paragraphVisible(
                paragraph,
                answerRevealed,
                compareFound,
                quizFound,
                orderDone
              )
            )
              return null
            return (
              <p
                key={index}
                className="text-base leading-relaxed text-white/85"
              >
                {paragraph.pieces.map((piece) => piece.text).join("")}
              </p>
            )
          })
        )}
      </div>
      {lesson.id === 10 && hintsShown > 0
        ? hints.slice(0, hintsShown).map((hint) => (
            <p
              key={hint}
              role="status"
              className="text-base leading-relaxed text-white/85"
            >
              {hint}
            </p>
          ))
        : null}
      {lesson.id === 10 && !quizFound && hintsShown < hints.length ? (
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
      {lesson.id === 10 && quizFound && quizId ? (
        <p
          role="status"
          className="text-base leading-relaxed font-medium text-white"
        >
          {moonPhaseQuizConfirm(quizId)}
        </p>
      ) : null}
      {lesson.id === 10 && onPickPhase && !quizFound ? (
        <div className="flex flex-wrap gap-1.5">
          {MOON_PHASES.map((phase) => (
            <Button
              key={phase.id}
              type="button"
              size="xs"
              variant="outline"
              className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
              onClick={() => onPickPhase(phase.id)}
            >
              {phase.name}
            </Button>
          ))}
        </div>
      ) : null}
      {lesson.id === 11 && !orderDone ? (
        <div className="flex flex-nowrap justify-start gap-2 overflow-x-auto pb-1 md:flex-wrap md:justify-center md:overflow-visible">
          {MOON_PHASE_PLACE_CHOICES.map((id) => {
            const phase = moonPhaseById(id)
            const taken = placedPhases.includes(id)
            if (taken) return null
            const selected = selectedPhase === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                aria-label={phase.name}
                className={`flex ${skyView === "both" ? "w-[7.5rem]" : "w-[6.5rem]"} touch-none flex-col items-center gap-1.5 rounded-xl border px-2 py-2 ${
                  selected
                    ? "border-white bg-white/15"
                    : "border-white/20 bg-transparent hover:bg-white/10"
                }`}
                onPointerDown={(event) => onPhasePointerDown?.(id, event)}
                onClick={() => onSelectPhase?.(id)}
              >
                <EarthViewMoons
                  sizePx={skyView === "both" ? 48 : 72}
                  phaseAngleDeg={phase.angleDeg}
                  skyView={skyView}
                  layout="column"
                  title={phase.name}
                />
                <span className="text-center text-xs leading-tight font-medium text-white">
                  {phase.name}
                </span>
              </button>
            )
          })}
        </div>
      ) : null}
      {(lesson.id === 2 && compareWrong) ||
      (lesson.id === 10 && quizWrong) ||
      (lesson.id === 11 && placeWrong) ? (
        <p
          role="status"
          className="text-base leading-relaxed font-medium text-white"
        >
          {lesson.id === 11 ? MOON_PHASE_PLACE_TRY_AGAIN : MOON_PHASE_TRY_AGAIN}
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
        {asksForAnswer && !answerRevealed ? (
          <Button
            type="button"
            className="flex-1"
            onClick={() => {
              setAnswerRevealed(true)
              onRevealAnswer?.()
            }}
          >
            Show the answer
          </Button>
        ) : lesson.id < MOON_PHASE_WIZARD_STEP_COUNT ? (
          <Button
            type="button"
            className="flex-1"
            disabled={nextLocked}
            onClick={() => onStep(lesson.id + 1)}
          >
            Next
          </Button>
        ) : nextLocked ? (
          <Button type="button" className="flex-1" disabled>
            Finish
          </Button>
        ) : (
          <Button asChild className="flex-1">
            <Link
              to="/solar-system/moon-phases"
              search={serializeMoonPhasesPageSearch({
                orbit: false,
                day: 0,
                view: skyView,
              })}
            >
              Finish
            </Link>
          </Button>
        )}
      </div>
    </div>
  )
}
