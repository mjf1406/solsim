import { useEffect, useMemo, useRef, useState } from "react"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import {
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
import {
  parseSeasonsRouteSearch,
  seasonsDayFromSearch,
  serializeSeasonsPageSearch,
  type SeasonsRouteSearch,
} from "./-url-search"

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

  const selectedId = resolveTiltBodyId(bodies, search.body)
  const overrides = useMemo(
    () => parseTiltOverrides(search.tilts ?? ""),
    [search.tilts]
  )
  const sunOrder = useMemo(() => sortTiltBodies(bodies, "sun", {}), [bodies])
  const selected = bodies.find((body) => body.catalogId === selectedId) ?? null

  const [day, setDay] = useState(() => seasonsDayFromSearch(search))
  const [playing, setPlaying] = useState(false)
  const dayRef = useRef(day)
  dayRef.current = day
  const searchDay = seasonsDayFromSearch(search)

  useEffect(() => {
    setDay((current) =>
      Math.round(current) === searchDay ? current : searchDay
    )
  }, [searchDay])

  useEffect(() => {
    const rounded = Math.round(day)
    if (rounded === searchDay) return
    const timer = window.setTimeout(() => {
      const next = serializeSeasonsPageSearch({
        day: rounded,
        selectedBodyId: selectedId,
        overrides,
      })
      if (!deepEqual(next, search)) {
        void navigate({ replace: true, search: next })
      }
    }, 200)
    return () => window.clearTimeout(timer)
  }, [day, searchDay, selectedId, overrides, search, navigate])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setDay((current) => {
        let next = current + dt * 40
        if (next > TILT_YEAR_DAYS) next -= TILT_YEAR_DAYS
        return next
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const commit = (next: {
    selectedBodyId?: string | null
    overrides?: TiltOverrides
  }) => {
    const searchNext = serializeSeasonsPageSearch({
      day: dayRef.current,
      selectedBodyId:
        next.selectedBodyId === undefined ? selectedId : next.selectedBodyId,
      overrides: next.overrides ?? overrides,
    })
    if (deepEqual(searchNext, search)) return
    void navigate({ replace: true, search: searchNext })
  }

  const setTilt = (sliderDeg: number) => {
    if (!selected) return
    const override = overrideForSlider(selected.obliquityDeg, sliderDeg)
    const nextOverrides = { ...overrides }
    if (override == null) delete nextOverrides[selected.catalogId]
    else nextOverrides[selected.catalogId] = override
    commit({ overrides: nextOverrides })
  }

  return (
    <div className="min-h-[calc(100svh-var(--app-header-h))] w-full px-4 pt-4 pb-8">
      <h1 className="sr-only">Seasons</h1>
      <TiltLessonSidebar body={selected} overrides={overrides} view="seasons" />
      <SeasonsControlsSidebar
        bodies={sunOrder}
        selected={selected}
        overrides={overrides}
        onSelect={(catalogId) => commit({ selectedBodyId: catalogId })}
        onTilt={setTilt}
        onReset={() => {
          if (!selected) return
          const nextOverrides = { ...overrides }
          delete nextOverrides[selected.catalogId]
          commit({ overrides: nextOverrides })
        }}
      />
      {selected ? (
        <SeasonsCanvas
          body={selected}
          shownTiltDeg={shownTiltDeg(
            selected.obliquityDeg,
            overrides[selected.catalogId]
          )}
          day={day}
          playing={playing}
          onDayChange={setDay}
          onPlayingChange={(next) => {
            setPlaying(next)
            if (next) return
            const rounded = Math.round(dayRef.current)
            if (rounded === searchDay) return
            const published = serializeSeasonsPageSearch({
              day: rounded,
              selectedBodyId: selectedId,
              overrides,
            })
            if (!deepEqual(published, search)) {
              void navigate({ replace: true, search: published })
            }
          }}
        />
      ) : null}
    </div>
  )
}
