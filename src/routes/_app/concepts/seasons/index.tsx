import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import {
  createFileRoute,
  deepEqual,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router"
import { Pause, Play } from "lucide-react"

import { SourcesPopoverButton } from "@/components/citations/sources-list"
import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { CONCEPT_SOURCES } from "@/lib/citations/concept-sources"
import { seasonsPageExportTarget } from "@/lib/export/page-export-target"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { EARTH_REFERENCE_TILT_DEG } from "@/lib/solar-system/tilt/focus-sun-beams"
import { SEASON_WIZARD_STEP_COUNT } from "@/lib/solar-system/tilt/seasons-wizard"
import {
  MARCH_EQUINOX_DAY,
  TILT_YEAR_DAYS,
  collectTiltBodies,
  resolveTiltBodyId,
} from "@/lib/solar-system/tilt/tilt-model"
import type { SeasonsLessonRouteSearch } from "@/routes/_app/lessons/seasons/-url-search"
import { fetchSolarSystemJson } from "../size/-data"
import { SeasonsCanvas } from "./-components/seasons-canvas"
import {
  DEFAULT_SEASONS_PLAY_SPEED,
  SeasonsPlaySpeedToggle,
  type SeasonsPlaySpeed,
} from "./-components/seasons-play-speed-toggle"
import {
  parseSeasonsRouteSearch,
  seasonsDayFromSearch,
  seasonsOrbitFromSearch,
  serializeSeasonsPageSearch,
  type SeasonsRouteSearch,
} from "./-url-search"

const YEAR_PLAY_DAYS_PER_SECOND = 18

export const Route = createFileRoute("/_app/concepts/seasons/")({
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
  const orbiting = seasonsOrbitFromSearch(search)
  const searchDay = seasonsDayFromSearch(search)
  const selectedId = resolveTiltBodyId(bodies, undefined)
  const selected = bodies.find((body) => body.catalogId === selectedId) ?? null

  const [day, setDay] = useState(searchDay)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<SeasonsPlaySpeed>(
    DEFAULT_SEASONS_PLAY_SPEED
  )
  const dayRef = useRef(day)
  const orbitRef = useRef(orbiting)
  dayRef.current = day
  orbitRef.current = orbiting

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

  useEffect(() => {
    setDay((current) =>
      Math.round(current) === searchDay ? current : searchDay
    )
  }, [searchDay])

  const publish = useCallback(
    (next: { orbit?: boolean; day?: number }) => {
      const searchNext = serializeSeasonsPageSearch({
        orbit: next.orbit ?? orbitRef.current,
        day: next.day ?? dayRef.current,
      })
      if (deepEqual(searchNext, search)) return
      void navigate({ replace: true, search: searchNext })
    },
    [navigate, search]
  )

  useEffect(() => {
    if (!orbiting) {
      setPlaying(false)
      return
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaying(false)
      return
    }
    setPlaying(true)
  }, [orbiting])

  useEffect(() => {
    if (!playing || !orbiting) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setDay((current) => {
        let next = current + dt * YEAR_PLAY_DAYS_PER_SECOND * speed
        if (next > TILT_YEAR_DAYS) next -= TILT_YEAR_DAYS
        if (next < 1) next += TILT_YEAR_DAYS
        return next
      })
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [playing, orbiting, speed])

  useEffect(() => {
    if (!orbiting) return
    const rounded = Math.round(day)
    if (rounded === searchDay) return
    const timer = window.setTimeout(() => {
      publish({ day: rounded })
    }, 200)
    return () => window.clearTimeout(timer)
  }, [day, orbiting, searchDay, publish])

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col gap-2 px-2 pt-2 pb-2 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-4">
      <h1 className="sr-only">Seasons</h1>
      <PageExportHeaderButton
        target={seasonsPageExportTarget({ orbit: orbiting, day })}
      />
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        <SourcesPopoverButton
          citationIds={CONCEPT_SOURCES.seasons.citationIds}
          simplifications={CONCEPT_SOURCES.seasons.simplifications}
        />
        {orbiting ? (
          <div className="flex min-w-56 flex-1 flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setPlaying((current) => !current)}
            >
              {playing ? <Pause /> : <Play />}
              {playing ? "Pause" : "Play"}
            </Button>
            <SeasonsPlaySpeedToggle speed={speed} onSpeedChange={setSpeed} />
            <Slider
              aria-label="Day of year"
              className="w-auto min-w-40 flex-1"
              min={1}
              max={TILT_YEAR_DAYS}
              step={1}
              value={[Math.round(day)]}
              onValueChange={(value) => {
                const next = value[0]
                if (next == null) return
                setPlaying(false)
                setDay(next)
              }}
            />
          </div>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant={orbiting ? "default" : "outline"}
          aria-pressed={orbiting}
          onClick={() => {
            const nextOrbit = !orbiting
            if (nextOrbit) {
              setDay(MARCH_EQUINOX_DAY)
              publish({ orbit: true, day: MARCH_EQUINOX_DAY })
              return
            }
            setPlaying(false)
            publish({ orbit: false, day: MARCH_EQUINOX_DAY })
          }}
        >
          {orbiting ? "Show all four seasons" : "Orbit Earth"}
        </Button>
      </div>
      <div className="min-h-0 flex-1">
        {selected ? (
          <SeasonsCanvas
            body={selected}
            shownTiltDeg={EARTH_REFERENCE_TILT_DEG}
            day={orbiting ? day : MARCH_EQUINOX_DAY}
            playing={playing}
            showToolbar={false}
            allowSeek={orbiting}
            fillParent
            stationaryQuarters={!orbiting}
            showSeasonLabels
            onDayChange={(next) => {
              setPlaying(false)
              setDay(next)
            }}
            onPlayingChange={setPlaying}
          />
        ) : null}
      </div>
    </div>
  )
}
