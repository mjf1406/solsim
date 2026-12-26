import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  createFileRoute,
  deepEqual,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { useIsMobile } from "@/hooks/use-mobile"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import {
  EARTH_REFERENCE_TILT_DEG,
  wideRayOffsetIsDirect,
  type FocusBeamId,
} from "@/lib/solar-system/tilt/focus-sun-beams"
import {
  directSunlightPart,
  JUNE_INDIRECT_RAY_ID,
  type SeasonPartPhase,
  type SeasonSunlightPart,
} from "@/lib/solar-system/tilt/seasons-wizard"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  PERIHELION_DAY,
  collectTiltBodies,
  resolveTiltBodyId,
  shownTiltDeg,
} from "@/lib/solar-system/tilt/tilt-model"
import { fetchSolarSystemJson } from "../../solar-system/size/-data"
import { SeasonsCanvas } from "../../solar-system/seasons/-components/seasons-canvas"
import { SeasonsWizardCard } from "../../solar-system/seasons/-components/seasons-wizard-sidebar"
import {
  SunlightAngleVisual,
  SunlightCompare,
} from "../../solar-system/seasons/-components/sunlight-angle-visual"
import { SeasonsEquinoxGlobe } from "./-components/seasons-equinox-globe"
import {
  parseSeasonsLessonRouteSearch,
  seasonsLessonStepFromSearch,
  type SeasonsLessonRouteSearch,
} from "./-url-search"

const WIZARD_CARD_INSET_FALLBACK = 220

export const Route = createFileRoute("/_app/lessons/seasons/")({
  validateSearch: (search: Record<string, unknown>): SeasonsLessonRouteSearch =>
    parseSeasonsLessonRouteSearch(search),
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr)
    if (!params.has("step")) return
    const parsed = parseSeasonsLessonRouteSearch({ step: params.get("step") })
    if (parsed.step != null) return
    throw redirect({ to: "/lessons/seasons", search: {} })
  },
  loader: async () => {
    const json = await fetchSolarSystemJson()
    return { bodies: collectTiltBodies(json) }
  },
  errorComponent: SeasonsLessonRouteError,
  component: SeasonsLessonPage,
})

