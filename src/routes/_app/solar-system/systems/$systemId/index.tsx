import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { CanvasBottomHudStack } from "@/components/solar-system/body-symbol-bar-shell"
import { FromAboveSideViewNote } from "@/components/solar-system/disk-art-note"
import { systemPageExportTarget } from "@/lib/export/page-export-target"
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
import { heavierMoonGroup } from "@/lib/solar-system/systems/moon-render-budget"
import { fetchPlanetarySystemsCatalog } from "@/lib/solar-system/systems/system-catalog"
import { fetchPlanetaryFactsCatalog } from "@/lib/solar-system/systems/system-facts"
import {
  limitFilterForSparseTopic,
  satelliteIsShown,
  visibleOrbitRadiiKm,
  type SatelliteDisplayFilter,
} from "@/lib/solar-system/systems/satellite-filter"
import {
  buildPlanetarySystemModel,
  HOST_LOCAL_ID,
  satelliteLocalId,
  sideBySideOrigins,
  systemBodyId,
  type PlanetarySystemModel,
} from "@/lib/solar-system/systems/system-model"
import {
  systemBySlug,
  type SystemSlug,
} from "@/lib/solar-system/systems/system-registry"
import {
  initialSystemPxPerKm,
  pxPerKmToFitRadius,
  systemScaleFitStops,
} from "@/lib/solar-system/systems/system-scale"
import {
  DEFAULT_SYSTEM_PAGE_TIME_SPEED_INDEX,
  SYSTEM_TIME_SPEED_PRESETS,
} from "@/lib/solar-system/systems/system-time"
import {
  pxPerKmToSliderValue,
  sliderValueForPinchFactor,
  sliderValueToPxPerKm,
  type ScaleSliderStop,
} from "@/lib/solar-system/scale/scale-presets"
import type { OrbitPathModel } from "@/lib/solar-system/orbits/orbit-path-sample"
import {
  evaluateSystemLearning,
  isTopicId,
  topicUsesSparseMoons,
  type TopicId,
  type TopicLesson,
} from "@/lib/solar-system/systems/system-topics"
import { fetchSolarSystemJson } from "@/routes/_app/concepts/size/-data"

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
    const [json, catalog, facts] = await Promise.all([
      fetchSolarSystemJson(),
      fetchPlanetarySystemsCatalog(),
      fetchPlanetaryFactsCatalog(),
    ])
    const model = buildPlanetarySystemModel(json, catalog, entry.slug)
    if (!model) {
      throw new Error(`${entry.name} is not in the solar system snapshot.`)
    }
    return { json, catalog, facts, model }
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

function topicFromSearch(topic: string | undefined): TopicId | null {
  return topic && isTopicId(topic) ? topic : null
}

function revealTopicBodies(
  filter: SatelliteDisplayFilter,
  model: PlanetarySystemModel,
  topic: TopicLesson
): SatelliteDisplayFilter {
  if (topicUsesSparseMoons(topic, model)) {
    return limitFilterForSparseTopic(filter)
  }
  const next = { kindVisibility: { ...filter.kindVisibility } }
  let changed = false
  for (const localId of topic.focusLocalIds) {
    if (localId === HOST_LOCAL_ID) {
      if (next.kindVisibility.host !== "visible") {
        next.kindVisibility.host = "visible"
        changed = true
      }
      continue
    }
    const satellite = model.satellites.find(
      (item) => satelliteLocalId(item) === localId
    )
    if (!satellite) continue
    if (next.kindVisibility[satellite.category] !== "visible") {
      next.kindVisibility[satellite.category] = "visible"
      changed = true
    }
  }
  return changed ? next : filter
}

