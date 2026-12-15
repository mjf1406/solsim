import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { useIsMobile } from "@/hooks/use-mobile"
import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import { EARTH_REFERENCE_TILT_DEG } from "@/lib/solar-system/tilt/focus-sun-beams"
import {
  directSunlightPart,
  type SeasonPartPhase,
  type SeasonSunlightPart,
} from "@/lib/solar-system/tilt/seasons-wizard"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  TILT_YEAR_DAYS,
  collectTiltBodies,
  overrideForSlider,
  parseTiltOverrides,
  resolveTiltBodyId,
  shownTiltDeg,
  sortTiltBodies,
  type TiltOverrides,
} from "@/lib/solar-system/tilt/tilt-model"
import { fetchSolarSystemJson } from "../size/-data"
import { TiltLessonSidebar } from "../tilt/-components/tilt-lesson-sidebar"
import { SeasonsCanvas } from "./-components/seasons-canvas"
import { SeasonsControlsSidebar } from "./-components/seasons-controls-sidebar"
import { SeasonsWizardCard } from "./-components/seasons-wizard-sidebar"
import {
  SunlightAngleVisual,
  SunlightCompare,
} from "./-components/sunlight-angle-visual"
import {
  parseSeasonsRouteSearch,
  seasonsDayFromSearch,
  seasonsModeFromSearch,
  seasonsStepFromSearch,
  serializeSeasonsPageSearch,
  type SeasonsPageMode,
  type SeasonsRouteSearch,
} from "./-url-search"

const EMPTY_OVERRIDES: TiltOverrides = {}
const WIZARD_CARD_INSET_FALLBACK = 220
const LESSON_TILT_MAX = 90

function tiltTenth(degrees: number): number {
  return Math.round(Math.min(LESSON_TILT_MAX, Math.max(0, degrees)) * 10) / 10
}

type PlayMode = "off" | "loop"

export const Route = createFileRoute("/_app/solar-system/seasons/")({
  validateSearch: (search: Record<string, unknown>): SeasonsRouteSearch =>
    parseSeasonsRouteSearch(search),
  loader: async () => {
    const json = await fetchSolarSystemJson()
    return { bodies: collectTiltBodies(json) }
  },
  errorComponent: SeasonsRouteError,
  component: SeasonsPage,
})

function SeasonsRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Seasons</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function SeasonsPage() {
  const { bodies } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { setHideAppSidebars } = useAppHeaderSlots()
  const isMobile = useIsMobile()

  const mode = seasonsModeFromSearch(search)
  const step = seasonsStepFromSearch(search)
  const selectedId = resolveTiltBodyId(
    bodies,
    mode === "wizard" ? undefined : search.body
  )
  const storedOverrides = useMemo(
    () => parseTiltOverrides(search.tilts ?? ""),
    [search.tilts]
  )
  const overrides = mode === "wizard" ? EMPTY_OVERRIDES : storedOverrides
  const sunOrder = useMemo(() => sortTiltBodies(bodies, "sun", {}), [bodies])
  const selected = bodies.find((body) => body.catalogId === selectedId) ?? null

  const [day, setDay] = useState(() => seasonsDayFromSearch(search))
  const [playMode, setPlayMode] = useState<PlayMode>("off")
  const [partPhase, setPartPhase] = useState<SeasonPartPhase>("june")
  const [partWrong, setPartWrong] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [lessonTiltDeg, setLessonTiltDeg] = useState(EARTH_REFERENCE_TILT_DEG)
  /** Steps 1–2: Earth diagram tilt. Starts at 0, then animates to 23.4°. */
  const [introTiltDeg, setIntroTiltDeg] = useState(0)
  const dayRef = useRef(day)
  const remindTimer = useRef(0)
  const shakeGen = useRef(0)
  const introAnimFrame = useRef(0)
  /** Set true only when Next moves from step 1 to step 2. */
  const animateIntroTilt = useRef(false)
  const overlayRef = useRef<HTMLDivElement>(null)
  const [overlayInset, setOverlayInset] = useState(WIZARD_CARD_INSET_FALLBACK)
  dayRef.current = day
  const searchDay = seasonsDayFromSearch(search)
  /** Step 6: left side. Step 7: right side (opposite). Mobile: bottom strip. */
  const showSunlightCompareBeside =
    mode === "wizard" && (step === 6 || step === 7) && !isMobile
  const showSunlightCompareInOverlay =
    mode === "wizard" && (step === 6 || step === 7) && isMobile
  const sunlightCompareSide = step === 7 ? "right" : "left"

  useLayoutEffect(() => {
    setHideAppSidebars(mode === "wizard")
    return () => setHideAppSidebars(false)
  }, [mode, setHideAppSidebars])

  useLayoutEffect(() => {
    if (mode !== "wizard") return
    const el = overlayRef.current
    if (!el) return
    const update = () => {
      const frame = el.parentElement
      const frameH = frame?.getBoundingClientRect().height ?? window.innerHeight
      /** Leave at least half the diagram for Earth on short phones. */
      const cap = Math.floor(frameH * 0.48)
      const measured = Math.ceil(el.getBoundingClientRect().height + 16)
      const next = Math.min(cap, Math.max(WIZARD_CARD_INSET_FALLBACK, measured))
      setOverlayInset((prev) => (prev === next ? prev : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    if (el.parentElement) observer.observe(el.parentElement)
    return () => observer.disconnect()
  }, [mode, step, partPhase, partWrong, showSunlightCompareInOverlay])

  useEffect(() => {
    setDay((current) =>
      Math.round(current) === searchDay ? current : searchDay
    )
  }, [searchDay])

  useEffect(() => {
    if (mode !== "wizard") return
    window.clearTimeout(remindTimer.current)
    shakeGen.current += 1
    if (step === 3 || step === 6 || step === 7 || step === 8) {
      setPlayMode("off")
      setDay(JUNE_SOLSTICE_DAY)
      setPartPhase("june")
      setPartWrong(false)
      setShaking(false)
    }
    if (step === 8) {
      setLessonTiltDeg(EARTH_REFERENCE_TILT_DEG)
    }
  }, [mode, step])

  useEffect(() => {
    if (mode !== "wizard") return
    window.cancelAnimationFrame(introAnimFrame.current)
    if (step === 1) {
      setIntroTiltDeg(0)
      return
    }
    if (step !== 2) {
      setIntroTiltDeg(EARTH_REFERENCE_TILT_DEG)
      return
    }
    if (!animateIntroTilt.current) {
      setIntroTiltDeg(EARTH_REFERENCE_TILT_DEG)
      return
    }
    animateIntroTilt.current = false
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntroTiltDeg(EARTH_REFERENCE_TILT_DEG)
      return
    }
    setIntroTiltDeg(0)
    const start = performance.now()
    const durationMs = 2500
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      setIntroTiltDeg(t * EARTH_REFERENCE_TILT_DEG)
      if (t < 1) {
        introAnimFrame.current = window.requestAnimationFrame(tick)
        return
      }
      setIntroTiltDeg(EARTH_REFERENCE_TILT_DEG)
    }
    introAnimFrame.current = window.requestAnimationFrame(tick)
  }, [mode, step])

  useEffect(() => {
    return () => {
      window.clearTimeout(remindTimer.current)
      window.cancelAnimationFrame(introAnimFrame.current)
    }
  }, [])

  const publish = (next: {
    day?: number
    selectedBodyId?: string | null
    overrides?: TiltOverrides
    mode?: SeasonsPageMode
    step?: number
  }) => {
    const modeNext = next.mode ?? mode
    const searchNext = serializeSeasonsPageSearch({
      day: next.day ?? dayRef.current,
      selectedBodyId:
        modeNext === "wizard"
          ? EARTH_CATALOG_ID
          : next.selectedBodyId === undefined
            ? selectedId
            : next.selectedBodyId,
      overrides: modeNext === "wizard" ? {} : (next.overrides ?? overrides),
      mode: modeNext,
      step: modeNext === "wizard" ? (next.step ?? step) : undefined,
    })
    if (deepEqual(searchNext, search)) return
    void navigate({ replace: true, search: searchNext })
  }

  useEffect(() => {
    const rounded = Math.round(day)
    if (rounded === searchDay) return
    const timer = window.setTimeout(() => {
      const next = serializeSeasonsPageSearch({
        day: rounded,
        selectedBodyId: mode === "wizard" ? EARTH_CATALOG_ID : selectedId,
        overrides: mode === "wizard" ? {} : overrides,
        mode,
        step,
      })
      if (!deepEqual(next, search)) {
        void navigate({ replace: true, search: next })
      }
    }, 200)
    return () => window.clearTimeout(timer)
  }, [day, searchDay, selectedId, overrides, search, navigate, mode, step])

  useEffect(() => {
    if (playMode === "off") return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const delta = dt * 40
      setDay((current) => {
        let next = current + delta
        if (next > TILT_YEAR_DAYS) next -= TILT_YEAR_DAYS
        if (next < 1) next += TILT_YEAR_DAYS
        return next
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playMode])

  const stopAndPublishDay = () => {
    setPlayMode("off")
    const rounded = Math.round(dayRef.current)
    if (rounded === searchDay) return
    publish({ day: rounded })
  }

  const setTilt = (sliderDeg: number) => {
    if (!selected || mode === "wizard") return
    const override = overrideForSlider(selected.obliquityDeg, sliderDeg)
    const nextOverrides = { ...overrides }
    if (override == null) delete nextOverrides[selected.catalogId]
    else nextOverrides[selected.catalogId] = override
    publish({ overrides: nextOverrides })
  }

  const startShake = () => {
    window.clearTimeout(remindTimer.current)
    const gen = shakeGen.current + 1
    shakeGen.current = gen
    setPartWrong(false)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShaking(false)
      setPartWrong(true)
      return
    }
    setShaking(false)
    window.requestAnimationFrame(() => {
      if (shakeGen.current !== gen) return
      setShaking(true)
      remindTimer.current = window.setTimeout(() => {
        if (shakeGen.current !== gen) return
        setShaking(false)
        setPartWrong(true)
      }, 520)
    })
  }

  const handlePickPart = (part: SeasonSunlightPart) => {
    if (!selected || partPhase === "done") return
    const correct = directSunlightPart(
      dayRef.current,
      shownTiltDeg(selected.obliquityDeg, overrides[selected.catalogId])
    )
    if (part !== correct) {
      startShake()
      return
    }
    window.clearTimeout(remindTimer.current)
    shakeGen.current += 1
    setShaking(false)
    setPartWrong(false)
    if (partPhase === "june") {
      setPartPhase("december")
      setDay(DECEMBER_SOLSTICE_DAY)
      return
    }
    setPartPhase("done")
    setPlayMode("off")
    setLessonTiltDeg(EARTH_REFERENCE_TILT_DEG)
    setDay(JUNE_SOLSTICE_DAY)
    publish({ mode: "wizard", step: 8, day: JUNE_SOLSTICE_DAY })
  }

  const openSandbox = () => {
    setPlayMode("off")
    publish({
      mode: "sandbox",
      selectedBodyId: EARTH_CATALOG_ID,
      overrides: {},
    })
  }

  const canvasTiltDeg =
    mode === "wizard" && (step === 1 || step === 2)
      ? introTiltDeg
      : mode === "wizard" && step === 8
        ? lessonTiltDeg
        : selected
          ? shownTiltDeg(selected.obliquityDeg, overrides[selected.catalogId])
          : EARTH_REFERENCE_TILT_DEG

  const wizardCard = (
    <SeasonsWizardCard
      step={step}
      partPhase={partPhase}
      partWrong={partWrong}
      shaking={shaking}
      onStep={(next) => {
        setPlayMode("off")
        setPartPhase("june")
        setPartWrong(false)
        setShaking(false)
        if (step === 1 && next === 2) animateIntroTilt.current = true
        const snapped =
          next === 3 || next === 6 || next === 7 || next === 8
            ? JUNE_SOLSTICE_DAY
            : undefined
        if (snapped != null) setDay(snapped)
        if (next === 8) setLessonTiltDeg(EARTH_REFERENCE_TILT_DEG)
        publish({ mode: "wizard", step: next, day: snapped })
      }}
      onOpenSandbox={openSandbox}
      extra={
        step === 8 ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-sm text-white/85">
              <span>Axial tilt</span>
              <span className="tabular-nums">{lessonTiltDeg.toFixed(1)}°</span>
            </div>
            <div className="flex items-center gap-2">
              <Slider
                aria-label="Earth axial tilt in degrees"
                className="min-w-0 flex-1"
                min={0}
                max={LESSON_TILT_MAX}
                step={0.1}
                value={[lessonTiltDeg]}
                onValueChange={(value) => {
                  const next = value[0]
                  if (next == null) return
                  setLessonTiltDeg(tiltTenth(next))
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="shrink-0 border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
                disabled={
                  Math.abs(lessonTiltDeg - EARTH_REFERENCE_TILT_DEG) < 0.05
                }
                onClick={() => setLessonTiltDeg(EARTH_REFERENCE_TILT_DEG)}
              >
                Reset to reality
              </Button>
            </div>
          </div>
        ) : undefined
      }
    />
  )

  return (
    <div
      className={`min-h-[calc(100svh-var(--app-header-h))] w-full px-4 pt-4 pb-8${shaking ? " seasons-page-shake" : ""}`}
    >
      <h1 className="sr-only">Seasons</h1>
      {mode === "sandbox" ? (
        <>
          <TiltLessonSidebar
            body={selected}
            overrides={overrides}
            view="seasons"
          />
          <SeasonsControlsSidebar
            bodies={sunOrder}
            selected={selected}
            overrides={overrides}
            mode={mode}
            onSelect={(catalogId) => publish({ selectedBodyId: catalogId })}
            onTilt={setTilt}
            onReset={() => {
              if (!selected) return
              const nextOverrides = { ...overrides }
              delete nextOverrides[selected.catalogId]
              publish({ overrides: nextOverrides })
            }}
            onBackToLesson={() => {
              setPlayMode("off")
              setDay(JUNE_SOLSTICE_DAY)
              publish({
                mode: "wizard",
                step: 1,
                day: JUNE_SOLSTICE_DAY,
                selectedBodyId: EARTH_CATALOG_ID,
                overrides: {},
              })
            }}
          />
        </>
      ) : null}
      {mode === "wizard" ? (
        <div className="relative">
          {step === 4 ? (
            <div className="pb-[min(42vh,22rem)]">
              <SunlightCompare />
            </div>
          ) : step === 5 ? (
            <div className="pb-[min(42vh,22rem)]">
              <SunlightAngleVisual />
            </div>
          ) : selected ? (
            <SeasonsCanvas
              body={selected}
              shownTiltDeg={canvasTiltDeg}
              day={day}
              playing={false}
              showToolbar={false}
              allowSeek={false}
              spreadRays
              omitSun={step === 1 || step === 2}
              showTiltLabels={
                step === 1 || step === 2 || step === 3 || step === 8
              }
              hideNight={step === 1 || step === 2}
              colorizeFocusBeams={step === 3 || step === 8}
              omitBeamLegend={step === 3}
              bottomInset={overlayInset}
              fillFrame
              floating={
                showSunlightCompareBeside ? (
                  <SunlightCompare floating />
                ) : undefined
              }
              floatingSide={sunlightCompareSide}
              onAxisTilt={
                step === 8
                  ? (degrees) => setLessonTiltDeg(tiltTenth(degrees))
                  : undefined
              }
              axisTiltMax={step === 8 ? LESSON_TILT_MAX : undefined}
              onPickPart={
                step === 7 && partPhase !== "done" ? handlePickPart : undefined
              }
              onDayChange={setDay}
              onPlayingChange={() => setPlayMode("off")}
            />
          ) : null}
          <div
            ref={overlayRef}
            className="pointer-events-none absolute inset-x-2 bottom-2 z-40 flex max-h-[min(48svh,22rem)] flex-col gap-1.5 overflow-y-auto md:inset-x-6 md:bottom-3 md:max-h-[min(42vh,24rem)] md:gap-2"
          >
            {showSunlightCompareInOverlay ? (
              <div
                data-layout="bottom"
                className="pointer-events-auto shrink-0"
              >
                <SunlightCompare floating />
              </div>
            ) : null}
            {wizardCard}
          </div>
        </div>
      ) : selected ? (
        <SeasonsCanvas
          body={selected}
          shownTiltDeg={shownTiltDeg(
            selected.obliquityDeg,
            overrides[selected.catalogId]
          )}
          day={day}
          playing={playMode !== "off"}
          colorizeRays
          onDayChange={setDay}
          onPlayingChange={(next) => {
            if (next) {
              setPlayMode("loop")
              return
            }
            stopAndPublishDay()
          }}
        />
      ) : null}
    </div>
  )
}
