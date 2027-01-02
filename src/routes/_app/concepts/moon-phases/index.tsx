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
  type ErrorComponentProps,
} from "@tanstack/react-router"
import { Pause, Play } from "lucide-react"

import { SourcesPopoverButton } from "@/components/citations/sources-list"
import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { CONCEPT_SOURCES } from "@/lib/citations/concept-sources"
import { moonPhasesPageExportTarget } from "@/lib/export/page-export-target"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { useMoonSkyView } from "@/hooks/use-moon-sky-view"
import {
  MOON_PHASES,
  NEW_MOON_DAY,
  SYNODIC_TEACHING_DAYS,
  moonPhaseFromDay,
  wrapMoonDay,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"
import { MoonPhasesCanvas } from "./-components/moon-phases-canvas"
import {
  DEFAULT_MOON_PLAY_SPEED,
  MoonPlaySpeedToggle,
  type MoonPlaySpeed,
} from "./-components/moon-play-speed-toggle"
import { MoonSkyViewToggle } from "./-components/moon-sky-view-toggle"
import {
  moonPhasesDayFromSearch,
  moonPhasesOrbitFromSearch,
  moonPhasesViewFromSearch,
  parseMoonPhasesRouteSearch,
  serializeMoonPhasesPageSearch,
  type MoonPhasesRouteSearch,
} from "./-url-search"

const MONTH_PLAY_DAYS_PER_SECOND = 2.4
const LONGEST_MOON_PHASE_NAME = "Waning Crescent"

function MoonPhaseNameLabel({
  name,
  className,
}: {
  name: string
  className: string
}) {
  return (
    <p className={`whitespace-nowrap ${className}`}>
      <span className="inline-grid">
        <span className="invisible col-start-1 row-start-1" aria-hidden>
          {LONGEST_MOON_PHASE_NAME}
        </span>
        <span className="col-start-1 row-start-1">{name}</span>
      </span>
    </p>
  )
}

export const Route = createFileRoute("/_app/concepts/moon-phases/")({
  validateSearch: (search: Record<string, unknown>): MoonPhasesRouteSearch =>
    parseMoonPhasesRouteSearch(search),
  errorComponent: MoonPhasesRouteError,
  component: MoonPhasesPage,
})

function MoonPhasesRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Moon phases</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function MoonPhasesPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { setHideAppSidebars } = useAppHeaderSlots()
  const orbiting = moonPhasesOrbitFromSearch(search)
  const searchDay = moonPhasesDayFromSearch(search)
  const urlView = moonPhasesViewFromSearch(search)

  const [day, setDay] = useState(searchDay)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<MoonPlaySpeed>(DEFAULT_MOON_PLAY_SPEED)
  const dayRef = useRef(day)
  const orbitRef = useRef(orbiting)
  const viewRef = useRef<MoonSkyView>("both")
  dayRef.current = day
  orbitRef.current = orbiting

  useLayoutEffect(() => {
    setHideAppSidebars(true)
    return () => setHideAppSidebars(false)
  }, [setHideAppSidebars])

  useEffect(() => {
    setDay((current) =>
      Math.round(wrapMoonDay(current)) === searchDay ? current : searchDay
    )
  }, [searchDay])

  const publish = useCallback(
    (next: { orbit?: boolean; day?: number; view?: MoonSkyView }) => {
      const searchNext = serializeMoonPhasesPageSearch({
        orbit: next.orbit ?? orbitRef.current,
        day: next.day ?? dayRef.current,
        view: next.view ?? viewRef.current,
      })
      if (deepEqual(searchNext, search)) return
      void navigate({ replace: true, search: searchNext })
    },
    [navigate, search]
  )

  const publishView = useCallback(
    (view: MoonSkyView) => {
      publish({ view })
    },
    [publish]
  )
  const { view, setView } = useMoonSkyView({
    urlView,
    publish: publishView,
  })
  viewRef.current = view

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
      setDay((current) =>
        wrapMoonDay(current + dt * MONTH_PLAY_DAYS_PER_SECOND * speed)
      )
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [playing, orbiting, speed])

  useEffect(() => {
    if (!orbiting) return
    const rounded = Math.round(wrapMoonDay(day))
    const published = rounded >= SYNODIC_TEACHING_DAYS ? NEW_MOON_DAY : rounded
    if (published === searchDay) return
    const timer = window.setTimeout(() => {
      publish({ day: published })
    }, 200)
    return () => window.clearTimeout(timer)
  }, [day, orbiting, searchDay, publish])

  const phase = moonPhaseFromDay(day)

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h))] w-full flex-col gap-2 px-2 pt-2 pb-2 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-4">
      <h1 className="sr-only">Moon phases</h1>
      <PageExportHeaderButton
        target={moonPhasesPageExportTarget({
          orbit: orbiting,
          day,
          sky: view === "both" ? undefined : view,
        })}
      />
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        <SourcesPopoverButton
          citationIds={CONCEPT_SOURCES["moon-phases"].citationIds}
          simplifications={CONCEPT_SOURCES["moon-phases"].simplifications}
        />
        <MoonSkyViewToggle view={view} onViewChange={setView} />
        {orbiting ? (
          <div className="flex min-w-0 flex-1 basis-48 items-center gap-2 sm:basis-56">
            <Button
              type="button"
              size="sm"
              onClick={() => setPlaying((current) => !current)}
            >
              {playing ? <Pause /> : <Play />}
              {playing ? "Pause" : "Play"}
            </Button>
            <Slider
              aria-label="Day of the month"
              min={0}
              max={SYNODIC_TEACHING_DAYS - 1}
              step={1}
              value={[Math.round(wrapMoonDay(day)) % SYNODIC_TEACHING_DAYS]}
              onValueChange={(value) => {
                const next = value[0]
                if (next == null) return
                setPlaying(false)
                setDay(next)
              }}
            />
            <MoonPhaseNameLabel
              name={phase.name}
              className="hidden shrink-0 text-sm text-muted-foreground sm:block lg:text-base"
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
              setDay(NEW_MOON_DAY)
              publish({ orbit: true, day: NEW_MOON_DAY, view })
              return
            }
            setPlaying(false)
            publish({ orbit: false, day: NEW_MOON_DAY, view })
          }}
        >
          {orbiting ? "Show all eight phases" : "Orbit the Moon"}
        </Button>
      </div>
      {orbiting ? (
        <>
          <MoonPhaseNameLabel
            name={phase.name}
            className="text-sm text-muted-foreground sm:hidden"
          />
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Speed</span>
            <MoonPlaySpeedToggle speed={speed} onSpeedChange={setSpeed} />
          </div>
          <div className="flex min-h-6 shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 [@media(min-height:521px)]:flex-wrap [@media(min-height:521px)]:overflow-visible [@media(min-height:521px)]:pb-0">
            {MOON_PHASES.map((item) => (
              <Button
                key={item.id}
                type="button"
                size="xs"
                variant={phase.id === item.id ? "default" : "outline"}
                aria-pressed={phase.id === item.id}
                onClick={() => {
                  setPlaying(false)
                  setDay(item.day)
                  publish({ day: item.day })
                }}
              >
                {item.name}
              </Button>
            ))}
          </div>
        </>
      ) : null}
      <div className="min-h-0 flex-1">
        <MoonPhasesCanvas
          view={orbiting ? "orbit" : "overview"}
          day={orbiting ? day : NEW_MOON_DAY}
          allowSeek={orbiting}
          fillParent
          showEarthView={orbiting}
          earthViewLarge={orbiting}
          skyView={view}
          onDayChange={(next) => {
            setPlaying(false)
            setDay(next)
          }}
        />
      </div>
    </div>
  )
}
