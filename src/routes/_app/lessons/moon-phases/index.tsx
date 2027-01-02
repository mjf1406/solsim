import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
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
import { LessonPage } from "@/components/lesson/lesson-page"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { moonLessonExportTarget } from "@/lib/export/page-export-target"
import { useMoonSkyView } from "@/hooks/use-moon-sky-view"
import {
  moonPhaseDayForScreen,
  moonPhasesLessonSteps,
  withMoonSuccess,
} from "@/lib/lessons/moon-phases-lesson"
import { lessonFinishLinks } from "@/lib/lessons/sequence"
import {
  moonPhaseById,
  wrapMoonDay,
  type MoonPhaseId,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"
import { moonPhasesPickerMoonSize } from "@/lib/solar-system/moon/moon-phases-layout"
import {
  MOON_PHASE_PLACE_CHOICES,
  moonPhaseDropSlot,
  moonPhasePlaceMatches,
  moonPhasePlacementDone,
} from "@/lib/solar-system/moon/moon-phases-placement"
import {
  MoonPhasesCanvas,
  moonPhaseSlotsFromDrag,
} from "../../concepts/moon-phases/-components/moon-phases-canvas"
import { EarthViewMoons } from "../../concepts/moon-phases/-components/earth-view-moons"
import { MoonSkyViewToggle } from "../../concepts/moon-phases/-components/moon-sky-view-toggle"
import {
  moonPhasesLessonStepFromSearch,
  moonPhasesLessonViewFromSearch,
  parseMoonPhasesLessonRouteSearch,
  serializeMoonPhasesLessonSearch,
  type MoonPhasesLessonRouteSearch,
} from "./-url-search"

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
  const [placedPhases, setPlacedPhases] = useState<MoonPhaseId[]>([])
  const [selectedPhase, setSelectedPhase] = useState<MoonPhaseId | null>(null)
  const [dragGhost, setDragGhost] = useState<{
    id: MoonPhaseId
    x: number
    y: number
  } | null>(null)
  const [hoveredSlots, setHoveredSlots] = useState<MoonPhaseId[]>([])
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
  const [pickerMoonSize, setPickerMoonSize] = useState(36)
  const pickerMoonSizeRef = useRef(pickerMoonSize)
  pickerMoonSizeRef.current = pickerMoonSize
  const ghostPointerRef = useRef<{ x: number; y: number } | null>(null)
  const viewRef = useRef<MoonSkyView>("both")
  const stepRef = useRef(step)
  stepRef.current = step
  const markPlacedRef = useRef<(() => void) | null>(null)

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
  const steps = useMemo(
    () => withMoonSuccess(moonPhasesLessonSteps(view)),
    [view]
  )
  const current = steps.find((item) => item.id === step)

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

  useLayoutEffect(() => {
    const update = () => {
      const cardWidth = Math.min(window.innerWidth - 24, 768)
      const nextSize =
        window.innerWidth < 430 ? 28 : moonPhasesPickerMoonSize(cardWidth, view)
      setPickerMoonSize(nextSize)
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [view])

  useEffect(() => {
    setSelectedPhase(null)
    setDragGhost(null)
    setHoveredSlots([])
    dragRef.current = null
    if (step === 1) setDay(11.25)
    if (step === 8) setDay(0)
    if (step === 20) {
      setPlacedPhases([])
      setDay(moonPhaseById("new").day)
    }
    const phaseDay = current ? moonPhaseDayForScreen(current.screen) : null
    if (phaseDay != null) setDay(phaseDay)
  }, [step, current])

  useEffect(() => {
    if (step !== 8) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setDay((currentDay) =>
        wrapMoonDay(currentDay + dt * MONTH_PLAY_DAYS_PER_SECOND)
      )
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [step])

  const tryPlace = (phaseId: MoonPhaseId, slotId: MoonPhaseId) => {
    const placed = placedPhasesRef.current
    if (placed.includes(phaseId) || placed.includes(slotId)) return
    if (!moonPhasePlaceMatches(phaseId, slotId)) {
      return
    }
    setSelectedPhase(null)
    setPlacedPhases((currentPlaced) => {
      const next = currentPlaced.includes(phaseId)
        ? currentPlaced
        : [...currentPlaced, phaseId]
      if (moonPhasePlacementDone(next)) markPlacedRef.current?.()
      return next
    })
  }

  useEffect(() => {
    if (step !== 20) return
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
      setHoveredSlots((currentSlots) =>
        currentSlots.length === overlapped.length &&
        currentSlots.every((id, index) => id === overlapped[index])
          ? currentSlots
          : overlapped
      )
    }
    const clearDrag = () => {
      dragRef.current = null
      ghostPointerRef.current = null
      setDragGhost(null)
      setHoveredSlots([])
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
      clearDrag()
      if (!drag.moved) return
      ignoreSelectRef.current = true
      if (!slotId) return
      tryPlace(drag.id, slotId)
    }
    const onCancel = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current
      if (!drag || event.pointerId !== drag.pointerId) return
      clearDrag()
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onCancel)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onCancel)
    }
  }, [step])

  const ghostPhase = dragGhost ? moonPhaseById(dragGhost.id) : null
  const quiz = current?.screen.startsWith("quiz:") ?? false

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col">
      <PageExportHeaderButton
        target={moonLessonExportTarget(
          current?.screen ?? "shape-teach",
          view === "both" ? undefined : view
        )}
      />
      <LessonPage
        title="Moon phases lesson"
        steps={steps}
        search={{ step: search.step }}
        navigateSearch={(next) => {
          void navigate({
            replace: true,
            search: serializeMoonPhasesLessonSearch({
              step: next.step ?? 1,
              view: viewRef.current,
            }),
          })
        }}
        finish={{
          ...lessonFinishLinks("/lessons/moon-phases"),
          sandboxSearch:
            view === "north" || view === "south" ? { view } : undefined,
        }}
        header={<MoonSkyViewToggle view={view} onViewChange={setView} />}
        visual={({ step: lessonStep, progress }) => {
          markPlacedRef.current = () => progress.markDone()
          const screen = lessonStep.screen
          if (screen === "shape-teach") {
            return (
              <MoonPhasesCanvas
                view="shape-teach"
                day={day}
                fillParent
                skyView={view}
              />
            )
          }
          if (screen === "compare-shadow") {
            return (
              <MoonPhasesCanvas
                view="compare-shadow"
                day={day}
                fillParent
                compareLocked={progress.taskDone}
                skyView={view}
                onPickCompare={(choice) => {
                  if (progress.taskDone) return
                  if (choice !== "phase") {
                    progress.markWrong()
                    return
                  }
                  progress.markFound("phase")
                }}
              />
            )
          }
          if (screen === "space") {
            return (
              <MoonPhasesCanvas
                view="space"
                day={day}
                fillParent
                showEarthView={false}
                showWaxingWaning={false}
                showOrbitLabels={false}
                skyView={view}
                caption={
                  lessonStep.task.type !== "none" && !progress.taskDone
                    ? ""
                    : "The Sun always lights half of the Moon."
                }
              />
            )
          }
          if (screen === "direction-teach") {
            return (
              <MoonPhasesCanvas
                view="direction-teach"
                day={day}
                fillParent
                answerRevealed
                skyView={view}
              />
            )
          }
          if (screen === "place") {
            return (
              <MoonPhasesCanvas
                view="place"
                day={day}
                fillParent
                showEarthView={false}
                placedPhases={placedPhases}
                hoveredSlots={hoveredSlots}
                skyView={view}
                onPickSlot={(slotId) => {
                  if (!selectedPhase) return
                  if (!moonPhasePlaceMatches(selectedPhase, slotId)) {
                    progress.markWrong()
                    setSelectedPhase(null)
                    return
                  }
                  tryPlace(selectedPhase, slotId)
                }}
              />
            )
          }
          const hideLabels = quiz && !progress.taskDone
          return (
            <MoonPhasesCanvas
              view="orbit"
              day={day}
              fillParent
              allowSeek={screen === "orbit-move"}
              showEarthView
              earthViewLarge
              showPhaseName={!hideLabels}
              showLitPercent={!hideLabels}
              showWaxingWaning={!hideLabels}
              showOrbitLabels
              skyView={view}
              onDayChange={screen === "orbit-move" ? setDay : undefined}
            />
          )
        }}
        cardExtra={({ step: lessonStep, progress }) => {
          if (lessonStep.screen !== "place" || progress.taskDone) return null
          return (
            <div className="flex flex-nowrap justify-start gap-1 overflow-x-auto pb-1 md:flex-wrap md:justify-center md:gap-2 md:overflow-visible">
              {MOON_PHASE_PLACE_CHOICES.map((id) => {
                if (placedPhases.includes(id)) return null
                const phase = moonPhaseById(id)
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={phase.name}
                    className={`shrink-0 touch-none rounded-lg p-0.5 select-none [-webkit-touch-callout:none] md:p-1 ${
                      selectedPhase === id ? "ring-2 ring-amber-300" : ""
                    }`}
                    onClick={() => {
                      if (ignoreSelectRef.current) {
                        ignoreSelectRef.current = false
                        return
                      }
                      setSelectedPhase((currentId) =>
                        currentId === id ? null : id
                      )
                    }}
                    onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
                      ignoreSelectRef.current = false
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
                    }}
                  >
                    <EarthViewMoons
                      sizePx={pickerMoonSize}
                      phaseAngleDeg={phase.angleDeg}
                      skyView={view}
                      layout="column"
                      title={phase.name}
                      shortLabels
                    />
                  </button>
                )
              })}
            </div>
          )
        }}
      />
      {dragGhost && ghostPhase ? (
        <div
          data-moon-drag-ghost=""
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+12px)]"
          style={{ left: dragGhost.x, top: dragGhost.y }}
        >
          <EarthViewMoons
            sizePx={pickerMoonSizeRef.current}
            phaseAngleDeg={ghostPhase.angleDeg}
            skyView={view}
            layout="column"
            title={ghostPhase.name}
            shortLabels
            markDragDisks
          />
        </div>
      ) : null}
    </div>
  )
}
