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
  sortTiltBodies,
  type TiltOverrides,
  type TiltSort,
} from "@/lib/solar-system/tilt/tilt-model"
import { fetchSolarSystemJson } from "../size/-data"
import { TiltCompareCanvas } from "./-components/tilt-compare-canvas"
import { TiltControlsSidebar } from "./-components/tilt-controls-sidebar"
import { TiltLessonSidebar } from "./-components/tilt-lesson-sidebar"
import { TiltSeasonsCanvas } from "./-components/tilt-seasons-canvas"
import {
  parseTiltRouteSearch,
  serializeTiltPageSearch,
  tiltDayFromSearch,
  tiltSortFromSearch,
  tiltViewFromSearch,
  type TiltRouteSearch,
  type TiltView,
} from "./-url-search"

export const Route = createFileRoute("/_app/solar-system/tilt/")({
  validateSearch: (search: Record<string, unknown>): TiltRouteSearch =>
    parseTiltRouteSearch(search),
  loader: async () => {
    const json = await fetchSolarSystemJson()
    return { bodies: collectTiltBodies(json) }
  },
  errorComponent: TiltRouteError,
  component: TiltPage,
})

function TiltRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Tilt</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function TiltPage() {
  const { bodies } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const view = tiltViewFromSearch(search)
  const sort = tiltSortFromSearch(search)
  const selectedId = resolveTiltBodyId(bodies, search.body)
  const overrides = useMemo(
    () => parseTiltOverrides(search.tilts ?? ""),
    [search.tilts]
  )
  const sunOrder = useMemo(() => sortTiltBodies(bodies, "sun", {}), [bodies])
  const compareOrder = useMemo(
    () => sortTiltBodies(bodies, sort, overrides),
    [bodies, sort, overrides]
  )
  const selected = bodies.find((body) => body.catalogId === selectedId) ?? null

  const [day, setDay] = useState(() => tiltDayFromSearch(search))
  const [playing, setPlaying] = useState(false)
  const dayRef = useRef(day)
  dayRef.current = day
  const searchDay = tiltDayFromSearch(search)

  useEffect(() => {
    setDay((current) =>
      Math.round(current) === searchDay ? current : searchDay
    )
  }, [searchDay])

  useEffect(() => {
    const rounded = Math.round(day)
    if (rounded === searchDay) return
    const timer = window.setTimeout(() => {
      const next = serializeTiltPageSearch({
        view,
        day: rounded,
        selectedBodyId: selectedId,
        sort,
        overrides,
      })
      if (!deepEqual(next, search)) {
        void navigate({ replace: true, search: next })
      }
    }, 200)
    return () => window.clearTimeout(timer)
  }, [day, searchDay, view, selectedId, sort, overrides, search, navigate])

  useEffect(() => {
    if (!playing || view !== "seasons") return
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
  }, [playing, view])

  const commit = (next: {
    view?: TiltView
    selectedBodyId?: string | null
    sort?: TiltSort
    overrides?: TiltOverrides
  }) => {
    const searchNext = serializeTiltPageSearch({
      view: next.view ?? view,
      day: dayRef.current,
      selectedBodyId:
        next.selectedBodyId === undefined ? selectedId : next.selectedBodyId,
      sort: next.sort ?? sort,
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
      <h1 className="sr-only">Axial tilt</h1>
      <TiltLessonSidebar body={selected} overrides={overrides} view={view} />
      <TiltControlsSidebar
        bodies={sunOrder}
        selected={selected}
        overrides={overrides}
        view={view}
        sort={sort}
        onView={(next) => {
          if (next !== "seasons") setPlaying(false)
          commit({ view: next })
        }}
        onSelect={(catalogId) => commit({ selectedBodyId: catalogId })}
        onSort={(next) => commit({ sort: next })}
        onTilt={setTilt}
        onReset={() => {
          if (!selected) return
          const nextOverrides = { ...overrides }
          delete nextOverrides[selected.catalogId]
          commit({ overrides: nextOverrides })
        }}
      />
      {view === "seasons" && selected ? (
        <TiltSeasonsCanvas
          body={selected}
          shownTiltDeg={overrides[selected.catalogId] ?? selected.obliquityDeg}
          day={day}
          playing={playing}
          onDayChange={setDay}
          onPlayingChange={(next) => {
            setPlaying(next)
            if (next) return
            const rounded = Math.round(dayRef.current)
            if (rounded === searchDay) return
            const published = serializeTiltPageSearch({
              view,
              day: rounded,
              selectedBodyId: selectedId,
              sort,
              overrides,
            })
            if (!deepEqual(published, search)) {
              void navigate({ replace: true, search: published })
            }
          }}
        />
      ) : (
        <TiltCompareCanvas
          bodies={compareOrder}
          overrides={overrides}
          selectedId={selectedId}
          onSelect={(catalogId) => commit({ selectedBodyId: catalogId })}
        />
      )}
    </div>
  )
}
