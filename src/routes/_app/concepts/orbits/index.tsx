import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { CanvasBottomHudStack } from "@/components/solar-system/body-symbol-bar-shell"
import { FromAboveSideViewNote } from "@/components/solar-system/disk-art-note"
import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { orbitsPageExportTarget } from "@/lib/export/page-export-target"
import { ScaleControlSidebarPortal } from "@/components/scale/scale-control-sidebar-panel"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  useCanvasScale,
  useSyncCanvasScaleFromSearchZoom,
} from "@/hooks/use-canvas-scale"
import { useDisplayCalibration } from "@/hooks/use-display-calibration"
import { useAssumedDistanceFitViewportWidthPx } from "@/hooks/use-distance-scale"
import {
  DEFAULT_TIME_SPEED_INDEX,
  TIME_SPEED_PRESETS,
} from "@/lib/solar-system/orbits/orbit-period"
import {
  evaluateOrbitsLearning,
  sednaOrbitLessonBody,
  type OrbitsTopicId,
  type OrbitsTopicLesson,
} from "@/lib/solar-system/orbits/orbits-lesson"
import { withOrbitsAsteroidExtras } from "@/lib/solar-system/orbits/orbits-page-model"
import {
  defaultOrbitsDistancePxPerKm,
  orbitsScaleExtraStops,
  pxPerKmForFitPolarRadius,
} from "@/lib/solar-system/orbits/orbits-scale"
import {
  pxPerKmToSliderValue,
  sliderValueForPinchFactor,
  sliderValueToPxPerKm,
  type ScaleSliderStop,
} from "@/lib/solar-system/scale/scale-presets"
import {
  filterSizeCanvasBodiesForDisplay,
  SIZE_BODY_KIND_ORDER,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import type { SizeBodyKind } from "../size/-data"

import {
  buildSizePageModel,
  collectDistanceBodies,
  fetchSciFiSizeCatalog,
  fetchSolarSystemJson,
  type SolarSystemJson,
  type SizePageModel,
} from "../distance/-data"
import type { OrbitPathModel } from "@/lib/solar-system/orbits/orbit-path-sample"
import { SizePageBodyTypesSidebarPortal } from "../size/-components/size-body-types-sidebar-panel"

import { OrbitsCanvas } from "./-components/orbits-canvas"
import { OrbitPathModelSidebarPortal } from "./-components/orbit-path-model-sidebar-panel"
import { TimeControlsSidebarPortal } from "./-components/time-controls-sidebar-panel"
import { OrbitsSymbolBar } from "./-components/orbits-symbol-bar"
import { OrbitsSelectedBodySidebarContent } from "./-components/orbits-selected-body-sidebar-panel"
import { isOrbitsPageBodySelectable } from "./-orbits-page-select"
import {
  finalizeOrbitsNavigateSearch,
  orbitsSearchToBodyDisplayFilter,
  parseOrbitsRouteSearch,
  serializeOrbitsPageSearch,
  type OrbitsRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/concepts/orbits/")({
  validateSearch: (search: Record<string, unknown>): OrbitsRouteSearch =>
    parseOrbitsRouteSearch(search),
  loader: async () => {
    const [json, sciFiCatalog] = await Promise.all([
      fetchSolarSystemJson(),
      fetchSciFiSizeCatalog(),
    ])
    return {
      json,
      model: withOrbitsAsteroidExtras(
        buildSizePageModel(json, sciFiCatalog),
        json
      ),
    }
  },
  errorComponent: OrbitsRouteError,
  component: SolarSystemOrbitsPage,
})

function OrbitsRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Solar System — Orbits</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function kindFromCanvasId(canvasId: string): SizeBodyKind | null {
  const kind = canvasId.split(":")[0]
  if (kind && (SIZE_BODY_KIND_ORDER as readonly string[]).includes(kind)) {
    return kind as SizeBodyKind
  }
  return null
}

