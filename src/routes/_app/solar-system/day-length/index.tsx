import { useState } from "react"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import {
  buildDayLengthModel,
  resolveDayLengthBodyId,
  visibleDayLengthBodies,
  type DayLengthVisibility,
} from "@/lib/solar-system/day-length/day-length-model"
import {
  DEFAULT_SYSTEM_TIME_SPEED_INDEX,
  SYSTEM_TIME_SPEED_PRESETS,
} from "@/lib/solar-system/systems/system-time"
import { fetchSolarSystemJson } from "../size/-data"
import { DayLengthGrid } from "./-components/day-length-grid"
import { DayLengthKindsSidebar } from "./-components/day-length-kinds-sidebar"
import { DayLengthLessonSidebar } from "./-components/day-length-lesson-sidebar"
import { DayLengthTimeBar } from "./-components/day-length-time-bar"
import {
  parseDayLengthRouteSearch,
  serializeDayLengthPageSearch,
  visibilityFromSearch,
  type DayLengthRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/solar-system/day-length/")({
  validateSearch: (search: Record<string, unknown>): DayLengthRouteSearch =>
    parseDayLengthRouteSearch(search),
  loader: async () => {
    const json = await fetchSolarSystemJson()
    return { model: buildDayLengthModel(json) }
  },
  errorComponent: DayLengthRouteError,
  component: DayLengthPage,
})

function DayLengthRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Day length</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function DayLengthPage() {
  const { model } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const [paused, setPaused] = useState(true)
  const [speedIndex, setSpeedIndex] = useState(DEFAULT_SYSTEM_TIME_SPEED_INDEX)
  const [lineupToken, setLineupToken] = useState(0)

  const visibility = visibilityFromSearch(search)
  const selectedBodyId = resolveDayLengthBodyId(model, search.body)
  const visible = visibleDayLengthBodies(model, visibility)
  const selected =
    model.bodies.find((body) => body.id === selectedBodyId) ?? null
  const preset =
    SYSTEM_TIME_SPEED_PRESETS[speedIndex] ??
    SYSTEM_TIME_SPEED_PRESETS[DEFAULT_SYSTEM_TIME_SPEED_INDEX]!

  const replaceSearch = (
    nextVisibility: DayLengthVisibility,
    nextBodyId: string | null
  ) => {
    const next = serializeDayLengthPageSearch({
      selectedBodyId: nextBodyId,
      visibility: nextVisibility,
    })
    if (deepEqual(next, search)) return
    void navigate({ replace: true, search: next })
  }

  return (
    <div className="min-h-[calc(100svh-var(--app-header-h))] w-full px-4 pt-4 pb-8">
      <h1 className="sr-only">Day length</h1>
      <DayLengthLessonSidebar
        body={selected}
        onGrid={visible.some((body) => body.id === selectedBodyId)}
      />
      <DayLengthKindsSidebar
        model={model}
        visibility={visibility}
        onVisibilityChange={(next) => replaceSearch(next, selectedBodyId)}
      />
      <p className="mb-3 max-w-xl text-sm text-muted-foreground">
        Press play. When a mark returns to the top, that world has spun once.
      </p>
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex justify-center bg-background/95 px-4 py-2 backdrop-blur-sm">
        <DayLengthTimeBar
          paused={paused}
          speedIndex={speedIndex}
          onPausedChange={setPaused}
          onSpeedIndexChange={setSpeedIndex}
          onLineup={() => setLineupToken((token) => token + 1)}
        />
      </div>
      <DayLengthGrid
        bodies={visible}
        paused={paused}
        simSecondsPerWallSecond={preset.simSecondsPerWallSecond}
        lineupToken={lineupToken}
        selectedId={selectedBodyId}
        onSelect={(id) => replaceSearch(visibility, id)}
      />
    </div>
  )
}
