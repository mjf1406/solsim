import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { CanvasBottomHudStack } from "@/components/solar-system/body-symbol-bar-shell"
import { ScaleControlSidebarPortal } from "@/components/scale/scale-control-sidebar-panel"
import { Button } from "@/components/ui/button"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  useCanvasScale,
  useSyncCanvasScaleFromSearchZoom,
} from "@/hooks/use-canvas-scale"
import { useDisplayCalibration } from "@/hooks/use-display-calibration"
import { useAssumedDistanceFitViewportWidthPx } from "@/hooks/use-distance-scale"
import { anyOrbitInsideHostDisk } from "@/lib/solar-system/systems/barycenter-math"
import { fetchPlanetarySystemsCatalog } from "@/lib/solar-system/systems/system-catalog"
import {
  visibleOrbitRadiiKm,
  type SatelliteDisplayFilter,
} from "@/lib/solar-system/systems/satellite-filter"
import {
  buildPlanetarySystemModel,
  sideBySideOrigins,
  type PlanetarySystemModel,
} from "@/lib/solar-system/systems/system-model"
import {
  systemBySlug,
  type SystemSlug,
} from "@/lib/solar-system/systems/system-registry"
import {
  initialSystemPxPerKm,
  systemScaleFitStops,
} from "@/lib/solar-system/systems/system-scale"
import {
  DEFAULT_SYSTEM_TIME_SPEED_INDEX,
  SYSTEM_TIME_SPEED_PRESETS,
} from "@/lib/solar-system/systems/system-time"
import {
  pxPerKmToSliderValue,
  sliderValueToPxPerKm,
  type ScaleSliderStop,
} from "@/lib/solar-system/scale/scale-presets"
import type { OrbitPathModel } from "@/lib/solar-system/orbits/orbit-path-sample"
import { fetchSolarSystemJson } from "@/routes/_app/solar-system/size/-data"

import { CompareSystemsSidebarPortal } from "../-components/compare-systems-sidebar-panel"
import {
  PlanetarySystemCanvas,
  tintForCompareIndex,
  type CompareMode,
} from "../-components/planetary-system-canvas"
import { SatelliteTypesSidebarPortal } from "../-components/satellite-types-sidebar-panel"
import { SystemLeftSidebarPortal } from "../-components/system-left-sidebar-panel"
import { SystemOrbitModelSidebarPortal } from "../-components/system-orbit-model-sidebar-panel"
import { SystemSymbolBar } from "../-components/system-symbol-bar"
import { SystemTimeControlsSidebarPortal } from "../-components/system-time-controls-sidebar-panel"
import {
  parseCompareSlugs,
  parseSystemsRouteSearch,
  serializeSystemsPageSearch,
  systemsSearchToFilter,
  type SystemsRouteSearch,
} from "../-url-search"

export const Route = createFileRoute("/_app/solar-system/systems/$systemId/")({
  validateSearch: (search: Record<string, unknown>): SystemsRouteSearch =>
    parseSystemsRouteSearch(search),
  loader: async ({ params }) => {
    const entry = systemBySlug(params.systemId)
    if (!entry) {
      throw new Error(`No planetary system named “${params.systemId}”.`)
    }
    const [json, catalog] = await Promise.all([
      fetchSolarSystemJson(),
      fetchPlanetarySystemsCatalog(),
    ])
    const model = buildPlanetarySystemModel(json, catalog, entry.slug)
    if (!model) {
      throw new Error(`${entry.name} is not in the solar system snapshot.`)
    }
    return { json, catalog, model }
  },
  errorComponent: SystemsRouteError,
  component: PlanetarySystemPage,
})

function SystemsRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Planetary system</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function nextScaleStopSliderValue(
  currentSliderValue: number,
  snapStops: ScaleSliderStop[]
): number | null {
  if (snapStops.length === 0) return null
  let bestIndex = 0
  let bestDistance = Infinity
  for (let i = 0; i < snapStops.length; i++) {
    const stop = snapStops[i]
    if (!stop) continue
    const distance = Math.abs(stop.sliderValue - currentSliderValue)
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = i
    }
  }
  return snapStops[(bestIndex + 1) % snapStops.length]?.sliderValue ?? null
}

