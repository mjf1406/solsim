import { useState } from "react"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { FromAboveSideViewNote } from "@/components/solar-system/disk-art-note"
import { dayLengthPageExportTarget } from "@/lib/export/page-export-target"
import {
  buildDayLengthModel,
  resolveDayLengthBodyId,
  sortDayLengthBodies,
  visibleDayLengthBodies,
  type DayLengthSort,
  type DayLengthVisibility,
} from "@/lib/solar-system/day-length/day-length-model"
import {
  DEFAULT_SYSTEM_PAGE_TIME_SPEED_INDEX,
  SYSTEM_TIME_SPEED_PRESETS,
} from "@/lib/solar-system/systems/system-time"
import { fetchSolarSystemJson } from "../size/-data"
import { DayLengthGrid } from "./-components/day-length-grid"
import { DayLengthKindsSidebar } from "./-components/day-length-kinds-sidebar"
import { DayLengthLessonSidebar } from "./-components/day-length-lesson-sidebar"
import { DayLengthTimeBar } from "./-components/day-length-time-bar"
import {
  dayLengthSortFromSearch,
  parseDayLengthRouteSearch,
  serializeDayLengthPageSearch,
  visibilityFromSearch,
  type DayLengthRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/concepts/day-length/")({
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

  const [paused, setPaused] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  )
  const [speedIndex, setSpeedIndex] = useState(
    DEFAULT_SYSTEM_PAGE_TIME_SPEED_INDEX
  )
  const [lineupToken, setLineupToken] = useState(0)

  const visibility = visibilityFromSearch(search)
  const sort = dayLengthSortFromSearch(search)
  const selectedBodyId = resolveDayLengthBodyId(model, search.body)
  const visible = sortDayLengthBodies(
    visibleDayLengthBodies(model, visibility),
    sort
  )
  const selected =
    model.bodies.find((body) => body.id === selectedBodyId) ?? null
  const preset =
    SYSTEM_TIME_SPEED_PRESETS[speedIndex] ??
    SYSTEM_TIME_SPEED_PRESETS[DEFAULT_SYSTEM_PAGE_TIME_SPEED_INDEX]!

  const replaceSearch = (
    nextVisibility: DayLengthVisibility,
    nextBodyId: string | null,
    nextSort: DayLengthSort = sort
  ) => {
    const next = serializeDayLengthPageSearch({
      selectedBodyId: nextBodyId,
      visibility: nextVisibility,
      sort: nextSort,
    })
    if (deepEqual(next, search)) return
    void navigate({ replace: true, search: next })
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden px-4 pt-4 pb-4">
      <PageExportHeaderButton
        target={dayLengthPageExportTarget({ playing: !paused })}
      />
      <h1 className="sr-only">Day length</h1>
      <DayLengthLessonSidebar
        body={selected}
        onGrid={visible.some((body) => body.id === selectedBodyId)}
      />
      <DayLengthKindsSidebar
        model={model}
        visibility={visibility}
        sort={sort}
        onVisibilityChange={(next) => replaceSearch(next, selectedBodyId)}
        onSort={(next) => replaceSearch(visibility, selectedBodyId, next)}
      />
      <p className="mb-3 max-w-xl shrink-0 text-sm text-muted-foreground">
        When a mark returns to the top, that world has spun once.
      </p>
      <FromAboveSideViewNote
        bodies={visible.map((body) => ({ name: body.name, kind: body.kind }))}
        className="mb-3 max-w-xl shrink-0"
      />
      <div className="mb-4 flex shrink-0 justify-center">
        <DayLengthTimeBar
          paused={paused}
          speedIndex={speedIndex}
          onPausedChange={setPaused}
          onSpeedIndexChange={setSpeedIndex}
          onLineup={() => setLineupToken((token) => token + 1)}
        />
      </div>
      <div className="relative min-h-0 flex-1">
        <DayLengthGrid
          bodies={visible}
          paused={paused}
          simSecondsPerWallSecond={preset.simSecondsPerWallSecond}
          lineupToken={lineupToken}
          selectedId={selectedBodyId}
          onSelect={(id) => replaceSearch(visibility, id)}
        />
      </div>
    </div>
  )
}
