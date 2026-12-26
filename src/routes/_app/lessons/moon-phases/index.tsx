import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react"
import {
  createFileRoute,
  deepEqual,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { moonLessonExportTarget } from "@/lib/export/page-export-target"
import { useMoonSkyView } from "@/hooks/use-moon-sky-view"
import {
  moonPhaseById,
  wrapMoonDay,
  type MoonPhaseId,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"
import {
  moonLessonBeats,
  moonPhaseDropSlot,
  moonPhasePlaceMatches,
  moonPhaseQuizAnswer,
} from "@/lib/solar-system/moon/moon-phases-wizard"
import {
  MoonPhasesCanvas,
  moonPhaseSlotsFromDrag,
} from "../../solar-system/moon-phases/-components/moon-phases-canvas"
import { EarthViewMoons } from "../../solar-system/moon-phases/-components/earth-view-moons"
import { MoonPhasesWizardCard } from "../../solar-system/moon-phases/-components/moon-phases-wizard-sidebar"
import { MoonSkyViewToggle } from "../../solar-system/moon-phases/-components/moon-sky-view-toggle"
import {
  moonPhasesLessonStepFromSearch,
  moonPhasesLessonViewFromSearch,
  parseMoonPhasesLessonRouteSearch,
  serializeMoonPhasesLessonSearch,
  type MoonPhasesLessonRouteSearch,
} from "./-url-search"

const WIZARD_CARD_INSET_FALLBACK = 220
const MONTH_PLAY_DAYS_PER_SECOND = 2.4
const DRAG_MOVE_PX = 6
const DRAG_GHOST_GAP = 12

function fallbackMoonDragDisks(
  clientX: number,
  clientY: number,
  sizePx: number,
  skyView: MoonSkyView
): DOMRect[] {
  const labelPx = Math.max(11, Math.min(16, Math.round(sizePx * 0.22)))
  const stackHeight = sizePx + 2 + labelPx * 2.2
  const pair = skyView === "both"
  const height = pair ? stackHeight * 2 + 6 : stackHeight
  const top = clientY - DRAG_GHOST_GAP - height
  const left = clientX - sizePx / 2
  if (!pair) return [new DOMRect(left, top, sizePx, sizePx)]
  return [
    new DOMRect(left, top, sizePx, sizePx),
    new DOMRect(left, top + stackHeight + 6, sizePx, sizePx),
  ]
}

export const Route = createFileRoute("/_app/lessons/moon-phases/")({
  validateSearch: (
    search: Record<string, unknown>
  ): MoonPhasesLessonRouteSearch => parseMoonPhasesLessonRouteSearch(search),
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr)
    if (!params.has("step")) return
    const parsed = parseMoonPhasesLessonRouteSearch({
      step: params.get("step"),
      view: params.get("view"),
    })
    if (parsed.step != null) return
    throw redirect({
      to: "/lessons/moon-phases",
      search: parsed.view ? { view: parsed.view } : {},
    })
  },
  errorComponent: MoonPhasesLessonRouteError,
  component: MoonPhasesLessonPage,
})

function MoonPhasesLessonRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Moon phases</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function MoonPhasesLessonPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { setHideAppSidebars } = useAppHeaderSlots()
  const step = moonPhasesLessonStepFromSearch(search)
  const urlView = moonPhasesLessonViewFromSearch(search)

  const [day, setDay] = useState(11.25)
  const [beat, setBeat] = useState(0)
  const [compareFound, setCompareFound] = useState(false)
  const [compareWrong, setCompareWrong] = useState(false)
  const [answerRevealed, setAnswerRevealed] = useState(false)
  const [quizRound, setQuizRound] = useState(0)
  const [quizFound, setQuizFound] = useState(false)
  const [quizWrong, setQuizWrong] = useState(false)
  const [placedPhases, setPlacedPhases] = useState<MoonPhaseId[]>([])
  const [selectedPhase, setSelectedPhase] = useState<MoonPhaseId | null>(null)
  const [placeWrong, setPlaceWrong] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [dragGhost, setDragGhost] = useState<{
    id: MoonPhaseId
    x: number
    y: number
  } | null>(null)
  const [hoveredSlots, setHoveredSlots] = useState<MoonPhaseId[]>([])
  const remindTimer = useRef(0)
  const shakeGen = useRef(0)
  const overlayRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{
    id: MoonPhaseId
    pointerId: number
    startX: number
    startY: number
    moved: boolean
  } | null>(null)
  const ignoreSelectRef = useRef(false)
  const placedPhasesRef = useRef(placedPhases)
  placedPhasesRef.current = placedPhases
  const [overlayInset, setOverlayInset] = useState(WIZARD_CARD_INSET_FALLBACK)
  const [pickerMoonSize, setPickerMoonSize] = useState(56)
  const pickerMoonSizeRef = useRef(pickerMoonSize)
  pickerMoonSizeRef.current = pickerMoonSize
  const ghostPointerRef = useRef<{ x: number; y: number } | null>(null)

  const viewRef = useRef<MoonSkyView>("both")
  const stepRef = useRef(step)
  stepRef.current = step
  const publishView = useCallback(
    (nextView: MoonSkyView) => {
      const searchNext = serializeMoonPhasesLessonSearch({
        step: stepRef.current,
        view: nextView,
      })
      if (deepEqual(searchNext, search)) return
      void navigate({ replace: true, search: searchNext })
    },
    [navigate, search]
  )
  const { view, setView } = useMoonSkyView({
    urlView,
    publish: publishView,
  })
  viewRef.current = view
  const beats = moonLessonBeats(step, view)
  const quizId = moonPhaseQuizAnswer(quizRound)
  const quizDay = moonPhaseById(quizId).day

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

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
  }, [
    step,
    beat,
    compareFound,
    quizFound,
    placedPhases.length,
    selectedPhase,
    answerRevealed,
  ])

  useEffect(() => {
    window.clearTimeout(remindTimer.current)
    shakeGen.current += 1
    setShaking(false)
    setCompareWrong(false)
    setQuizWrong(false)
    setPlaceWrong(false)
    setAnswerRevealed(false)
    setBeat(0)
    setSelectedPhase(null)
    setDragGhost(null)
    setHoveredSlots([])
    dragRef.current = null
    ghostPointerRef.current = null
    ignoreSelectRef.current = false
    if (step === 1) setDay(11.25)
    if (step === 5) setDay(0)
    if (step === 10) {
      setQuizRound(0)
      setQuizFound(false)
      setDay(moonPhaseById(moonPhaseQuizAnswer(0)).day)
    }
    if (step === 11) {
      setPlacedPhases([])
      setDay(moonPhaseById("new").day)
    }
    if (step !== 2) setCompareFound(false)
    const nextBeats = moonLessonBeats(step, viewRef.current)
    if (nextBeats[0]) setDay(nextBeats[0].day)
  }, [step])

  useEffect(() => {
    if (step !== 5) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setDay((current) =>
        wrapMoonDay(current + dt * MONTH_PLAY_DAYS_PER_SECOND)
      )
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [step])

  useEffect(() => {
    return () => {
      window.clearTimeout(remindTimer.current)
    }
  }, [])

  const publishStep = (next: number) => {
    const searchNext = serializeMoonPhasesLessonSearch({
      step: next,
      view: viewRef.current,
    })
    if (deepEqual(searchNext, search)) return
    void navigate({ replace: true, search: searchNext })
  }

  const startShake = (markWrong: () => void) => {
    window.clearTimeout(remindTimer.current)
    const gen = shakeGen.current + 1
    shakeGen.current = gen
    markWrong()
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShaking(false)
      return
    }
    setShaking(false)
    window.requestAnimationFrame(() => {
      if (shakeGen.current !== gen) return
      setShaking(true)
      remindTimer.current = window.setTimeout(() => {
        if (shakeGen.current !== gen) return
        setShaking(false)
      }, 520)
    })
  }

  const tryPlace = (phaseId: MoonPhaseId, slotId: MoonPhaseId) => {
    const placed = placedPhasesRef.current
    if (placed.includes(phaseId) || placed.includes(slotId)) return
    if (!moonPhasePlaceMatches(phaseId, slotId)) {
      startShake(() => setPlaceWrong(true))
      setSelectedPhase(null)
      return
    }
    setPlaceWrong(false)
    setSelectedPhase(null)
    setPlacedPhases((current) =>
      current.includes(phaseId) ? current : [...current, phaseId]
    )
  }

  useEffect(() => {
    if (step !== 11) return
    const slotsFromDrag = (clientX: number, clientY: number) =>
      moonPhaseSlotsFromDrag(
        clientX,
        clientY,
        ghostPointerRef.current,
        fallbackMoonDragDisks(
          clientX,
          clientY,
          pickerMoonSizeRef.current,
          viewRef.current
        )
      )
    const onMove = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current
      if (!drag || event.pointerId !== drag.pointerId) return
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      if (!drag.moved && dx * dx + dy * dy < DRAG_MOVE_PX * DRAG_MOVE_PX) {
        return
      }
      drag.moved = true
      setDragGhost({ id: drag.id, x: event.clientX, y: event.clientY })
      const overlapped = slotsFromDrag(event.clientX, event.clientY)
      ghostPointerRef.current = { x: event.clientX, y: event.clientY }
      setHoveredSlots((current) =>
        current.length === overlapped.length &&
        current.every((id, index) => id === overlapped[index])
          ? current
          : overlapped
      )
    }
    const onUp = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current
      if (!drag || event.pointerId !== drag.pointerId) return
      const slotId = drag.moved
        ? moonPhaseDropSlot(
            drag.id,
            slotsFromDrag(event.clientX, event.clientY)
          )
        : null
      dragRef.current = null
      ghostPointerRef.current = null
      setDragGhost(null)
      setHoveredSlots([])
      if (!drag.moved) return
      ignoreSelectRef.current = true
      if (!slotId) return
      tryPlace(drag.id, slotId)
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
    }
  }, [step])

  const handleStep = (next: number) => {
    if (next === step + 1 && beats.length > 0 && beat < beats.length - 1) {
      const nextBeat = beat + 1
      setBeat(nextBeat)
      const item = beats[nextBeat]
      if (item) setDay(item.day)
      return
    }
    if (next === step + 1 && step === 10 && quizRound < 2) {
      const nextRound = quizRound + 1
      setQuizRound(nextRound)
      setQuizFound(false)
      setQuizWrong(false)
      setDay(moonPhaseById(moonPhaseQuizAnswer(nextRound)).day)
      return
    }
    publishStep(next)
  }

  const canvasDay = step === 10 ? quizDay : day
  const beatCaption = beats[beat]?.caption
  const hidePhaseLabels = step === 5 || (step === 10 && !quizFound)
  const showWaxingWaning = step >= 5 && !(step === 10 && !quizFound)
  const ghostPhase = dragGhost ? moonPhaseById(dragGhost.id) : null

  return (
    <div
      className={`flex h-[calc(100svh-var(--app-header-h))] w-full flex-col px-2 pt-2 pb-2 sm:px-4 sm:pt-4 sm:pb-4${shaking ? " seasons-page-shake" : ""}`}
    >
      <h1 className="sr-only">Moon phases lesson</h1>
      <PageExportHeaderButton
        target={moonLessonExportTarget(
          step,
          view === "both" ? undefined : view
        )}
      />
      <div className="mb-2 flex shrink-0 flex-wrap justify-end">
        <MoonSkyViewToggle view={view} onViewChange={setView} />
      </div>
      <div className="relative min-h-0 flex-1">
        {step === 1 ? (
          <MoonPhasesCanvas
            view="shape-teach"
            day={day}
            fillParent
            bottomInset={overlayInset}
            skyView={view}
          />
        ) : step === 2 ? (
          <MoonPhasesCanvas
            view="compare-shadow"
            day={day}
            fillParent
            bottomInset={overlayInset}
            compareLocked={compareFound}
            skyView={view}
            onPickCompare={(choice) => {
              if (compareFound) return
              if (choice !== "phase") {
                startShake(() => setCompareWrong(true))
                return
              }
              setCompareWrong(false)
              setCompareFound(true)
            }}
          />
        ) : step === 3 ? (
          <MoonPhasesCanvas
            view="space"
            day={day}
            fillParent
            bottomInset={overlayInset}
            showEarthView={false}
            showWaxingWaning={false}
            showOrbitLabels={false}
            skyView={view}
            caption={
              answerRevealed
                ? "The Sun always lights half of the Moon."
                : "Look at each Moon."
            }
          />
        ) : step === 4 ? (
          <MoonPhasesCanvas
            view="direction-teach"
            day={day}
            fillParent
            bottomInset={overlayInset}
            answerRevealed={answerRevealed}
            skyView={view}
          />
        ) : step === 11 ? (
          <MoonPhasesCanvas
            view="place"
            day={day}
            fillParent
            bottomInset={overlayInset}
            showEarthView={false}
            placedPhases={placedPhases}
            hoveredSlots={hoveredSlots}
            skyView={view}
            onPickSlot={(slotId) => {
              if (!selectedPhase) return
              tryPlace(selectedPhase, slotId)
            }}
          />
        ) : (
          <MoonPhasesCanvas
            view="orbit"
            day={canvasDay}
            fillParent
            bottomInset={overlayInset}
            allowSeek={step === 5}
            showEarthView
            earthViewLarge
            showPhaseName={!hidePhaseLabels}
            showLitPercent={!hidePhaseLabels}
            showWaxingWaning={showWaxingWaning}
            showOrbitLabels={step >= 5}
            caption={beatCaption}
            skyView={view}
            onDayChange={step === 5 ? setDay : undefined}
          />
        )}
        <div
          ref={overlayRef}
          className="pointer-events-none absolute inset-x-2 bottom-2 z-40 flex flex-col gap-1.5 md:inset-x-6 md:bottom-3 md:gap-2"
        >
          <MoonPhasesWizardCard
            step={step}
            beat={beat}
            shaking={shaking}
            compareFound={compareFound}
            compareWrong={compareWrong}
            quizFound={quizFound}
            quizWrong={quizWrong}
            quizId={quizId}
            placedPhases={placedPhases}
            selectedPhase={selectedPhase}
            placeWrong={placeWrong}
            skyView={view}
            onRevealAnswer={() => setAnswerRevealed(true)}
            onPickerMoonSize={setPickerMoonSize}
            onStep={handleStep}
            onPickPhase={
              step === 10 && !quizFound
                ? (id) => {
                    if (id !== quizId) {
                      startShake(() => setQuizWrong(true))
                      return
                    }
                    setQuizWrong(false)
                    setQuizFound(true)
                  }
                : undefined
            }
            onSelectPhase={
              step === 11
                ? (id) => {
                    if (ignoreSelectRef.current) {
                      ignoreSelectRef.current = false
                      return
                    }
                    setSelectedPhase((current) => (current === id ? null : id))
                  }
                : undefined
            }
            onPhasePointerDown={
              step === 11
                ? (id, event: PointerEvent<HTMLButtonElement>) => {
                    if (placedPhases.includes(id)) return
                    dragRef.current = {
                      id,
                      pointerId: event.pointerId,
                      startX: event.clientX,
                      startY: event.clientY,
                      moved: false,
                    }
                    try {
                      event.currentTarget.setPointerCapture(event.pointerId)
                    } catch {
                      // Capture can fail for synthetic or already-released pointers.
                    }
                  }
                : undefined
            }
          />
        </div>
      </div>
      {dragGhost && ghostPhase ? (
        <div
          data-moon-drag-ghost=""
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+12px)]"
          style={{ left: dragGhost.x, top: dragGhost.y }}
        >
          <EarthViewMoons
            sizePx={pickerMoonSize}
            phaseAngleDeg={ghostPhase.angleDeg}
            skyView={view}
            layout="column"
            title={ghostPhase.name}
            markDragDisks
          />
        </div>
      ) : null}
    </div>
  )
}
