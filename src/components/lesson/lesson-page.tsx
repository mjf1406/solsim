import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { deepEqual } from "@tanstack/react-router"

import { LessonWizardCard } from "@/components/lesson/lesson-wizard-card"
import { burstConfetti } from "@/lib/confetti"
import { lessonSourcesForTopic } from "@/lib/citations/lesson-sources"
import type { LessonFinishLinks } from "@/lib/lessons/sequence"
import { shuffleChoiceOptions } from "@/lib/lessons/shuffle-choices"
import {
  lessonStepFromSearch,
  type LessonRouteSearch,
} from "@/lib/lessons/url-search"
import { lessonStep, type LessonStep } from "@/lib/lessons/types"

export type LessonProgress = {
  taskDone: boolean
  found: string[]
  lastChoice: string | null
  wrongCount: number
  markDone: (origin?: { x: number; y: number }) => void
  markFound: (id: string) => void
  markWrong: () => void
}

const WIZARD_CARD_INSET_FALLBACK = 220
const SHAKE_MS = 520

export function LessonPage({
  title,
  steps,
  search,
  navigateSearch,
  finish,
  visual,
  header,
  cardExtra,
}: {
  title: string
  steps: LessonStep[]
  search: LessonRouteSearch
  navigateSearch: (search: LessonRouteSearch) => void
  finish: LessonFinishLinks
  visual: (args: {
    step: LessonStep
    progress: LessonProgress
    bottomInset: number
  }) => ReactNode
  header?: ReactNode
  cardExtra?: (args: {
    step: LessonStep
    progress: LessonProgress
  }) => ReactNode
}) {
  const [lessonSteps, setLessonSteps] = useState(() =>
    shuffleChoiceOptions(steps)
  )
  const stepNumber = lessonStepFromSearch(search)
  const step = lessonStep(lessonSteps, stepNumber)
  const [seenStepId, setSeenStepId] = useState(step.id)
  const [taskDone, setTaskDone] = useState(step.task.type === "none")
  const [found, setFound] = useState<string[]>([])
  const [wrong, setWrong] = useState(false)
  const [wrongCount, setWrongCount] = useState(0)
  const [lastChoice, setLastChoice] = useState<string | null>(null)
  const [shaking, setShaking] = useState(false)
  const overlayRef = useRef<HTMLDivElement>(null)
  const [overlayInset, setOverlayInset] = useState(WIZARD_CARD_INSET_FALLBACK)
  const shakeGen = useRef(0)
  const shakeTimer = useRef(0)
  const taskDoneRef = useRef(taskDone)
  const stepsKey = steps.map((item) => `${item.id}:${item.screen}`).join("|")
  taskDoneRef.current = taskDone

  useEffect(() => {
    setLessonSteps(shuffleChoiceOptions(steps))
  }, [steps, stepsKey])

  const stepChanged = step.id !== seenStepId
  if (stepChanged) {
    setSeenStepId(step.id)
    setFound([])
    setWrong(false)
    setWrongCount(0)
    setLastChoice(null)
    setTaskDone(step.task.type === "none")
  }

  const shownTaskDone = stepChanged ? step.task.type === "none" : taskDone
  const shownWrong = stepChanged ? false : wrong
  const shownWrongCount = stepChanged ? 0 : wrongCount
  const shownLastChoice = stepChanged ? null : lastChoice
  taskDoneRef.current = shownTaskDone

  const stopShake = () => {
    shakeGen.current += 1
    window.clearTimeout(shakeTimer.current)
    setShaking(false)
  }

  const startShake = () => {
    const gen = shakeGen.current + 1
    shakeGen.current = gen
    window.clearTimeout(shakeTimer.current)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShaking(false)
      return
    }
    setShaking(false)
    window.requestAnimationFrame(() => {
      if (shakeGen.current !== gen) return
      setShaking(true)
      shakeTimer.current = window.setTimeout(() => {
        if (shakeGen.current !== gen) return
        setShaking(false)
      }, SHAKE_MS)
    })
  }

  const celebrate = (origin?: { x: number; y: number }) => {
    burstConfetti(
      origin ?? {
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.42,
      }
    )
  }

  useEffect(() => {
    stopShake()
  }, [step.id])

  useEffect(() => {
    return () => {
      shakeGen.current += 1
      window.clearTimeout(shakeTimer.current)
    }
  }, [])

  useLayoutEffect(() => {
    const el = overlayRef.current
    if (!el) return
    const update = () => {
      const measured = Math.ceil(el.getBoundingClientRect().height + 16)
      const next = Math.max(WIZARD_CARD_INSET_FALLBACK, measured)
      setOverlayInset((prev) => (prev === next ? prev : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    if (el.parentElement) observer.observe(el.parentElement)
    return () => observer.disconnect()
  }, [step.id, shownTaskDone, found.length, shownWrong])

  const progress = useMemo<LessonProgress>(
    () => ({
      taskDone: shownTaskDone,
      found,
      lastChoice: shownLastChoice,
      wrongCount: shownWrongCount,
      markDone: (origin) => {
        if (taskDoneRef.current) return
        setWrong(false)
        taskDoneRef.current = true
        setTaskDone(true)
        celebrate(origin)
      },
      markFound: (id: string) => {
        if (taskDoneRef.current || found.includes(id)) return
        setWrong(false)
        setFound((current) => {
          if (current.includes(id)) return current
          return [...current, id]
        })
        if (step.task.type === "click" && step.task.target === id) {
          taskDoneRef.current = true
          setTaskDone(true)
          celebrate()
        }
      },
      markWrong: () => {
        if (taskDoneRef.current) return
        setWrong(true)
        setWrongCount((count) => count + 1)
        startShake()
      },
    }),
    [found, shownLastChoice, shownTaskDone, shownWrongCount, step]
  )

  const goToStep = (nextStep: number) => {
    const nextSearch = nextStep <= 1 ? {} : { step: nextStep }
    if (deepEqual(nextSearch, search)) return
    navigateSearch(nextSearch)
  }

  return (
    <div
      className={`relative flex min-h-0 flex-1 flex-col bg-[#07141f]${shaking ? " seasons-page-shake" : ""}`}
    >
      <h1 className="sr-only">{title}</h1>
      {header ? (
        <div className="flex shrink-0 flex-wrap justify-end px-2 pt-2 md:px-4">
          {header}
        </div>
      ) : null}
      <div
        className="relative min-h-0 flex-1"
        style={{ paddingBottom: overlayInset }}
      >
        {visual({ step, progress, bottomInset: overlayInset })}
      </div>
      <div
        ref={overlayRef}
        className="pointer-events-none absolute inset-x-2 bottom-2 z-10 flex flex-col gap-1.5 md:inset-x-6 md:bottom-3 md:gap-2"
      >
        <LessonWizardCard
          step={step}
          stepCount={lessonSteps.length}
          taskDone={shownTaskDone}
          wrong={shownWrong}
          wrongCount={shownWrongCount}
          extra={cardExtra?.({ step, progress })}
          finish={finish}
          sources={lessonSourcesForTopic(finish.topic)}
          onStep={goToStep}
          onChoice={(choice, origin) => {
            if (step.task.type !== "choice") return
            setLastChoice(choice)
            if (choice === step.task.answer) {
              progress.markDone(origin)
              return
            }
            progress.markWrong()
          }}
        />
      </div>
    </div>
  )
}