function PlanetarySystemPage() {
  const { model, json, catalog, facts } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(
    () => search.body ?? null
  )
  const [activeTopicId, setActiveTopicId] = useState<TopicId | null>(() =>
    topicFromSearch(search.topic)
  )
  const [filter, setFilter] = useState<SatelliteDisplayFilter>(() =>
    systemsSearchToFilter(search)
  )
  const [scaleLinked, setScaleLinked] = useState(() => search.linked !== false)
  const learning = useMemo(
    () => evaluateSystemLearning(model, facts),
    [facts, model]
  )
  const barycenterDefault = learning.topics.some(
    (topic) => topic.id === "barycenters"
  )
  const [barycenterEnabled, setBarycenterEnabled] = useState(
    () => search.barycenter ?? barycenterDefault
  )
  const [orbitModel, setOrbitModel] = useState<OrbitPathModel>(
    () => search.orbit_model ?? "kepler"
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
  const [paused, setPaused] = useState(false)
  const [speedIndex, setSpeedIndex] = useState(
    DEFAULT_SYSTEM_PAGE_TIME_SPEED_INDEX
  )
  const [originOverrides, setOriginOverrides] = useState<
    Record<string, { xKm: number; yKm: number }>
  >({})
  const [centerOnBodyId, setCenterOnBodyId] = useState<string | null>(null)
  const [centerOnBodyToken, setCenterOnBodyToken] = useState(0)
  const [calibrationDialogOpen, setCalibrationDialogOpen] = useState(false)

  const simSpeed =
    SYSTEM_TIME_SPEED_PRESETS[speedIndex]?.simSecondsPerWallSecond ??
    SYSTEM_TIME_SPEED_PRESETS[DEFAULT_SYSTEM_PAGE_TIME_SPEED_INDEX]!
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

  const pinchStartPxRef = useRef(distanceScale.pxPerKm)
  const pinchingRef = useRef(false)
  const [pinchLive, setPinchLive] = useState(false)

  const onPinchZoomStart = useCallback(() => {
    pinchingRef.current = true
    pinchStartPxRef.current = distanceScale.pxPerKm
    setPinchLive(true)
  }, [distanceScale.pxPerKm])

  const onPinchZoomTo = useCallback(
    (factor: number) => {
      setDistanceSliderValue(
        sliderValueForPinchFactor(
          pinchStartPxRef.current,
          factor,
          distanceScale.range
        )
      )
    },
    [distanceScale.range, setDistanceSliderValue]
  )

  const onPinchZoomEnd = useCallback(() => {
    pinchingRef.current = false
  }, [])

  useEffect(() => {
    if (!pinchLive || pinchingRef.current) return
    if (
      sizeScale.pxPerKm === sizeScale.debouncedPxPerKm &&
      distanceScale.pxPerKm === distanceScale.debouncedPxPerKm
    ) {
      setPinchLive(false)
    }
  }, [
    distanceScale.debouncedPxPerKm,
    distanceScale.pxPerKm,
    pinchLive,
    sizeScale.debouncedPxPerKm,
    sizeScale.pxPerKm,
  ])

  const searchRef = useRef(search)
  useEffect(() => {
    searchRef.current = search
  }, [search])

  const sizeScaleRef = useRef(sizeScale)
  const distanceScaleRef = useRef(distanceScale)
  const fitWidthPxRef = useRef(fitWidthPx)
  const scaleLinkedRef = useRef(scaleLinked)
  const fitHostKeyRef = useRef<string | null>(null)
  sizeScaleRef.current = sizeScale
  distanceScaleRef.current = distanceScale
  fitWidthPxRef.current = fitWidthPx
  scaleLinkedRef.current = scaleLinked

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- sync URL → UI */
    const nextFilter = systemsSearchToFilter(search)
    setFilter(nextFilter)
    setSelectedBodyId(search.body ?? null)
    setScaleLinked(search.linked !== false)
    setBarycenterEnabled(search.barycenter ?? barycenterDefault)
    setOrbitModel(search.orbit_model ?? "kepler")
    setCompareMode(search.compare_mode ?? "sideBySide")
    setRotationEnabled(search.spin !== false)
    setRevolutionEnabled(search.revolve !== false)
    setCompareSlugs(
      parseCompareSlugs(search.compare).filter((slug) => slug !== model.slug)
    )
    setActiveTopicId(topicFromSearch(search.topic))
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [barycenterDefault, model.slug, search])

  useEffect(() => {
    if (!activeTopicId) {
      fitHostKeyRef.current = null
      return
    }
    const topic = learning.topics.find((item) => item.id === activeTopicId)
    /* eslint-disable react-hooks/set-state-in-effect -- topic opens a body, filter, and view */
    if (!topic) {
      setActiveTopicId(null)
      return
    }
    if (topic.viewHint.barycenter) setBarycenterEnabled(true)
    if (topic.viewHint.kepler) setOrbitModel("kepler")
    const fitKey = `${model.slug}:${topic.id}`
    if (topic.viewHint.fitHost && fitHostKeyRef.current !== fitKey) {
      fitHostKeyRef.current = fitKey
      const pxPerKm = pxPerKmToFitRadius(
        model.host.radiusKm,
        fitWidthPxRef.current
      )
      if (pxPerKm > 0) {
        const size = sizeScaleRef.current
        size.setSliderValue(pxPerKmToSliderValue(pxPerKm, size.range))
        if (scaleLinkedRef.current) {
          const distance = distanceScaleRef.current
          distance.setSliderValue(pxPerKmToSliderValue(pxPerKm, distance.range))
        }
      }
      setRotationEnabled(true)
    }
    if (!topic.viewHint.fitHost) fitHostKeyRef.current = null
    setFilter((prev) => revealTopicBodies(prev, model, topic))
    const bodyId = systemBodyId(model.slug, topic.primaryLocalId)
    setSelectedBodyId(bodyId)
    setCenterOnBodyId(bodyId)
    setCenterOnBodyToken((token) => token + 1)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [activeTopicId, learning, model])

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
      barycenterDefault,
      orbitModel,
      compareSlugs,
      compareMode,
      rotationEnabled,
      revolutionEnabled,
      topicId: activeTopicId,
    })
    const nextSearch = parseSystemsRouteSearch(partial)
    const id = window.setTimeout(() => {
      if (deepEqual(nextSearch, searchRef.current)) return
      void navigate({ replace: true, search: nextSearch })
    }, 400)
    return () => window.clearTimeout(id)
  }, [
    barycenterDefault,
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
    activeTopicId,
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

  const heavierMoonKind = useMemo(() => {
    let innerCount = 0
    let outerCount = 0
    for (const satellite of model.satellites) {
      if (satellite.category === "innerMoon") innerCount += 1
      else if (satellite.category === "outerMoon") outerCount += 1
    }
    return heavierMoonGroup(innerCount, outerCount)
  }, [model.satellites])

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

  const exampleLocalIds = useMemo(() => {
    const topic = learning.topics.find((item) => item.id === activeTopicId)
    if (!topic || !topicUsesSparseMoons(topic, model)) return null
    return topic.focusLocalIds
  }, [activeTopicId, learning, model])

  const showLowOrbitWarning =
    !scaleLinked &&
    anyOrbitInsideHostDisk({
      hostRadiusKm: model.host.radiusKm,
      pxPerKmSize: sizeScale.pxPerKm,
      pxPerKmDistance: distanceScale.pxPerKm,
      orbitRadiiKm: visibleOrbitRadiiKm(model, filter, exampleLocalIds),
    })

  const onCanvasSelect = useCallback((bodyId: string) => {
    setActiveTopicId(null)
    setSelectedBodyId(bodyId)
  }, [])

  const onJump = useCallback((bodyId: string) => {
    setActiveTopicId(null)
    setSelectedBodyId(bodyId)
    setCenterOnBodyId(bodyId)
    setCenterOnBodyToken((token) => token + 1)
  }, [])

  const onSelectTopic = useCallback((topicId: TopicId) => {
    setActiveTopicId(topicId)
  }, [])

  const onShowOverview = useCallback(() => {
    setActiveTopicId(null)
    setSelectedBodyId(null)
  }, [])

  const highlightedBodyIds = useMemo(() => {
    const topic = learning.topics.find((item) => item.id === activeTopicId)
    if (!topic) return []
    return topic.focusLocalIds.map((localId) =>
      systemBodyId(model.slug, localId)
    )
  }, [activeTopicId, learning, model.slug])

  const visibleFromAboveBodies = useMemo(() => {
    const exampleIds = exampleLocalIds == null ? null : new Set(exampleLocalIds)
    const bodies: Array<{ name: string; kind: "planet" | "dwarf" | "moon" }> =
      []
    for (const system of systems) {
      if (satelliteIsShown(filter, "host", HOST_LOCAL_ID, exampleIds)) {
        bodies.push({
          name: system.host.name,
          kind: system.hostKind === "dwarf" ? "dwarf" : "planet",
        })
      }
      for (const satellite of system.satellites) {
        if (!satellite.diskSrc) continue
        if (
          satelliteIsShown(
            filter,
            satellite.category,
            satelliteLocalId(satellite),
            exampleIds
          )
        ) {
          bodies.push({ name: satellite.name, kind: "moon" })
        }
      }
    }
    return bodies
  }, [exampleLocalIds, filter, systems])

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
        <PageExportHeaderButton
          target={systemPageExportTarget({
            slug: model.slug,
            playing: !paused,
          })}
        />
        <FromAboveSideViewNote
          bodies={visibleFromAboveBodies}
          className="pointer-events-none absolute top-[calc(var(--app-header-h)+0.75rem)] left-1/2 z-20 w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 rounded-xl border border-white/15 bg-[#020617]/90 px-3 py-2 text-center text-slate-100"
        />
        <PlanetarySystemCanvas
          systems={canvasSystems}
          filter={filter}
          pxPerKmSize={
            pinchLive ? sizeScale.pxPerKm : sizeScale.debouncedPxPerKm
          }
          pxPerKmDistance={
            pinchLive ? distanceScale.pxPerKm : distanceScale.debouncedPxPerKm
          }
          orbitModel={orbitModel}
          barycenterEnabled={barycenterEnabled}
          rotationEnabled={rotationEnabled}
          revolutionEnabled={revolutionEnabled}
          paused={paused}
          simSpeedSecondsPerWallSecond={simSpeed}
          selectedBodyId={selectedBodyId}
          highlightedBodyIds={highlightedBodyIds}
          exampleLocalIds={exampleLocalIds}
          onBodySelect={onCanvasSelect}
          centerOnBodyId={centerOnBodyId}
          centerOnBodyToken={centerOnBodyToken}
          compareMode={compareMode}
          onOriginChange={(slug, origin) =>
            setOriginOverrides((prev) => ({ ...prev, [slug]: origin }))
          }
          onPinchZoomStart={onPinchZoomStart}
          onPinchZoomTo={onPinchZoomTo}
          onPinchZoomEnd={onPinchZoomEnd}
        />

        {showLowOrbitWarning ? (
          <div
            role="status"
            className="fixed top-[calc(var(--app-header-h)+0.75rem)] left-1/2 z-20 w-[min(26rem,calc(100%-2rem))] -translate-x-1/2 rounded-xl border border-amber-200/30 bg-[#020617]/90 px-3 py-2 text-xs leading-snug text-amber-50 shadow-lg"
          >
            <p>
              The size scale is larger than the distance scale, so some orbits
              are drawn inside the enlarged {model.name}.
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
          heavierMoonKind={heavierMoonKind}
          pxPerKmSize={sizeScale.debouncedPxPerKm}
          pxPerKmDistance={distanceScale.debouncedPxPerKm}
          selectedBodyId={selectedBodyId}
          onSelectBody={onJump}
          exampleLocalIds={exampleLocalIds}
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
          facts={facts}
          learning={learning}
          activeTopicId={activeTopicId}
          onSelectTopic={onSelectTopic}
          onShowOverview={onShowOverview}
          onSelectBody={onJump}
        />
      </div>
    </TooltipProvider>
  )
}