function revealTopicBodies(
  filter: SizeBodyDisplayFilter,
  topic: OrbitsTopicLesson
): SizeBodyDisplayFilter {
  const next = {
    ...filter,
    kindVisibility: { ...filter.kindVisibility },
  }
  let changed = false
  for (const canvasId of topic.focusCanvasIds) {
    const kind = kindFromCanvasId(canvasId)
    if (!kind) continue
    if (next.kindVisibility[kind] !== "visible") {
      next.kindVisibility[kind] = "visible"
      changed = true
    }
  }
  return changed ? next : filter
}

function OrbitsPageLeftSidebarPortal({
  model,
  json,
  selectedBodyId,
  learning,
  activeTopicId,
  onSelectTopic,
  onShowOverview,
  onSelectBody,
}: {
  model: SizePageModel
  json: SolarSystemJson
  selectedBodyId: string | null
  learning: ReturnType<typeof evaluateOrbitsLearning>
  activeTopicId: OrbitsTopicId | null
  onSelectTopic: (topicId: OrbitsTopicId) => void
  onShowOverview: () => void
  onSelectBody: (bodyId: string) => void
}) {
  const { leftSidebarContentMount } = useAppHeaderSlots()
  if (!leftSidebarContentMount) return null
  return createPortal(
    <OrbitsSelectedBodySidebarContent
      model={model}
      json={json}
      selectedBodyId={selectedBodyId}
      learning={learning}
      activeTopicId={activeTopicId}
      onSelectTopic={onSelectTopic}
      onShowOverview={onShowOverview}
      onSelectBody={onSelectBody}
    />,
    leftSidebarContentMount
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

function SolarSystemOrbitsPage() {
  const { model, json } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(
    () => search.body ?? null
  )
  const [bodyDisplayFilter, setBodyDisplayFilter] =
    useState<SizeBodyDisplayFilter>(() =>
      orbitsSearchToBodyDisplayFilter(search)
    )
  const [paused, setPaused] = useState(true)
  const [speedIndex, setSpeedIndex] = useState(DEFAULT_TIME_SPEED_INDEX)
  const [orbitModel, setOrbitModel] = useState<OrbitPathModel>(
    () => search.orbit_model ?? "kepler"
  )
  const [activeTopicId, setActiveTopicId] = useState<OrbitsTopicId | null>(
    () => search.topic ?? null
  )
  const [centerOnBodyId, setCenterOnBodyId] = useState<string | null>(null)
  const [centerOnBodyToken, setCenterOnBodyToken] = useState(0)
  const topicFitKeyRef = useRef<string | null>(null)
  const learning = useMemo(() => evaluateOrbitsLearning(json), [json])

  const simSpeedSecondsPerWallSecond =
    TIME_SPEED_PRESETS[speedIndex]?.simSecondsPerWallSecond ??
    TIME_SPEED_PRESETS[DEFAULT_TIME_SPEED_INDEX]!.simSecondsPerWallSecond

  const calibration = useDisplayCalibration()
  const [calibrationDialogOpen, setCalibrationDialogOpen] = useState(false)
  const [scaleLinked, setScaleLinked] = useState(false)

  const fitWidthPx = useAssumedDistanceFitViewportWidthPx()

  const distanceSizeExtraStops = useMemo(
    () => orbitsScaleExtraStops(fitWidthPx),
    [fitWidthPx]
  )

  const fitOuterPxPerKm = useMemo(
    () => defaultOrbitsDistancePxPerKm(fitWidthPx),
    [fitWidthPx]
  )

  const sizeScale = useCanvasScale({
    pxPerMm: calibration.pxPerMm,
    isCalibrated: calibration.isCalibrated,
    alwaysUseLogRange: true,
    extraStops: distanceSizeExtraStops,
    initialPxPerKm: fitOuterPxPerKm,
  })
  const distanceScale = useCanvasScale({
    pxPerMm: calibration.pxPerMm,
    isCalibrated: calibration.isCalibrated,
    alwaysUseLogRange: true,
    extraStops: distanceSizeExtraStops,
    initialPxPerKm: fitOuterPxPerKm,
  })
  const sizeScaleRef = useRef(sizeScale)
  const distanceScaleRef = useRef(distanceScale)
  const scaleLinkedRef = useRef(scaleLinked)
  const fitWidthPxRef = useRef(fitWidthPx)
  sizeScaleRef.current = sizeScale
  distanceScaleRef.current = distanceScale
  scaleLinkedRef.current = scaleLinked
  fitWidthPxRef.current = fitWidthPx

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

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- sync URL → UI */
    setBodyDisplayFilter(orbitsSearchToBodyDisplayFilter(search))
    setSelectedBodyId(search.body ?? null)
    setOrbitModel(search.orbit_model ?? "kepler")
    setActiveTopicId(search.topic ?? null)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [search])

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
    const partial = serializeOrbitsPageSearch({
      selectedBodyId,
      bodyDisplayFilter,
      debouncedPxPerKmSize: sizeScale.debouncedPxPerKm,
      debouncedPxPerKmDistance: distanceScale.debouncedPxPerKm,
      orbitModel,
      topicId: activeTopicId,
    })
    const nextSearch = finalizeOrbitsNavigateSearch(partial)
    const id = window.setTimeout(() => {
      if (deepEqual(nextSearch, searchRef.current)) return
      void navigate({
        replace: true,
        search: nextSearch,
      })
    }, 400)
    return () => window.clearTimeout(id)
  }, [
    bodyDisplayFilter,
    navigate,
    selectedBodyId,
    sizeScale.debouncedPxPerKm,
    distanceScale.debouncedPxPerKm,
    orbitModel,
    activeTopicId,
  ])

  const onCanvasSelect = useCallback((bodyId: string | null) => {
    setActiveTopicId(null)
    setSelectedBodyId(bodyId)
  }, [])

  const onJump = useCallback((bodyId: string) => {
    setActiveTopicId(null)
    setSelectedBodyId(bodyId)
    setCenterOnBodyId(bodyId)
    setCenterOnBodyToken((token) => token + 1)
  }, [])

  const onSelectTopic = useCallback((topicId: OrbitsTopicId) => {
    setActiveTopicId(topicId)
  }, [])

  const onShowOverview = useCallback(() => {
    setActiveTopicId(null)
    setSelectedBodyId(null)
  }, [])

  const highlightedBodyIds = useMemo(() => {
    const topic = learning.topics.find((item) => item.id === activeTopicId)
    if (!topic) return []
    return topic.focusCanvasIds
  }, [activeTopicId, learning])

  const visibleFromAboveBodies = useMemo(() => {
    const bodiesAll = collectDistanceBodies(model, json)
    return filterSizeCanvasBodiesForDisplay(
      bodiesAll,
      bodyDisplayFilter,
      Math.max(sizeScale.debouncedPxPerKm, Number.EPSILON),
      0
    ).map((body) => ({ name: body.row.name, kind: body.kind }))
  }, [bodyDisplayFilter, json, model, sizeScale.debouncedPxPerKm])

  useEffect(() => {
    if (!activeTopicId) {
      topicFitKeyRef.current = null
      return
    }
    const topic = learning.topics.find((item) => item.id === activeTopicId)
    /* eslint-disable react-hooks/set-state-in-effect -- topic opens a body, filter, and view */
    if (!topic) {
      setActiveTopicId(null)
      return
    }
    if (topic.viewHint.kepler) setOrbitModel("kepler")
    setBodyDisplayFilter((prev) => revealTopicBodies(prev, topic))
    const fitKey = topic.id
    if (topicFitKeyRef.current !== fitKey) {
      topicFitKeyRef.current = fitKey
      let pxPerKm = 0
      if (topic.viewHint.fitSedna) {
        const sedna = sednaOrbitLessonBody(json)
        if (sedna) {
          pxPerKm = pxPerKmForFitPolarRadius(
            sedna.aphelionKm,
            fitWidthPxRef.current
          )
        }
      } else if (topic.viewHint.fitOuter) {
        pxPerKm = defaultOrbitsDistancePxPerKm(fitWidthPxRef.current)
      }
      if (pxPerKm > 0) {
        const distance = distanceScaleRef.current
        distance.setSliderValue(pxPerKmToSliderValue(pxPerKm, distance.range))
        if (scaleLinkedRef.current) {
          const size = sizeScaleRef.current
          size.setSliderValue(pxPerKmToSliderValue(pxPerKm, size.range))
        }
      }
    }
    setSelectedBodyId(topic.primaryCanvasId)
    setCenterOnBodyId(topic.primaryCanvasId)
    setCenterOnBodyToken((token) => token + 1)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [activeTopicId, json, learning])

  useEffect(() => {
    if (activeTopicId) return
    if (
      !selectedBodyId ||
      isOrbitsPageBodySelectable(
        model,
        json,
        bodyDisplayFilter,
        selectedBodyId,
        sizeScale.debouncedPxPerKm,
        distanceScale.debouncedPxPerKm
      )
    ) {
      return
    }
    let active = true
    queueMicrotask(() => {
      if (active) setSelectedBodyId(null)
    })
    return () => {
      active = false
    }
  }, [
    model,
    json,
    bodyDisplayFilter,
    selectedBodyId,
    sizeScale.debouncedPxPerKm,
    distanceScale.debouncedPxPerKm,
    activeTopicId,
  ])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative isolate min-h-[calc(100svh-var(--app-header-h))] w-full">
        <PageExportHeaderButton
          target={orbitsPageExportTarget({
            playing: !paused,
            body: selectedBodyId ?? undefined,
          })}
        />
        <FromAboveSideViewNote
          bodies={visibleFromAboveBodies}
          className="pointer-events-none absolute top-[calc(var(--app-header-h)+0.75rem)] left-1/2 z-20 w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 rounded-xl border border-white/15 bg-[#020617]/90 px-3 py-2 text-center text-slate-100"
        />
        <OrbitsCanvas
          model={model}
          json={json}
          onBodySelect={onCanvasSelect}
          selectedBodyId={selectedBodyId}
          highlightedBodyIds={highlightedBodyIds}
          bodyDisplayFilter={bodyDisplayFilter}
          pxPerKmSize={
            pinchLive ? sizeScale.pxPerKm : sizeScale.debouncedPxPerKm
          }
          pxPerKmDistance={
            pinchLive ? distanceScale.pxPerKm : distanceScale.debouncedPxPerKm
          }
          orbitModel={orbitModel}
          paused={paused}
          simSpeedSecondsPerWallSecond={simSpeedSecondsPerWallSecond}
          centerOnBodyId={centerOnBodyId}
          centerOnBodyToken={centerOnBodyToken}
          onPinchZoomStart={onPinchZoomStart}
          onPinchZoomTo={onPinchZoomTo}
          onPinchZoomEnd={onPinchZoomEnd}
        />

        <CanvasBottomHudStack aria-label="Jump to a major body by symbol">
          <OrbitsSymbolBar
            model={model}
            json={json}
            bodyDisplayFilter={bodyDisplayFilter}
            pxPerKmSize={sizeScale.debouncedPxPerKm}
            pxPerKmDistance={distanceScale.debouncedPxPerKm}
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

        <SizePageBodyTypesSidebarPortal
          model={model}
          bodyDisplayFilter={bodyDisplayFilter}
          setBodyDisplayFilter={setBodyDisplayFilter}
          pxPerKm={sizeScale.debouncedPxPerKm}
          selectedBodyId={selectedBodyId}
          onSelectBody={onJump}
        />

        <OrbitPathModelSidebarPortal
          orbitModel={orbitModel}
          onOrbitModelChange={setOrbitModel}
        />

        <TimeControlsSidebarPortal
          paused={paused}
          onPausedChange={setPaused}
          speedIndex={speedIndex}
          onSpeedIndexChange={setSpeedIndex}
        />

        <OrbitsPageLeftSidebarPortal
          model={model}
          json={json}
          selectedBodyId={selectedBodyId}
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
