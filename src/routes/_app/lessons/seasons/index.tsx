import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  createFileRoute,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { LessonPage } from "@/components/lesson/lesson-page"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { seasonsLessonExportTarget } from "@/lib/export/page-export-target"
import { useIsMobile } from "@/hooks/use-mobile"
import { SEASONS_STEPS } from "@/lib/lessons/seasons-wizard"
import { lessonFinishLinks } from "@/lib/lessons/sequence"
import { lessonStepFromSearch } from "@/lib/lessons/url-search"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import {
  EARTH_REFERENCE_TILT_DEG,
  wideRayOffsetIsDirect,
} from "@/lib/solar-system/tilt/focus-sun-beams"
import { JUNE_INDIRECT_RAY_ID } from "@/lib/solar-system/tilt/seasons-display-helpers"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  PERIHELION_DAY,
  collectTiltBodies,
  resolveTiltBodyId,
} from "@/lib/solar-system/tilt/tilt-model"
import { fetchSolarSystemJson } from "../../concepts/size/-data"
import { SeasonsCanvas } from "../../concepts/seasons/-components/seasons-canvas"
import { DayLengthVisual } from "../../concepts/seasons/-components/day-length-visual"
import {
  SunlightAngleVisual,
  SunlightCompare,
} from "../../concepts/seasons/-components/sunlight-angle-visual"
import { SeasonsEquinoxGlobe } from "./-components/seasons-equinox-globe"
import {
  parseSeasonsLessonRouteSearch,
  type SeasonsLessonRouteSearch,
} from "./-url-search"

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
  const step = lessonStepFromSearch(search)
  const selectedId = resolveTiltBodyId(bodies, undefined)
  const selected = useMemo(
    () => bodies.find((body) => body.catalogId === selectedId) ?? null,
    [bodies, selectedId]
  )
  const [day, setDay] = useState(JUNE_SOLSTICE_DAY)
  const [introTiltDeg, setIntroTiltDeg] = useState(0)
  const [compareTiltDeg, setCompareTiltDeg] = useState(0)
  const introAnimFrame = useRef(0)
  const compareAnimFrame = useRef(0)
  const current = SEASONS_STEPS.find((item) => item.id === step)
  const screen = current?.screen ?? "four-seasons"

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

  useEffect(() => {
    if (screen === "december-hemisphere") {
      setDay(DECEMBER_SOLSTICE_DAY)
      return
    }
    if (
      screen === "two-colors" ||
      screen === "indirect-ray" ||
      screen === "june-hemisphere" ||
      screen === "direct-color"
    ) {
      setDay(JUNE_SOLSTICE_DAY)
    }
  }, [screen])

  useEffect(() => {
    window.cancelAnimationFrame(introAnimFrame.current)
    if (screen === "four-seasons") {
      setIntroTiltDeg(EARTH_REFERENCE_TILT_DEG)
      return
    }
    if (screen !== "earth-tilt") {
      setIntroTiltDeg(EARTH_REFERENCE_TILT_DEG)
      return
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntroTiltDeg(EARTH_REFERENCE_TILT_DEG)
      return
    }
    setIntroTiltDeg(0)
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 2500)
      setIntroTiltDeg(t * EARTH_REFERENCE_TILT_DEG)
      if (t < 1) {
        introAnimFrame.current = window.requestAnimationFrame(tick)
        return
      }
      setIntroTiltDeg(EARTH_REFERENCE_TILT_DEG)
    }
    introAnimFrame.current = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(introAnimFrame.current)
  }, [screen])

  useEffect(() => {
    window.cancelAnimationFrame(compareAnimFrame.current)
    if (screen !== "summer-winter" && screen !== "summer-winter-question") {
      setCompareTiltDeg(0)
      return
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCompareTiltDeg(EARTH_REFERENCE_TILT_DEG)
      return
    }
    setCompareTiltDeg(0)
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / 2500))
      setCompareTiltDeg(t * EARTH_REFERENCE_TILT_DEG)
      if (t < 1) {
        compareAnimFrame.current = window.requestAnimationFrame(tick)
        return
      }
      setCompareTiltDeg(EARTH_REFERENCE_TILT_DEG)
    }
    compareAnimFrame.current = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(compareAnimFrame.current)
  }, [screen])

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col">
      <h1 className="sr-only">Seasons lesson</h1>
      <PageExportHeaderButton target={seasonsLessonExportTarget(screen)} />
      <LessonPage
        title="Seasons lesson"
        steps={SEASONS_STEPS}
        search={search}
        navigateSearch={(next) => {
          void navigate({ replace: true, search: next })
        }}
        finish={lessonFinishLinks("/lessons/seasons")}
        visual={({ step: lessonStep, progress, bottomInset }) => {
          const view = lessonStep.screen
          if (view === "direct-indirect" || view === "covers-more") {
            return <SunlightCompare />
          }
          if (view === "change-angle" || view === "heat-spread") {
            return <SunlightAngleVisual />
          }
          if (view === "daylight-hours" || view === "daylight-question") {
            return (
              <div
                className="h-full min-h-0 overflow-auto p-4"
                style={{ paddingBottom: bottomInset }}
              >
                <DayLengthVisual />
              </div>
            )
          }
          if (
            view === "no-tilt" ||
            view === "not-distance" ||
            view === "summer-winter" ||
            view === "summer-winter-question" ||
            view === "march-september" ||
            view === "spring-fall" ||
            view === "spring-fall-question"
          ) {
            const equinox =
              view === "march-september" ||
              view === "spring-fall" ||
              view === "spring-fall-question"
            const panels = equinox
              ? ([
                  { month: "March", tip: "toward" as const, sunOnRight: true },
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
            return (
              <div
                className="grid h-full min-h-0 grid-rows-2 gap-3 md:grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)] md:grid-rows-1 md:gap-0"
                style={{ paddingBottom: bottomInset }}
              >
                {panels.flatMap((panel, index) => {
                  const card = (
                    <div
                      key={panel.month}
                      className="relative z-0 flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-white/15"
                    >
                      <p className="shrink-0 bg-[#0f172a] px-3 py-3 text-center text-2xl font-semibold text-white md:text-3xl">
                        {panel.month}
                      </p>
                      <div className="min-h-0 flex-1">
                        {"tip" in panel ? (
                          <SeasonsEquinoxGlobe
                            tip={panel.tip}
                            sunOnRight={panel.sunOnRight}
                            hideSunDisk={!isMobile}
                            showLabels={!isMobile}
                          />
                        ) : selected ? (
                          <SeasonsCanvas
                            body={selected}
                            shownTiltDeg={
                              view === "no-tilt"
                                ? 0
                                : view === "summer-winter" ||
                                    view === "summer-winter-question"
                                  ? compareTiltDeg
                                  : EARTH_REFERENCE_TILT_DEG
                            }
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
                        ) : null}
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
            )
          }
          if (!selected) return null
          const canvasTilt =
            view === "four-seasons" || view === "earth-tilt"
              ? introTiltDeg
              : EARTH_REFERENCE_TILT_DEG
          return (
            <SeasonsCanvas
              body={selected}
              shownTiltDeg={canvasTilt}
              day={day}
              playing={false}
              showToolbar={false}
              allowSeek={false}
              spreadRays
              omitSun={view === "four-seasons" || view === "earth-tilt"}
              showTiltLabels={
                view === "four-seasons" ||
                view === "earth-tilt" ||
                view === "equator-axis" ||
                view === "tilt-amount" ||
                view === "direct-color"
              }
              hideNight={view === "four-seasons" || view === "earth-tilt"}
              colorizeFocusBeams={
                view === "two-colors" || view === "direct-color"
              }
              omitBeamLegend={
                view === "two-colors" ||
                (view === "direct-color" && !progress.taskDone)
              }
              bottomInset={bottomInset}
              fillFrame
              labelRays={view === "indirect-ray"}
              onPickRay={
                view === "indirect-ray" && !progress.taskDone
                  ? (id) => {
                      if (id !== JUNE_INDIRECT_RAY_ID) {
                        progress.markWrong()
                        return
                      }
                      progress.markFound("south")
                    }
                  : undefined
              }
              onPickPart={
                (view === "june-hemisphere" ||
                  view === "december-hemisphere") &&
                !progress.taskDone
                  ? (part) => {
                      const target =
                        view === "june-hemisphere" ? "upper" : "lower"
                      if (part !== target) {
                        progress.markWrong()
                        return
                      }
                      progress.markFound(target)
                    }
                  : undefined
              }
              onPickWideRay={
                view === "direct-color" && !progress.taskDone
                  ? (offset) => {
                      if (!wideRayOffsetIsDirect(offset)) {
                        progress.markWrong()
                        return
                      }
                      progress.markFound("direct")
                    }
                  : undefined
              }
              onDayChange={setDay}
              onPlayingChange={() => undefined}
            />
          )
        }}
      />
    </div>
  )
}