function SeasonsLessonRouteError({ error }: ErrorComponentProps) {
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

function SeasonsLessonPage() {
  const { bodies } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { setHideAppSidebars } = useAppHeaderSlots()
  const isMobile = useIsMobile()

  const step = seasonsLessonStepFromSearch(search)
  const selectedId = resolveTiltBodyId(bodies, undefined)
  const selected = useMemo(
    () => bodies.find((body) => body.catalogId === selectedId) ?? null,
    [bodies, selectedId]
  )

  const [day, setDay] = useState(JUNE_SOLSTICE_DAY)
  const [partPhase, setPartPhase] = useState<SeasonPartPhase>("june")
  const [partWrong, setPartWrong] = useState(false)
  const [shaking, setShaking] = useState(false)
  /** Step 4. True after Show answer, so 100 and 174 pulse. */
  const [pulseLitGround, setPulseLitGround] = useState(false)
  /** Step 6. True after the indirect ray is clicked. */
  const [rayFound, setRayFound] = useState(false)
  /** Step 8. True after the direct color is clicked. */
  const [colorFound, setColorFound] = useState(false)
  /** Steps 1–2: Earth diagram tilt. Starts at 0, then animates to 23.4°. */
  const [introTiltDeg, setIntroTiltDeg] = useState(0)
  /** Step 10: shared June and January tilt. Animates 0 → 23.4. */
  const [compareTiltDeg, setCompareTiltDeg] = useState(0)
  /** Bump to play the step 10 tilt animation again. */
  const [compareReplay, setCompareReplay] = useState(0)
  const dayRef = useRef(day)
  const remindTimer = useRef(0)
  const shakeGen = useRef(0)
  const introAnimFrame = useRef(0)
  /** Set true only when Next moves from step 1 to step 2. */
  const animateIntroTilt = useRef(false)
  const compareAnimFrame = useRef(0)
  const overlayRef = useRef<HTMLDivElement>(null)
  const [overlayInset, setOverlayInset] = useState(WIZARD_CARD_INSET_FALLBACK)
  dayRef.current = day
  /** Step 6: left side. Step 7: right side (opposite). Mobile: bottom strip. */
  const showSunlightCompareBeside = (step === 6 || step === 7) && !isMobile
  const showSunlightCompareInOverlay = (step === 6 || step === 7) && isMobile
  const sunlightCompareSide = step === 7 ? "right" : "left"

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

  useLayoutEffect(() => {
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
  }, [step, partPhase, partWrong, showSunlightCompareInOverlay])

  useEffect(() => {
    setPulseLitGround(false)
    setRayFound(false)
    setColorFound(false)
    window.clearTimeout(remindTimer.current)
    shakeGen.current += 1
    if (step === 3 || step === 6 || step === 7 || step === 8) {
      setDay(JUNE_SOLSTICE_DAY)
      setPartPhase("june")
      setPartWrong(false)
      setShaking(false)
    }
  }, [step])

  useEffect(() => {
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
  }, [step])

  useEffect(() => {
    window.cancelAnimationFrame(compareAnimFrame.current)
    if (step !== 10) {
      setCompareTiltDeg(0)
      return
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCompareTiltDeg(EARTH_REFERENCE_TILT_DEG)
      return
    }
    setCompareTiltDeg(0)
    const start = performance.now()
    const durationMs = 2500
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / durationMs))
      setCompareTiltDeg(t * EARTH_REFERENCE_TILT_DEG)
      if (t < 1) {
        compareAnimFrame.current = window.requestAnimationFrame(tick)
        return
      }
      setCompareTiltDeg(EARTH_REFERENCE_TILT_DEG)
    }
    compareAnimFrame.current = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(compareAnimFrame.current)
  }, [step, compareReplay])

  useEffect(() => {
    return () => {
      window.clearTimeout(remindTimer.current)
      window.cancelAnimationFrame(introAnimFrame.current)
      window.cancelAnimationFrame(compareAnimFrame.current)
    }
  }, [])

  const publishStep = (next: number) => {
    const searchNext: SeasonsLessonRouteSearch = next >= 2 ? { step: next } : {}
    if (deepEqual(searchNext, search)) return
    void navigate({ replace: true, search: searchNext })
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

  const handlePickWideRay = (offset: number) => {
    if (colorFound) return
    if (!wideRayOffsetIsDirect(offset)) {
      startShake()
      return
    }
    window.clearTimeout(remindTimer.current)
    shakeGen.current += 1
    setShaking(false)
    setPartWrong(false)
    setColorFound(true)
  }

  const handlePickRay = (id: FocusBeamId) => {
    if (rayFound) return
    if (id !== JUNE_INDIRECT_RAY_ID) {
      startShake()
      return
    }
    window.clearTimeout(remindTimer.current)
    shakeGen.current += 1
    setShaking(false)
    setPartWrong(false)
    setRayFound(true)
  }

  const handlePickPart = (part: SeasonSunlightPart) => {
    if (!selected || partPhase === "done") return
    const correct = directSunlightPart(dayRef.current, EARTH_REFERENCE_TILT_DEG)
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
    setDay(JUNE_SOLSTICE_DAY)
    publishStep(8)
  }

  const canvasTiltDeg =
    step === 1 || step === 2
      ? introTiltDeg
      : selected
        ? shownTiltDeg(selected.obliquityDeg, undefined)
        : EARTH_REFERENCE_TILT_DEG

  const wizardCard = (
    <SeasonsWizardCard
      step={step}
      partPhase={partPhase}
      partWrong={partWrong}
      shaking={shaking}
      onStep={(next) => {
        setPartPhase("june")
        setPartWrong(false)
        setShaking(false)
        if (step === 1 && next === 2) animateIntroTilt.current = true
        if (next === 3 || next === 6 || next === 7 || next === 8) {
          setDay(JUNE_SOLSTICE_DAY)
        }
        publishStep(next)
      }}
      onWatchAgain={
        step === 10
          ? () => {
              setCompareTiltDeg(0)
              setCompareReplay((n) => n + 1)
            }
          : undefined
      }
      rayFound={rayFound}
      colorFound={colorFound}
      onRevealAnswer={step === 4 ? () => setPulseLitGround(true) : undefined}
    />
  )

  return (
    <div
      className={`min-h-[calc(100svh-var(--app-header-h))] w-full px-4 pt-4 pb-8${shaking ? " seasons-page-shake" : ""}`}
    >
      <h1 className="sr-only">Seasons lesson</h1>
      <div className="relative">
        {(step === 9 || step === 10 || step === 11) && selected ? (
          <div
            className="grid h-[calc(100svh-var(--app-header-h)-2rem)] min-h-0 grid-rows-2 gap-3 md:grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)] md:grid-rows-1 md:gap-0"
            style={{ paddingBottom: overlayInset + 28 }}
          >
            {(step === 11
              ? ([
                  {
                    month: "March",
                    tip: "toward" as const,
                    sunOnRight: true,
                  },
                  {
                    month: "September",
                    tip: "away" as const,
                    sunOnRight: false,
                  },
                ] as const)
              : ([
                  {
                    month: "June",
                    dayOfYear: JUNE_SOLSTICE_DAY,
                    sunOnRight: true,
                  },
                  {
                    month: "January",
                    dayOfYear: PERIHELION_DAY,
                    sunOnRight: false,
                  },
                ] as const)
            ).flatMap((panel, index) => {
              const card = (
                <div
                  key={panel.month}
                  className="relative z-0 flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-white/15"
                >
                  <p className="shrink-0 bg-[#0f172a] px-3 py-3 text-center text-2xl font-semibold text-white md:text-3xl">
                    {panel.month}
                  </p>
                  {index === 0 ? (
                    <>
                      <div className="pointer-events-none absolute top-[4.25rem] left-3 z-30 flex items-center gap-2 rounded-full border border-white/15 bg-[#0f172a]/85 px-3 py-1 text-sm text-white/90 backdrop-blur-sm md:top-[4.75rem] md:gap-3 md:px-4 md:py-1.5 md:text-base">
                        <span className="font-medium text-orange-400">
                          Direct
                        </span>
                        <span
                          aria-hidden
                          className="h-2.5 w-16 shrink-0 rounded-full md:h-3 md:w-24"
                          style={{
                            background:
                              "linear-gradient(90deg, #f97316 0%, #fbbf24 45%, #38bdf8 100%)",
                          }}
                        />
                        <span className="font-medium text-sky-400">
                          Indirect
                        </span>
                      </div>
                      <p className="pointer-events-none absolute bottom-3 left-3 z-30 text-xs text-white/70">
                        Sizes are not to scale.
                      </p>
                    </>
                  ) : null}
                  <div className="min-h-0 flex-1">
                    {"tip" in panel ? (
                      <SeasonsEquinoxGlobe
                        tip={panel.tip}
                        sunOnRight={panel.sunOnRight}
                        hideSunDisk={!isMobile}
                        showLabels={!isMobile}
                      />
                    ) : (
                      <SeasonsCanvas
                        body={selected}
                        shownTiltDeg={step === 10 ? compareTiltDeg : 0}
                        day={panel.dayOfYear}
                        playing={false}
                        showToolbar={false}
                        allowSeek={false}
                        spreadRays
                        showTiltLabels={!isMobile}
                        colorizeFocusBeams
                        omitBeamLegend
                        pair
                        axisDragName={panel.month}
                        pinSunOnRight={panel.sunOnRight}
                        hideSunDisk={!isMobile}
                        onDayChange={() => undefined}
                        onPlayingChange={() => undefined}
                      />
                    )}
                  </div>
                </div>
              )
              if (index !== 0 || isMobile) return [card]
              return [
                card,
                <div
                  key="shared-sun"
                  className="relative z-20 flex h-full min-h-0 flex-col"
                >
                  <p
                    className="invisible shrink-0 px-3 py-3 text-center text-2xl font-semibold md:text-3xl"
                    aria-hidden
                  >
                    Sun
                  </p>
                  <div className="flex min-h-0 flex-1 items-center justify-center">
                    <img
                      src={bodyDiskSrc("Sun", "star")}
                      alt=""
                      className="size-28 max-w-none"
                    />
                  </div>
                </div>,
              ]
            })}
          </div>
        ) : step === 4 ? (
          <div className="pb-[min(42vh,22rem)]">
            <SunlightCompare pulseSizes={pulseLitGround} />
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
            omitBeamLegend={step === 3 || (step === 8 && !colorFound)}
            bottomInset={overlayInset}
            fillFrame
            floating={
              showSunlightCompareBeside ? (
                <SunlightCompare floating />
              ) : undefined
            }
            floatingSide={sunlightCompareSide}
            onPickPart={
              step === 7 && partPhase !== "done" ? handlePickPart : undefined
            }
            labelRays={step === 6}
            onPickRay={step === 6 && !rayFound ? handlePickRay : undefined}
            onPickWideRay={
              step === 8 && !colorFound ? handlePickWideRay : undefined
            }
            onDayChange={setDay}
            onPlayingChange={() => undefined}
          />
        ) : null}
        <div
          ref={overlayRef}
          className="pointer-events-none absolute inset-x-2 bottom-2 z-40 flex max-h-[min(48svh,22rem)] flex-col gap-1.5 overflow-y-auto md:inset-x-6 md:bottom-3 md:max-h-[min(42vh,24rem)] md:gap-2"
        >
          {showSunlightCompareInOverlay ? (
            <div data-layout="bottom" className="pointer-events-auto shrink-0">
              <SunlightCompare floating />
            </div>
          ) : null}
          {wizardCard}
        </div>
      </div>
    </div>
  )
}
