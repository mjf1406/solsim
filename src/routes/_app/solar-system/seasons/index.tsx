import { useCallback, useEffect, useRef, useState } from "react"
import {
  createFileRoute,
  deepEqual,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { SEASON_WIZARD_STEP_COUNT } from "@/lib/solar-system/tilt/seasons-wizard"
import type { SeasonsLessonRouteSearch } from "@/routes/_app/lessons/seasons/-url-search"
import type { Seasons3dView } from "@/lib/solar-system/tilt/seasons-3d-math"
import { TILT_YEAR_DAYS } from "@/lib/solar-system/tilt/tilt-model"
import { Seasons3dCanvas } from "./-components/seasons-3d-canvas"
import { Seasons3dControlsSidebar } from "./-components/seasons-3d-controls-sidebar"
import { Seasons3dInsightsSidebar } from "./-components/seasons-3d-insights-sidebar"
import {
  parseSeasonsRouteSearch,
  seasonsDayFromSearch,
  seasonsTiltFromSearch,
  seasonsViewFromSearch,
  serializeSeasonsPageSearch,
  type SeasonsRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/solar-system/seasons/")({
  validateSearch: (search: Record<string, unknown>): SeasonsRouteSearch =>
    parseSeasonsRouteSearch(search),
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr)
    const legacy = params.has("step") || params.get("mode") === "wizard"
    if (!legacy) return
    const step = Number(params.get("step"))
    const search: SeasonsLessonRouteSearch =
      Number.isInteger(step) && step >= 2 && step <= SEASON_WIZARD_STEP_COUNT
        ? { step }
        : {}
    throw redirect({ to: "/lessons/seasons", search })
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
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const searchDay = seasonsDayFromSearch(search)
  const tilt = seasonsTiltFromSearch(search)
  const view = seasonsViewFromSearch(search)

  const [day, setDay] = useState(searchDay)
  const [playing, setPlaying] = useState(false)
  const [showRays, setShowRays] = useState(true)
  const [showHeat, setShowHeat] = useState(true)
  const [showRings, setShowRings] = useState(true)
  const [spinEarth, setSpinEarth] = useState(true)
  const [cameraRequest, setCameraRequest] = useState(0)
  const dayRef = useRef(day)
  const tiltRef = useRef(tilt)
  const viewRef = useRef(view)
  dayRef.current = day
  tiltRef.current = tilt
  viewRef.current = view

  useEffect(() => {
    setDay((current) =>
      Math.round(current) === searchDay ? current : searchDay
    )
  }, [searchDay])

  const publish = useCallback(
    (next: { day?: number; tilt?: number; view?: Seasons3dView }) => {
      const searchNext = serializeSeasonsPageSearch({
        day: next.day ?? dayRef.current,
        tilt: next.tilt ?? tiltRef.current,
        view: next.view ?? viewRef.current,
      })
      if (deepEqual(searchNext, search)) return
      void navigate({ replace: true, search: searchNext })
    },
    [navigate, search]
  )

  const showView = (next: Seasons3dView) => {
    setCameraRequest((count) => count + 1)
    publish({ view: next })
  }

  useEffect(() => {
    const rounded = Math.round(day)
    if (rounded === searchDay) return
    const timer = window.setTimeout(() => {
      publish({ day: rounded })
    }, 200)
    return () => window.clearTimeout(timer)
  }, [day, searchDay, publish])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setDay((current) => {
        let next = current + dt * 18
        if (next > TILT_YEAR_DAYS) next -= TILT_YEAR_DAYS
        if (next < 1) next += TILT_YEAR_DAYS
        return next
      })
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [playing])

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col overflow-hidden px-4 pt-4 pb-4">
      <h1 className="sr-only">Seasons</h1>
      <Seasons3dInsightsSidebar day={day} tiltDeg={tilt} />
      <Seasons3dControlsSidebar
        tiltDeg={tilt}
        view={view}
        showRays={showRays}
        showHeat={showHeat}
        showRings={showRings}
        spinEarth={spinEarth}
        onTilt={(degrees) => publish({ tilt: degrees })}
        onView={showView}
        onDay={(next) => {
          setPlaying(false)
          setDay(next)
          publish({ day: next })
        }}
        onShowRays={setShowRays}
        onShowHeat={setShowHeat}
        onShowRings={setShowRings}
        onSpinEarth={setSpinEarth}
      />
      <Seasons3dCanvas
        day={day}
        tiltDeg={tilt}
        view={view}
        playing={playing}
        showRays={showRays}
        showHeat={showHeat}
        showRings={showRings}
        spinEarth={spinEarth}
        cameraRequest={cameraRequest}
        onDayChange={setDay}
        onPlayingChange={setPlaying}
        onViewChange={showView}
      />
    </div>
  )
}