function PlanetarySystemPage() {
  const { model, json, catalog } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(
    () => search.body ?? null
  )
  const [filter, setFilter] = useState<SatelliteDisplayFilter>(() =>
    systemsSearchToFilter(search)
  )
  const [scaleLinked, setScaleLinked] = useState(() => search.linked !== false)
  const [barycenterEnabled, setBarycenterEnabled] = useState(
    () => search.barycenter === true
  )
  const [orbitModel, setOrbitModel] = useState<OrbitPathModel>(
    () => search.orbit_model ?? "circle"
  )
  const [compareMode, setCompareMode] = useState<CompareMode>(
    () => search.compare_mode ?? "sideBySide"
  )
  const [compareSlugs, setCompareSlugs] = useState<SystemSlug[]>(() =>
    parseCompareSlugs(search.compare).filter((slug) => slug !== model.slug)
  )
  const [rotationEnabled, setRotationEnabled] = useState(
    () => search.spin !== false
  )
  const [revolutionEnabled, setRevolutionEnabled] = useState(
    () => search.revolve !== false
  )
  const [paused, setPaused] = useState(true)
  const [speedIndex, setSpeedIndex] = useState(DEFAULT_SYSTEM_TIME_SPEED_INDEX)
  const [originOverrides, setOriginOverrides] = useState<
    Record<string, { xKm: number; yKm: number }>
  >({})
  const [centerOnBodyId, setCenterOnBodyId] = useState<string | null>(null)
  const [centerOnBodyToken, setCenterOnBodyToken] = useState(0)
  const [calibrationDialogOpen, setCalibrationDialogOpen] = useState(false)

  const simSpeed =
    SYSTEM_TIME_SPEED_PRESETS[speedIndex]?.simSecondsPerWallSecond ??
    SYSTEM_TIME_SPEED_PRESETS[DEFAULT_SYSTEM_TIME_SPEED_INDEX]!
      .simSecondsPerWallSecond

  const calibration = useDisplayCalibration()
  const fitWidthPx = useAssumedDistanceFitViewportWidthPx()
  const extraStops = useMemo(
    () => systemScaleFitStops(model, fitWidthPx),
    [fitWidthPx, model]
  )
  const openingPxPerKm = useMemo(
    () => initialSystemPxPerKm(model, fitWidthPx),
    [fitWidthPx, model]
  )

  const sizeScale = useCanvasScale({
    pxPerMm: calibration.pxPerMm,
    isCalibrated: calibration.isCalibrated,
    alwaysUseLogRange: true,
    extraStops,
    initialPxPerKm: openingPxPerKm,
  })
  const distanceScale = useCanvasScale({
    pxPerMm: calibration.pxPerMm,
    isCalibrated: calibration.isCalibrated,
    alwaysUseLogRange: true,
    extraStops,
    initialPxPerKm: openingPxPerKm,
  })

  const handleScaleLinkedChange = useCallback(
    (nextLinked: boolean) => {
      setScaleLinked(nextLinked)
      if (!nextLinked) return
      sizeScale.setSliderValue(
        pxPerKmToSliderValue(distanceScale.pxPerKm, sizeScale.range)
      )
    },
    [distanceScale.pxPerKm, sizeScale]
  )

  const setSizeSliderValue = useCallback(
    (value: number) => {
      sizeScale.setSliderValue(value)
      if (!scaleLinked) return
      const pxPerKm = sliderValueToPxPerKm(value, sizeScale.range)
      distanceScale.setSliderValue(
        pxPerKmToSliderValue(pxPerKm, distanceScale.range)
      )
    },
    [distanceScale, scaleLinked, sizeScale]
  )

  const setDistanceSliderValue = useCallback(
    (value: number) => {
      distanceScale.setSliderValue(value)
      if (!scaleLinked) return
      const pxPerKm = sliderValueToPxPerKm(value, distanceScale.range)
      sizeScale.setSliderValue(pxPerKmToSliderValue(pxPerKm, sizeScale.range))
    },
    [distanceScale, scaleLinked, sizeScale]
  )

  const cycleSizeScale = useCallback(() => {
    if (!scaleLinked) {
      sizeScale.cycleMode()
      return
    }
    const next = nextScaleStopSliderValue(
      sizeScale.sliderValue,
      sizeScale.snapStops
    )
    if (next != null) setSizeSliderValue(next)
  }, [scaleLinked, setSizeSliderValue, sizeScale])

  const cycleDistanceScale = useCallback(() => {
    if (!scaleLinked) {
      distanceScale.cycleMode()
      return
    }
    const next = nextScaleStopSliderValue(
      distanceScale.sliderValue,
      distanceScale.snapStops
    )
    if (next != null) setDistanceSliderValue(next)
  }, [distanceScale, scaleLinked, setDistanceSliderValue])

  const zoomDistanceBy = useCallback(
    (factor: number) => {
      const next = distanceScale.pxPerKm * factor
      const clamped = Math.min(
        distanceScale.range.maxPxPerKm,
        Math.max(distanceScale.range.minPxPerKm, next)
      )
      setDistanceSliderValue(pxPerKmToSliderValue(clamped, distanceScale.range))
    },
    [distanceScale.pxPerKm, distanceScale.range, setDistanceSliderValue]
  )

  const searchRef = useRef(search)
  useEffect(() => {
    searchRef.current = search
  }, [search])

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- sync URL → UI */
    setFilter(systemsSearchToFilter(search))
    setSelectedBodyId(search.body ?? null)
    setScaleLinked(search.linked !== false)
    setBarycenterEnabled(search.barycenter === true)
    setOrbitModel(search.orbit_model ?? "circle")
    setCompareMode(search.compare_mode ?? "sideBySide")
    setRotationEnabled(search.spin !== false)
    setRevolutionEnabled(search.revolve !== false)
    setCompareSlugs(
      parseCompareSlugs(search.compare).filter((slug) => slug !== model.slug)
    )
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [model.slug, search])

  useSyncCanvasScaleFromSearchZoom(
    search.zoom_size,
    sizeScale.pxPerKm,
    sizeScale.range,
    sizeScale.setSliderValue
  )
  useSyncCanvasScaleFromSearchZoom(
    search.zoom_dist,
    distanceScale.pxPerKm,
    distanceScale.range,
    distanceScale.setSliderValue
  )

  useEffect(() => {
    const partial = serializeSystemsPageSearch({
      selectedBodyId,
      filter,
      debouncedPxPerKmSize: sizeScale.debouncedPxPerKm,
      debouncedPxPerKmDistance: distanceScale.debouncedPxPerKm,
      linked: scaleLinked,
      barycenter: barycenterEnabled,
      orbitModel,
      compareSlugs,
      compareMode,
      rotationEnabled,
      revolutionEnabled,
    })
    const nextSearch = parseSystemsRouteSearch(partial)
    const id = window.setTimeout(() => {
      if (deepEqual(nextSearch, searchRef.current)) return
      void navigate({ replace: true, search: nextSearch })
    }, 400)
    return () => window.clearTimeout(id)
  }, [
    barycenterEnabled,
    compareMode,
    compareSlugs,
    distanceScale.debouncedPxPerKm,
    filter,
    navigate,
    orbitModel,
    revolutionEnabled,
    rotationEnabled,
    scaleLinked,
    selectedBodyId,
    sizeScale.debouncedPxPerKm,
  ])

  const compareKey = compareSlugs.join(",")
  useEffect(() => {
    setOriginOverrides({})
  }, [compareKey, compareMode])

  const systems = useMemo(() => {
    const list: PlanetarySystemModel[] = [model]
    for (const slug of compareSlugs) {
      if (slug === model.slug) continue
      const built = buildPlanetarySystemModel(json, catalog, slug)
      if (built) list.push(built)
    }
    return list
  }, [catalog, compareSlugs, json, model])

  const origins = useMemo(() => {
    if (compareMode === "concentric") {
      const atCenter: Record<string, { xKm: number; yKm: number }> = {}
      for (const system of systems) {
        atCenter[system.slug] = { xKm: 0, yKm: 0 }
      }
      return atCenter
    }
    const auto = sideBySideOrigins(systems)
    const merged = { ...auto }
    for (const [slug, point] of Object.entries(originOverrides)) {
      if (merged[slug]) merged[slug] = point
    }
    return merged
  }, [compareMode, originOverrides, systems])

  const canvasSystems = useMemo(
    () =>
      systems.map((system, index) => ({
        model: system,
        originXKm: origins[system.slug]?.xKm ?? 0,
        originYKm: origins[system.slug]?.yKm ?? 0,
        tint:
          system.slug === model.slug
            ? null
            : tintForCompareIndex(Math.max(0, index - 1)),
      })),
    [model.slug, origins, systems]
  )

  const showLowOrbitWarning =
    !scaleLinked &&
    anyOrbitInsideHostDisk({
      hostRadiusKm: model.host.radiusKm,
      pxPerKmSize: sizeScale.pxPerKm,
      pxPerKmDistance: distanceScale.pxPerKm,
      orbitRadiiKm: visibleOrbitRadiiKm(model, filter),
    })

  const onJump = useCallback((bodyId: string) => {
    setSelectedBodyId(bodyId)
    setCenterOnBodyId(bodyId)
    setCenterOnBodyToken((token) => token + 1)
  }, [])

  const onToggleCompare = useCallback((slug: SystemSlug) => {
    setCompareSlugs((prev) =>
      prev.includes(slug)
        ? prev.filter((item) => item !== slug)
        : [...prev, slug]
    )
  }, [])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative isolate min-h-[calc(100svh-var(--app-header-h))] w-full">
        <PlanetarySystemCanvas
          systems={canvasSystems}
          filter={filter}
          pxPerKmSize={sizeScale.debouncedPxPerKm}
          pxPerKmDistance={distanceScale.debouncedPxPerKm}
          orbitModel={orbitModel}
          barycenterEnabled={barycenterEnabled}
          rotationEnabled={rotationEnabled}
          revolutionEnabled={revolutionEnabled}
          paused={paused}
          simSpeedSecondsPerWallSecond={simSpeed}
          selectedBodyId={selectedBodyId}
          onBodySelect={setSelectedBodyId}
          centerOnBodyId={centerOnBodyId}
          centerOnBodyToken={centerOnBodyToken}
          compareMode={compareMode}
          onOriginChange={(slug, origin) =>
            setOriginOverrides((prev) => ({ ...prev, [slug]: origin }))
          }
          onZoomDistanceBy={zoomDistanceBy}
        />

        {showLowOrbitWarning ? (
          <div
            role="status"
            className="fixed top-[calc(var(--app-header-h)+0.75rem)] left-1/2 z-20 w-[min(26rem,calc(100%-2rem))] -translate-x-1/2 rounded-xl border border-amber-200/30 bg-[#020617]/90 px-3 py-2 text-xs leading-snug text-amber-50 shadow-lg"
          >
            <p>
              Size is larger than distance, so some orbits sit inside the
              enlarged {model.name} disk.
            </p>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="mt-2"
              onClick={() => handleScaleLinkedChange(true)}
            >
              Link 1:1
            </Button>
          </div>
        ) : null}

        <CanvasBottomHudStack aria-label="Jump to a body in this system">
          <SystemSymbolBar
            primary={model}
            systems={systems}
            filter={filter}
            selectedBodyId={selectedBodyId}
            onSelectBody={onJump}
          />
        </CanvasBottomHudStack>

        <ScaleControlSidebarPortal
          title="Scale Size"
          cycleButtonLabel={sizeScale.cycleButtonLabel}
          sliderValue={sizeScale.sliderValue}
          readout={sizeScale.readout}
          isPending={sizeScale.isPending}
          setSliderValue={setSizeSliderValue}
          cycleMode={cycleSizeScale}
          snapStops={sizeScale.snapStops}
          calibration={calibration}
          linked={scaleLinked}
          onLinkedChange={handleScaleLinkedChange}
          linkLabel="Link with Distance"
          calibrationDialogOpen={calibrationDialogOpen}
          onCalibrationDialogOpenChange={setCalibrationDialogOpen}
        />
        <ScaleControlSidebarPortal
          title="Scale Distance"
          showCalibrationControls={false}
          cycleButtonLabel={distanceScale.cycleButtonLabel}
          sliderValue={distanceScale.sliderValue}
          readout={distanceScale.readout}
          isPending={distanceScale.isPending}
          setSliderValue={setDistanceSliderValue}
          cycleMode={cycleDistanceScale}
          snapStops={distanceScale.snapStops}
          calibration={calibration}
          linked={scaleLinked}
          onLinkedChange={handleScaleLinkedChange}
          linkLabel="Link with Size"
          calibrationDialogOpen={false}
          onCalibrationDialogOpenChange={() => {}}
        />
        <SatelliteTypesSidebarPortal
          model={model}
          filter={filter}
          setFilter={setFilter}
          pxPerKmSize={sizeScale.debouncedPxPerKm}
          pxPerKmDistance={distanceScale.debouncedPxPerKm}
          selectedBodyId={selectedBodyId}
          onSelectBody={onJump}
        />
        <SystemTimeControlsSidebarPortal
          paused={paused}
          onPausedChange={setPaused}
          speedIndex={speedIndex}
          onSpeedIndexChange={setSpeedIndex}
          rotationEnabled={rotationEnabled}
          onRotationEnabledChange={setRotationEnabled}
          revolutionEnabled={revolutionEnabled}
          onRevolutionEnabledChange={setRevolutionEnabled}
        />
        <CompareSystemsSidebarPortal
          pageSlug={model.slug}
          compareSlugs={compareSlugs}
          compareMode={compareMode}
          onToggleSlug={onToggleCompare}
          onCompareModeChange={setCompareMode}
        />
        <SystemOrbitModelSidebarPortal
          orbitModel={orbitModel}
          onOrbitModelChange={setOrbitModel}
        />
        <SystemLeftSidebarPortal
          primary={model}
          systems={systems}
          selectedBodyId={selectedBodyId}
          pxPerKmSize={sizeScale.pxPerKm}
          barycenterEnabled={barycenterEnabled}
          onBarycenterEnabledChange={setBarycenterEnabled}
        />
      </div>
    </TooltipProvider>
  )
}
