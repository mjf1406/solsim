import { useEffect, useMemo, useRef, useState } from "react"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import {
  SEASON_AXIS_ORBITS_BEFORE_ANSWER,
  directSunlightPart,
  type SeasonPartPhase,
  type SeasonSunlightPart,
} from "@/lib/solar-system/tilt/seasons-wizard"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  PERIHELION_DAY,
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
import { DayLengthVisual } from "./-components/day-length-visual"
import { SeasonsCanvas } from "./-components/seasons-canvas"
import { SeasonsControlsSidebar } from "./-components/seasons-controls-sidebar"
import { SeasonsWizardSidebar } from "./-components/seasons-wizard-sidebar"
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

type PlayMode = "off" | "loop" | "once"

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
  const [orbitsFinished, setOrbitsFinished] = useState(0)
  const [partPhase, setPartPhase] = useState<SeasonPartPhase>("june")
  const [partWrong, setPartWrong] = useState(false)
  const [shaking, setShaking] = useState(false)
  const dayRef = useRef(day)
  const remindTimer = useRef(0)
  const shakeGen = useRef(0)
  dayRef.current = day
  const orbitProgressRef = useRef(0)
  const orbitStartRef = useRef(day)
  const searchDay = seasonsDayFromSearch(search)
  const lessonOrbit = mode === "wizard" && step === 1

  useEffect(() => {
    setDay((current) =>
      Math.round(current) === searchDay ? current : searchDay
    )
  }, [searchDay])

  useEffect(() => {
    if (mode !== "wizard") return
    window.clearTimeout(remindTimer.current)
    shakeGen.current += 1
    if (step === 4 || step === 5) {
      setPlayMode("off")
      setDay(JUNE_SOLSTICE_DAY)
      setPartPhase("june")
      setPartWrong(false)
      setShaking(false)
      return
    }
    if (step === 7) {
      setPlayMode("off")
      setDay(PERIHELION_DAY)
    }
  }, [mode, step])

  useEffect(() => {
    return () => window.clearTimeout(remindTimer.current)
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
    if (playMode === "once") return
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
  }, [
    day,
    searchDay,
    selectedId,
    overrides,
    search,
    navigate,
    mode,
    step,
    playMode,
  ])

  useEffect(() => {
    if (playMode === "off") return
    let frame = 0
    let last = performance.now()
    const once = playMode === "once"
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const delta = dt * 40
      if (once) {
        const progress = orbitProgressRef.current + delta
        if (progress >= TILT_YEAR_DAYS) {
          orbitProgressRef.current = TILT_YEAR_DAYS
          setDay(orbitStartRef.current)
          setOrbitsFinished((count) => count + 1)
          setPlayMode("off")
          return
        }
        orbitProgressRef.current = progress
      }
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
  }

  const openSandbox = () => {
    setPlayMode("off")
    publish({
      mode: "sandbox",
      selectedBodyId: EARTH_CATALOG_ID,
      overrides: {},
    })
  }

  const tryFlatTilt = () => {
    setPlayMode("off")
    const earth = bodies.find((body) => body.catalogId === EARTH_CATALOG_ID)
    const flat = earth ? overrideForSlider(earth.obliquityDeg, 0) : 0
    publish({
      mode: "sandbox",
      selectedBodyId: EARTH_CATALOG_ID,
      overrides: flat == null ? {} : { [EARTH_CATALOG_ID]: flat },
    })
  }

  return (
    <div
      className={`min-h-[calc(100svh-var(--app-header-h))] w-full px-4 pt-4 pb-8${shaking ? " seasons-page-shake" : ""}`}
    >
      <h1 className="sr-only">Seasons</h1>
      {mode === "wizard" ? (
        <SeasonsWizardSidebar
          step={step}
          orbitPlaying={playMode === "once"}
          orbitAnswerVisible={
            orbitsFinished >= SEASON_AXIS_ORBITS_BEFORE_ANSWER
          }
          orbitsFinished={orbitsFinished}
          partPhase={partPhase}
          partWrong={partWrong}
          shaking={shaking}
          onStep={(next) => {
            setPlayMode("off")
            setPartPhase("june")
            setPartWrong(false)
            setShaking(false)
            const snapped =
              next === 4 || next === 5
                ? JUNE_SOLSTICE_DAY
                : next === 7
                  ? PERIHELION_DAY
                  : undefined
            if (snapped != null) setDay(snapped)
            publish({ mode: "wizard", step: next, day: snapped })
          }}
          onToggleOrbit={() => {
            if (!lessonOrbit) return
            if (playMode === "once") {
              setPlayMode("off")
              return
            }
            if (orbitProgressRef.current >= TILT_YEAR_DAYS - 0.5) {
              orbitProgressRef.current = 0
            }
            if (orbitProgressRef.current === 0) {
              orbitStartRef.current = dayRef.current
            }
            setPlayMode("once")
          }}
          onOpenSandbox={openSandbox}
          onTryFlatTilt={tryFlatTilt}
        />
      ) : (
        <TiltLessonSidebar
          body={selected}
          overrides={overrides}
          view="seasons"
        />
      )}
      <SeasonsControlsSidebar
        bodies={sunOrder}
        selected={selected}
        overrides={overrides}
        mode={mode}
        onSelect={(catalogId) => publish({ selectedBodyId: catalogId })}
        onTilt={setTilt}
        onReset={() => {
          if (!selected || mode === "wizard") return
          const nextOverrides = { ...overrides }
          delete nextOverrides[selected.catalogId]
          publish({ overrides: nextOverrides })
        }}
        onOpenSandbox={openSandbox}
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
      {mode === "wizard" && step === 2 ? (
        <SunlightCompare />
      ) : mode === "wizard" && step === 3 ? (
        <SunlightAngleVisual />
      ) : mode === "wizard" && (step === 4 || step === 5) && selected ? (
        <SeasonsCanvas
          body={selected}
          shownTiltDeg={shownTiltDeg(
            selected.obliquityDeg,
            overrides[selected.catalogId]
          )}
          day={day}
          playing={false}
          showToolbar={false}
          allowSeek={false}
          spreadRays
          floating={step === 4 ? <SunlightCompare floating /> : undefined}
          onPickPart={
            step === 5 && partPhase !== "done" ? handlePickPart : undefined
          }
          onDayChange={setDay}
          onPlayingChange={() => setPlayMode("off")}
        />
      ) : mode === "wizard" && step === 6 ? (
        <DayLengthVisual />
      ) : selected ? (
        <SeasonsCanvas
          body={selected}
          shownTiltDeg={shownTiltDeg(
            selected.obliquityDeg,
            overrides[selected.catalogId]
          )}
          day={day}
          playing={playMode !== "off"}
          showToolbar={!lessonOrbit}
          allowSeek={!lessonOrbit}
          colorizeRays={mode === "sandbox"}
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
