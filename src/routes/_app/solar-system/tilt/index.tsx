import { useMemo } from "react"
import {
  createFileRoute,
  deepEqual,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import {
  collectTiltBodies,
  overrideForSlider,
  parseTiltOverrides,
  resolveTiltBodyId,
  sortTiltBodies,
  type TiltOverrides,
  type TiltSort,
} from "@/lib/solar-system/tilt/tilt-model"
import { fetchSolarSystemJson } from "../size/-data"
import { type SeasonsRouteSearch } from "../seasons/-url-search"
import { TiltCompareCanvas } from "./-components/tilt-compare-canvas"
import { TiltControlsSidebar } from "./-components/tilt-controls-sidebar"
import { TiltLessonSidebar } from "./-components/tilt-lesson-sidebar"
import {
  parseTiltRouteSearch,
  serializeTiltPageSearch,
  tiltSortFromSearch,
  type TiltRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/solar-system/tilt/")({
  validateSearch: (search: Record<string, unknown>): TiltRouteSearch =>
    parseTiltRouteSearch(search),
  beforeLoad: ({ search }) => {
    if (search.view !== "seasons") return
    const next: SeasonsRouteSearch = {}
    if (search.day != null) next.day = search.day
    if (search.body) next.body = search.body
    if (search.tilts) next.tilts = search.tilts
    throw redirect({ to: "/solar-system/seasons", search: next })
  },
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

  const commit = (next: {
    selectedBodyId?: string | null
    sort?: TiltSort
    overrides?: TiltOverrides
  }) => {
    const searchNext = serializeTiltPageSearch({
      selectedBodyId:
        next.selectedBodyId === undefined ? selectedId : next.selectedBodyId,
      sort: next.sort ?? sort,
      overrides: next.overrides ?? overrides,
    })
    if (deepEqual(searchNext, search)) return
    void navigate({ replace: true, search: searchNext })
  }

  const setTilt = (catalogId: string, sliderDeg: number) => {
    const body = bodies.find((item) => item.catalogId === catalogId)
    if (!body) return
    const override = overrideForSlider(body.obliquityDeg, sliderDeg)
    const nextOverrides = { ...overrides }
    if (override == null) delete nextOverrides[catalogId]
    else nextOverrides[catalogId] = override
    commit({ selectedBodyId: catalogId, overrides: nextOverrides })
  }

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col overflow-hidden px-4 pt-4 pb-4">
      <h1 className="sr-only">Axial tilt</h1>
      <TiltLessonSidebar body={selected} overrides={overrides} view="compare" />
      <TiltControlsSidebar
        bodies={sunOrder}
        selected={selected}
        overrides={overrides}
        sort={sort}
        onSelect={(catalogId) => commit({ selectedBodyId: catalogId })}
        onSort={(next) => commit({ sort: next })}
        onTilt={(degrees) => {
          if (!selected) return
          setTilt(selected.catalogId, degrees)
        }}
        onReset={() => {
          if (!selected) return
          const nextOverrides = { ...overrides }
          delete nextOverrides[selected.catalogId]
          commit({ overrides: nextOverrides })
        }}
      />
      <TiltCompareCanvas
        bodies={compareOrder}
        overrides={overrides}
        selectedId={selectedId}
        onSelect={(catalogId) => commit({ selectedBodyId: catalogId })}
        onTilt={setTilt}
      />
    </div>
  )
}
