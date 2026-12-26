import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { CanvasBottomHudStack } from "@/components/solar-system/body-symbol-bar-shell"
import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { distancePageExportTarget } from "@/lib/export/page-export-target"
import { ScaleControlSidebarPortal } from "@/components/scale/scale-control-sidebar-panel"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  useCanvasScale,
  useSyncCanvasScaleFromSearchZoom,
} from "@/hooks/use-canvas-scale"
import { useDisplayCalibration } from "@/hooks/use-display-calibration"
import {
  DISTANCE_FIT_ORBIT_PX_OPTIONS,
  pxPerKmForFitDistance,
  useDistanceGutterWidthPx,
} from "@/hooks/use-distance-scale"
import {
  pxPerKmToSliderValue,
  sliderValueForPinchFactor,
  sliderValueToPxPerKm,
  stepSnapStopSliderValue,
  type ScaleSliderStop,
} from "@/lib/solar-system/scale/scale-presets"
import { computeOrbitRangeFitView } from "@/lib/solar-system/distance/orbit-overlay-scale"

import { createDistanceCameraKmStore } from "@/lib/solar-system/distance/distance-camera-km"
import {
  findDistanceRegionByCanvasId,
  isDistanceRegionCanvasId,
  OORT_CLOUD_REGION,
} from "@/lib/solar-system/distance-regions"
import {
  ensureBodyVisibleInFilter,
  filterSizeCanvasBodiesForDisplay,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import type {
  DistanceCameraCommand,
  DistanceCameraRequest,
} from "@/lib/solar-system/distance/distance-camera"
import {
  bodyWorldKm,
  computeBodyDistanceMeasure,
  parentKmByCatalogId,
} from "@/lib/solar-system/distance/distance-measure"
import {
  DEFAULT_TRAVEL_PRESET_ID,
  findTravelSpeedPreset,
  lightSpeedMultiplierFromPreset,
} from "@/lib/solar-system/distance/light-speed"
import {
  collectAutoPauseStops,
  TRAVEL_AUTO_PAUSE_OFF,
  travelAutoPauseApproachKm,
  travelAutoPauseLeadKm,
  type TravelAutoPauseConfig,
  type TravelAutoPauseStop,
} from "@/lib/solar-system/distance/travel-auto-pause"

import {
  buildSizePageModel,
  collectDistanceBodies,
  fetchSciFiSizeCatalog,
  fetchSolarSystemJson,
  findDistanceBodyDetail,
  KM_PER_AU,
  type SolarSystemJson,
  type SizePageModel,
} from "./-data"
import { isDistancePageBodySelectable } from "./-distance-page-select"
import type { DistanceUnitOrAll } from "@/lib/solar-system/distance/distance-units"

import { DistanceCanvas } from "./-components/distance-canvas"
import { DistanceStorySidebarPortal } from "./-components/distance-story-sidebar-panel"
import { DistanceMeasureSidebarPortal } from "./-components/distance-measure-sidebar-panel"
import {
  DistanceMinimapScrubber,
  type DistanceMinimapMarker,
} from "./-components/distance-minimap-scrubber"
import { LightSpeedBanner } from "./-components/light-speed-banner"
import { DistanceNeighborArrows } from "./-components/distance-neighbor-arrows"
import { LightSpeedEtaReadout } from "./-components/light-speed-eta-readout"
import { LightSpeedMultiplierControl } from "./-components/light-speed-multiplier-control"
import { LightSpeedSidebarPortal } from "./-components/light-speed-sidebar-panel"
import { OrbitToolSidebarPortal } from "./-components/orbit-tool-sidebar-panel"
import { DistanceSymbolBar } from "./-components/distance-symbol-bar"
import { DistanceTraveledReadout } from "./-components/distance-traveled-readout"
import {
  DistanceSelectedBodySidebarContent,
  DistanceSelectedBodySidebarFooter,
  type OrbitRangeGuide,
} from "./-components/distance-selected-body-sidebar-panel"
import { SizePageBodyTypesSidebarPortal } from "../size/-components/size-body-types-sidebar-panel"
import {
  distanceSearchToBodyDisplayFilter,
  finalizeNavigateSearch,
  parseDistanceRouteSearch,
  serializeDistancePageSearch,
  type DistanceRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/solar-system/distance/")({
  validateSearch: (search: Record<string, unknown>): DistanceRouteSearch =>
    parseDistanceRouteSearch(search),
  loader: async () => {
    const [json, sciFiCatalog] = await Promise.all([
      fetchSolarSystemJson(),
      fetchSciFiSizeCatalog(),
    ])
    return { json, model: buildSizePageModel(json, sciFiCatalog) }
  },
  errorComponent: DistanceRouteError,
  component: SolarSystemDistancePage,
})

function DistanceRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Solar System — Distance</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function DistancePageLeftSidebarPortal({
  model,
  json,
  selectedBodyId,
  pxPerKmSize,
  pxPerKmDistance,
  pxPerMm,
  isCalibrated,
  onOpenCalibration,
  onSelectBody,
  isRegion,
  orbitOn,
  orbitDisabled,
  onCenter,
  onFit,
  fitFromSunOn,
  fitDisabled,
  onToggleOrbit,
  onMeasure,
  orbitGuide,
}: {
  model: SizePageModel
  json: SolarSystemJson
  selectedBodyId: string | null
  pxPerKmSize: number
  pxPerKmDistance: number
  pxPerMm: number
  isCalibrated: boolean
  onOpenCalibration: () => void
  onSelectBody: (bodyId: string) => void
  isRegion: boolean
  orbitOn: boolean
  orbitDisabled: boolean
  onCenter: () => void
  onFit: () => void
  fitFromSunOn: boolean
  fitDisabled: boolean
  onToggleOrbit: () => void
  onMeasure: () => void
  orbitGuide: OrbitRangeGuide | null
}) {
  const { leftSidebarContentMount, leftSidebarFooterMount } =
    useAppHeaderSlots()
  if (!leftSidebarContentMount) return null
  return (
    <>
      {createPortal(
        <DistanceSelectedBodySidebarContent
          model={model}
          json={json}
          selectedBodyId={selectedBodyId}
          pxPerKmSize={pxPerKmSize}
          pxPerKmDistance={pxPerKmDistance}
          pxPerMm={pxPerMm}
          isCalibrated={isCalibrated}
          onOpenCalibration={onOpenCalibration}
          onSelectBody={onSelectBody}
          orbitGuide={orbitGuide}
        />,
        leftSidebarContentMount
      )}
      {leftSidebarFooterMount
        ? createPortal(
            <DistanceSelectedBodySidebarFooter
              selectedBodyId={selectedBodyId}
              isRegion={isRegion}
              orbitOn={orbitOn}
              orbitDisabled={orbitDisabled}
              onCenter={onCenter}
              onFit={onFit}
              fitFromSunOn={fitFromSunOn}
              fitDisabled={fitDisabled}
              onToggleOrbit={onToggleOrbit}
              onMeasure={onMeasure}
            />,
            leftSidebarFooterMount
          )
        : null}
    </>
  )
}

type ScaleSnapshot = {
  sizePxPerKm: number
  distancePxPerKm: number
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

function SolarSystemDistancePage() {
  const { model, json } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const distanceBodies = useMemo(
    () => collectDistanceBodies(model, json),
    [model, json]
  )

  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(
    () => search.body ?? null
  )
  const [bodyDisplayFilter, setBodyDisplayFilter] =
    useState<SizeBodyDisplayFilter>(() =>
      distanceSearchToBodyDisplayFilter(search)
    )
  const [orbitOn, setOrbitOn] = useState(() => search.orbit === true)
  const [fitFromSunOn, setFitFromSunOn] = useState(false)
  const fitFromSunPriorRef = useRef<ScaleSnapshot | null>(null)
  const [orbitZoomPriorScale, setOrbitZoomPriorScale] =
    useState<ScaleSnapshot | null>(null)
  const cameraKmStoreRef = useRef<ReturnType<
    typeof createDistanceCameraKmStore
  > | null>(null)
  if (cameraKmStoreRef.current == null) {
    cameraKmStoreRef.current = createDistanceCameraKmStore()
  }
  const cameraKmStore = cameraKmStoreRef.current
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnitOrAll>("au")
  const [travelOn, setTravelOn] = useState(false)
  const [travelPaused, setTravelPaused] = useState(false)
  useEffect(() => {
    cameraKmStore.setTraveling(travelOn && !travelPaused)
    return () => {
      cameraKmStore.setTraveling(false)
    }
  }, [cameraKmStore, travelOn, travelPaused])
  const [travelPresetId, setTravelPresetId] = useState(DEFAULT_TRAVEL_PRESET_ID)
  const [autoPauseConfig, setAutoPauseConfig] = useState<TravelAutoPauseConfig>(
    TRAVEL_AUTO_PAUSE_OFF
  )
  const [autoPausedBodyName, setAutoPausedBodyName] = useState<string | null>(
    null
  )
  const [autoPausedStopId, setAutoPausedStopId] = useState<string | null>(null)
  const [pausedStoryId, setPausedStoryId] = useState<string | null>(null)
  const [storyOn, setStoryOn] = useState(() => search.story !== false)
  const clearAutoPauseBanner = useCallback(() => {
    setAutoPausedBodyName(null)
    setAutoPausedStopId(null)
    setPausedStoryId(null)
  }, [])
  const [measureBodyAId, setMeasureBodyAId] = useState<string | null>(null)
  const [measureBodyBId, setMeasureBodyBId] = useState<string | null>(null)
  const [measureArmed, setMeasureArmed] = useState(false)
  const [cameraCommand, setCameraCommand] =
    useState<DistanceCameraCommand | null>(null)
  const priorDistanceUnitRef = useRef<DistanceUnitOrAll | null>(null)
  const cameraCommandTokenRef = useRef(0)

  const calibration = useDisplayCalibration()
  const [calibrationDialogOpen, setCalibrationDialogOpen] = useState(false)
  const [scaleLinked, setScaleLinked] = useState(true)

  const fitWidthPx = useDistanceGutterWidthPx()

  const distanceSizeExtraStops = useMemo(() => {
    const w = fitWidthPx
    return [
      {
        key: "fit_mercury",
        label: "Fit Mercury",
        pxPerKm: pxPerKmForFitDistance(
          0.387098 * KM_PER_AU,
          w,
          DISTANCE_FIT_ORBIT_PX_OPTIONS
        ),
      },
      {
        key: "fit_mars",
        label: "Fit Mars",
        pxPerKm: pxPerKmForFitDistance(
          1.523679 * KM_PER_AU,
          w,
          DISTANCE_FIT_ORBIT_PX_OPTIONS
        ),
      },
      {
        key: "fit_jupiter",
        label: "Fit Jupiter",
        pxPerKm: pxPerKmForFitDistance(
          5.2026 * KM_PER_AU,
          w,
          DISTANCE_FIT_ORBIT_PX_OPTIONS
        ),
      },
      {
        key: "fit_neptune",
        label: "Fit Neptune",
        pxPerKm: pxPerKmForFitDistance(
          30.07 * KM_PER_AU,
          w,
          DISTANCE_FIT_ORBIT_PX_OPTIONS
        ),
      },
    ] as const
  }, [fitWidthPx])

  const fitMarsPxPerKm = useMemo(
    () =>
      pxPerKmForFitDistance(
        1.523679 * KM_PER_AU,
        fitWidthPx,
        DISTANCE_FIT_ORBIT_PX_OPTIONS
      ),
    [fitWidthPx]
  )

  const sizeScale = useCanvasScale({
    pxPerMm: calibration.pxPerMm,
    isCalibrated: calibration.isCalibrated,
    alwaysUseLogRange: true,
    extraStops: distanceSizeExtraStops,
    initialPxPerKm: fitMarsPxPerKm,
  })
  const distanceScale = useCanvasScale({
    pxPerMm: calibration.pxPerMm,
    isCalibrated: calibration.isCalibrated,
    alwaysUseLogRange: true,
    extraStops: distanceSizeExtraStops,
    initialPxPerKm: fitMarsPxPerKm,
  })

  const clearGuidedScaleModes = useCallback(() => {
    setFitFromSunOn(false)
    fitFromSunPriorRef.current = null
    setOrbitZoomPriorScale(null)
  }, [])

  const restoreScaleSnapshot = useCallback(
    (snap: ScaleSnapshot) => {
      const sizePx = Math.min(
        sizeScale.range.maxPxPerKm,
        Math.max(sizeScale.range.minPxPerKm, snap.sizePxPerKm)
      )
      const distancePx = Math.min(
        distanceScale.range.maxPxPerKm,
        Math.max(distanceScale.range.minPxPerKm, snap.distancePxPerKm)
      )
      sizeScale.setSliderValue(pxPerKmToSliderValue(sizePx, sizeScale.range))
      distanceScale.setSliderValue(
        pxPerKmToSliderValue(distancePx, distanceScale.range)
      )
    },
    [distanceScale, sizeScale]
  )

  const handleScaleLinkedChange = useCallback(
    (nextLinked: boolean) => {
      clearGuidedScaleModes()
      setScaleLinked(nextLinked)
      if (!nextLinked) return
      sizeScale.setSliderValue(
        pxPerKmToSliderValue(distanceScale.pxPerKm, sizeScale.range)
      )
    },
    [clearGuidedScaleModes, distanceScale.pxPerKm, sizeScale]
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

  const handleManualSizeSliderChange = useCallback(
    (value: number) => {
      clearGuidedScaleModes()
      setSizeSliderValue(value)
    },
    [clearGuidedScaleModes, setSizeSliderValue]
  )

  const handleManualDistanceSliderChange = useCallback(
    (value: number) => {
      clearGuidedScaleModes()
      setDistanceSliderValue(value)
    },
    [clearGuidedScaleModes, setDistanceSliderValue]
  )

  const cycleSizeScale = useCallback(() => {
    clearGuidedScaleModes()
    if (!scaleLinked) {
      sizeScale.cycleMode()
      return
    }
    const next = nextScaleStopSliderValue(
      sizeScale.sliderValue,
      sizeScale.snapStops
    )
    if (next != null) setSizeSliderValue(next)
  }, [clearGuidedScaleModes, scaleLinked, setSizeSliderValue, sizeScale])

  const cycleDistanceScale = useCallback(() => {
    clearGuidedScaleModes()
    if (!scaleLinked) {
      distanceScale.cycleMode()
      return
    }
    const next = nextScaleStopSliderValue(
      distanceScale.sliderValue,
      distanceScale.snapStops
    )
    if (next != null) setDistanceSliderValue(next)
  }, [
    clearGuidedScaleModes,
    distanceScale,
    scaleLinked,
    setDistanceSliderValue,
  ])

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
      if (Math.abs(factor - 1) > 1e-4) clearGuidedScaleModes()
      setDistanceSliderValue(
        sliderValueForPinchFactor(
          pinchStartPxRef.current,
          factor,
          distanceScale.range
        )
      )
    },
    [clearGuidedScaleModes, distanceScale.range, setDistanceSliderValue]
  )

  const onPinchZoomEnd = useCallback(() => {
    pinchingRef.current = false
  }, [])

  const onWheelZoomStep = useCallback(
    (direction: 1 | -1) => {
      clearGuidedScaleModes()
      setDistanceSliderValue(
        stepSnapStopSliderValue(
          distanceScale.sliderValue,
          distanceScale.snapStops,
          direction
        )
      )
    },
    [
      clearGuidedScaleModes,
      distanceScale.sliderValue,
      distanceScale.snapStops,
      setDistanceSliderValue,
    ]
  )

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
    /* Router search is external input (link, back/forward). */
    /* eslint-disable react-hooks/set-state-in-effect -- sync URL → UI */
    setBodyDisplayFilter(distanceSearchToBodyDisplayFilter(search))
    setSelectedBodyId(search.body ?? null)
    setOrbitOn(search.orbit === true)
    setStoryOn(search.story !== false)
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
    const partial = serializeDistancePageSearch({
      selectedBodyId,
      bodyDisplayFilter,
      debouncedPxPerKmSize: sizeScale.debouncedPxPerKm,
      debouncedPxPerKmDistance: distanceScale.debouncedPxPerKm,
      orbitOn,
      storyOn,
    })
    const nextSearch = finalizeNavigateSearch(partial)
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
    orbitOn,
    storyOn,
  ])

  const orbitSidebarProps = useMemo(() => {
    const distanceRegion = findDistanceRegionByCanvasId(selectedBodyId)
    const distanceRegionLabel = distanceRegion?.label ?? null
    const detail = findDistanceBodyDetail(model, json, selectedBodyId)
    const selectedBodyKind = detail?.kind ?? null
    const hasOrbitData =
      detail != null &&
      detail.kind !== "star" &&
      detail.perihelionKm != null &&
      detail.aphelionKm != null &&
      Number.isFinite(detail.perihelionKm) &&
      Number.isFinite(detail.aphelionKm) &&
      detail.perihelionKm >= 0 &&
      detail.aphelionKm >= 0
    return { selectedBodyKind, hasOrbitData, distanceRegionLabel }
  }, [model, json, selectedBodyId])

  const issueCameraCommand = useCallback(
    (command: DistanceCameraRequest) => {
      clearAutoPauseBanner()
      cameraCommandTokenRef.current += 1
      setCameraCommand({ ...command, token: cameraCommandTokenRef.current })
    },
    [clearAutoPauseBanner]
  )

  const revealBody = useCallback(
    (bodyId: string) => {
      const body = distanceBodies.find((item) => item.canvasId === bodyId)
      if (!body) return
      setBodyDisplayFilter((filter) =>
        ensureBodyVisibleInFilter(filter, body, distanceBodies)
      )
    },
    [distanceBodies]
  )

  const focusBody = useCallback(
    (bodyId: string, behavior: "smooth" | "instant" = "smooth") => {
      clearAutoPauseBanner()
      revealBody(bodyId)
      setSelectedBodyId(bodyId)
      const region = findDistanceRegionByCanvasId(bodyId)
      if (region) {
        issueCameraCommand({
          type: "center",
          km: (region.innerKm + region.outerKm) / 2,
          behavior,
        })
        return
      }
      const body = distanceBodies.find((item) => item.canvasId === bodyId)
      if (!body) return
      const km = bodyWorldKm(body, parentKmByCatalogId(distanceBodies))
      if (km == null) return
      issueCameraCommand({ type: "center", km, behavior })
    },
    [clearAutoPauseBanner, distanceBodies, issueCameraCommand, revealBody]
  )

  const lastUrlBodyRef = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    const body = search.body ?? null
    const prev = lastUrlBodyRef.current
    lastUrlBodyRef.current = body
    if (prev === undefined) {
      if (body) focusBody(body, "instant")
      return
    }
    if (body && body !== prev && body !== selectedBodyId) {
      focusBody(body, "instant")
    }
  }, [focusBody, search.body, selectedBodyId])

  const setTravelPausedFromUser = useCallback(
    (paused: boolean) => {
      setTravelPaused(paused)
      if (!paused) clearAutoPauseBanner()
    },
    [clearAutoPauseBanner]
  )

  const turnTravelOff = useCallback(() => {
    setTravelOn(false)
    setTravelPaused(false)
    clearAutoPauseBanner()
    const saved = priorDistanceUnitRef.current
    priorDistanceUnitRef.current = null
    if (saved != null) setDistanceUnit(saved)
  }, [clearAutoPauseBanner])

  const turnTravelOn = useCallback(() => {
    setDistanceUnit((current) => {
      priorDistanceUnitRef.current = current
      return "ltime"
    })
    setTravelPaused(false)
    setTravelOn(true)
  }, [])

  const onTravelSidebarChange = useCallback(
    (next: boolean) => {
      if (next) turnTravelOn()
      else turnTravelOff()
    },
    [turnTravelOff, turnTravelOn]
  )

  const selectionForScaleRef = useRef(selectedBodyId)
  useEffect(() => {
    if (selectionForScaleRef.current === selectedBodyId) return
    selectionForScaleRef.current = selectedBodyId
    setFitFromSunOn(false)
    fitFromSunPriorRef.current = null
    setOrbitZoomPriorScale(null)
  }, [selectedBodyId])

  const fitTargetKm = useMemo(() => {
    if (!selectedBodyId) return null
    const region = findDistanceRegionByCanvasId(selectedBodyId)
    if (region) return region.outerKm
    const body = distanceBodies.find((item) => item.canvasId === selectedBodyId)
    if (!body) return null
    return bodyWorldKm(body, parentKmByCatalogId(distanceBodies))
  }, [distanceBodies, selectedBodyId])

  const fitDisabled = !(fitTargetKm != null && fitTargetKm > 0)

  const currentScaleSnapshot = useCallback(
    (): ScaleSnapshot => ({
      sizePxPerKm: sizeScale.pxPerKm,
      distancePxPerKm: distanceScale.pxPerKm,
    }),
    [distanceScale.pxPerKm, sizeScale.pxPerKm]
  )

  const fitSunToSelection = useCallback(() => {
    if (fitFromSunOn) {
      const prior = fitFromSunPriorRef.current
      fitFromSunPriorRef.current = null
      setFitFromSunOn(false)
      if (prior) restoreScaleSnapshot(prior)
      return
    }
    if (!(fitTargetKm != null && fitTargetKm > 0)) return
    fitFromSunPriorRef.current = orbitZoomPriorScale ?? currentScaleSnapshot()
    setOrbitZoomPriorScale(null)
    setFitFromSunOn(true)
    const px = pxPerKmForFitDistance(
      fitTargetKm,
      fitWidthPx,
      DISTANCE_FIT_ORBIT_PX_OPTIONS
    )
    setDistanceSliderValue(pxPerKmToSliderValue(px, distanceScale.range))
    issueCameraCommand({ type: "home", behavior: "instant", followScale: true })
  }, [
    currentScaleSnapshot,
    distanceScale.range,
    fitFromSunOn,
    fitTargetKm,
    fitWidthPx,
    issueCameraCommand,
    orbitZoomPriorScale,
    restoreScaleSnapshot,
    setDistanceSliderValue,
  ])

  const orbitFitView = useMemo(() => {
    if (!orbitSidebarProps.hasOrbitData || !selectedBodyId) return null
    const detail = findDistanceBodyDetail(model, json, selectedBodyId)
    if (
      !detail ||
      detail.perihelionKm == null ||
      detail.aphelionKm == null ||
      !Number.isFinite(detail.perihelionKm) ||
      !Number.isFinite(detail.aphelionKm)
    ) {
      return null
    }
    const body = distanceBodies.find((item) => item.canvasId === selectedBodyId)
    let parentWorld = 0
    if (body?.kind === "moon" && body.parentPlanetId) {
      const parentKm = parentKmByCatalogId(distanceBodies).get(
        body.parentPlanetId
      )
      if (parentKm == null || !Number.isFinite(parentKm)) return null
      parentWorld = parentKm
    }
    return computeOrbitRangeFitView({
      parentWorldKm: parentWorld,
      periKm: detail.perihelionKm,
      apoKm: detail.aphelionKm,
      fitWidthPx,
      minPxPerKm: distanceScale.range.minPxPerKm,
      maxPxPerKm: distanceScale.range.maxPxPerKm,
    })
  }, [
    distanceBodies,
    distanceScale.range.maxPxPerKm,
    distanceScale.range.minPxPerKm,
    fitWidthPx,
    json,
    model,
    orbitSidebarProps.hasOrbitData,
    selectedBodyId,
  ])

  const handleOrbitOnChange = useCallback(
    (next: boolean) => {
      if (!next && orbitZoomPriorScale) {
        restoreScaleSnapshot(orbitZoomPriorScale)
        setOrbitZoomPriorScale(null)
      }
      setOrbitOn(next)
    },
    [orbitZoomPriorScale, restoreScaleSnapshot]
  )

  const zoomToOrbitRange = useCallback(() => {
    if (!orbitFitView) return
    if (!orbitZoomPriorScale) {
      setOrbitZoomPriorScale(
        fitFromSunPriorRef.current ?? currentScaleSnapshot()
      )
    }
    fitFromSunPriorRef.current = null
    setFitFromSunOn(false)
    setOrbitOn(true)
    setDistanceSliderValue(
      pxPerKmToSliderValue(orbitFitView.pxPerKm, distanceScale.range)
    )
    issueCameraCommand({
      type: "center",
      km: orbitFitView.centerKm,
      behavior: "instant",
    })
  }, [
    currentScaleSnapshot,
    distanceScale.range,
    issueCameraCommand,
    orbitFitView,
    orbitZoomPriorScale,
    setDistanceSliderValue,
  ])

  const resetOrbitZoomScale = useCallback(() => {
    if (!orbitZoomPriorScale) return
    restoreScaleSnapshot(orbitZoomPriorScale)
    setOrbitZoomPriorScale(null)
  }, [orbitZoomPriorScale, restoreScaleSnapshot])

  const clearMeasure = useCallback(() => {
    setMeasureArmed(false)
    setMeasureBodyAId(null)
    setMeasureBodyBId(null)
  }, [])

  const measure = useMemo(() => {
    if (!measureBodyAId || !measureBodyBId) return null
    const bodyA = distanceBodies.find(
      (body) => body.canvasId === measureBodyAId
    )
    const bodyB = distanceBodies.find(
      (body) => body.canvasId === measureBodyBId
    )
    if (!bodyA || !bodyB) return null
    return computeBodyDistanceMeasure(bodyA, bodyB, distanceBodies)
  }, [distanceBodies, measureBodyAId, measureBodyBId])

  const measureSpan = useMemo(() => {
    if (!measure) return null
    const earths =
      measure.earthsAcross >= 100
        ? Math.round(measure.earthsAcross).toLocaleString("en-US")
        : measure.earthsAcross.toLocaleString("en-US", {
            maximumFractionDigits: measure.earthsAcross >= 10 ? 1 : 2,
          })
    return {
      leftKm: measure.leftKm,
      rightKm: measure.rightKm,
      label: `${measure.lightTimeLabel} · ${earths} Earths`,
    }
  }, [measure])

  const onMeasurePick = useCallback(
    (bodyId: string | null) => {
      setMeasureArmed(false)
      if (!bodyId || isDistanceRegionCanvasId(bodyId)) return
      setMeasureBodyBId(bodyId)
      clearAutoPauseBanner()
      setSelectedBodyId(bodyId)
    },
    [clearAutoPauseBanner]
  )

  const selectBodyFromMap = useCallback(
    (bodyId: string | null) => {
      clearAutoPauseBanner()
      if (bodyId) revealBody(bodyId)
      setSelectedBodyId(bodyId)
    },
    [clearAutoPauseBanner, revealBody]
  )

  const autoPauseStops = useMemo(() => {
    const lightMultiple = travelOn
      ? lightSpeedMultiplierFromPreset(findTravelSpeedPreset(travelPresetId))
      : null
    return collectAutoPauseStops(distanceBodies, autoPauseConfig, lightMultiple)
  }, [autoPauseConfig, distanceBodies, travelOn, travelPresetId])

  const handleTravelAutoPause = useCallback(
    (stop: TravelAutoPauseStop) => {
      setTravelPaused(true)
      setAutoPausedStopId(stop.canvasId)
      if (stop.kind === "story") {
        setAutoPausedBodyName(null)
        setPausedStoryId(stop.canvasId)
        return
      }
      setPausedStoryId(null)
      setAutoPausedBodyName(stop.name)
      revealBody(stop.canvasId)
      setSelectedBodyId(stop.canvasId)
    },
    [revealBody]
  )

  const focusSymbolBarBody = useCallback(
    (bodyId: string) => {
      const region = findDistanceRegionByCanvasId(bodyId)
      if (!travelOn || region) {
        focusBody(bodyId)
        return
      }
      const body = distanceBodies.find((item) => item.canvasId === bodyId)
      if (!body) {
        focusBody(bodyId)
        return
      }
      const worldKm = bodyWorldKm(body, parentKmByCatalogId(distanceBodies))
      if (worldKm == null) {
        focusBody(bodyId)
        return
      }
      const leadKm = travelAutoPauseLeadKm({
        diameterKm: body.row.diameterKm,
        pxPerKmSize: sizeScale.debouncedPxPerKm,
        pxPerKmDistance: distanceScale.debouncedPxPerKm,
        frontInsetPx: findTravelSpeedPreset(travelPresetId).craft.frontInsetPx,
      })
      issueCameraCommand({
        type: "center",
        km: travelAutoPauseApproachKm(worldKm, leadKm),
        behavior: "smooth",
        approachStopId: body.canvasId,
      })
      handleTravelAutoPause({
        canvasId: body.canvasId,
        name: body.row.name,
        kind: body.kind,
        worldKm,
        diameterKm: body.row.diameterKm,
      })
    },
    [
      distanceBodies,
      distanceScale.debouncedPxPerKm,
      focusBody,
      handleTravelAutoPause,
      issueCameraCommand,
      sizeScale.debouncedPxPerKm,
      travelOn,
      travelPresetId,
    ]
  )

  const onAutoPauseConfigChange = useCallback((next: TravelAutoPauseConfig) => {
    setAutoPauseConfig(next)
    if (next.story) setStoryOn(true)
  }, [])

  const fitMeasureSpan = useCallback(() => {
    if (!measure || !(measure.gapKm > 0)) return
    clearGuidedScaleModes()
    const px = pxPerKmForFitDistance(
      measure.gapKm,
      fitWidthPx,
      DISTANCE_FIT_ORBIT_PX_OPTIONS
    )
    setDistanceSliderValue(pxPerKmToSliderValue(px, distanceScale.range))
    issueCameraCommand({
      type: "center",
      km: (measure.leftKm + measure.rightKm) / 2,
      behavior: "instant",
    })
  }, [
    clearGuidedScaleModes,
    distanceScale.range,
    fitWidthPx,
    issueCameraCommand,
    measure,
    setDistanceSliderValue,
  ])

  const minimapMarkers = useMemo(() => {
    const shortName: Record<string, string> = {
      Mercury: "Mer",
      Venus: "Ven",
      Jupiter: "Jup",
      Saturn: "Sat",
      Uranus: "Ura",
      Neptune: "Nep",
    }
    const markers: DistanceMinimapMarker[] = []
    for (const body of distanceBodies) {
      if (body.kind === "star" && body.row.name === "Sun") {
        markers.push({
          canvasId: body.canvasId,
          name: "Sun",
          shortLabel: "Sun",
          km: 0,
        })
        continue
      }
      if (body.kind !== "planet" || !Number.isFinite(body.distanceFromSunKm)) {
        continue
      }
      markers.push({
        canvasId: body.canvasId,
        name: body.row.name,
        shortLabel: shortName[body.row.name] ?? body.row.name,
        km: body.distanceFromSunKm,
      })
    }
    markers.push({
      canvasId: OORT_CLOUD_REGION.canvasId,
      name: OORT_CLOUD_REGION.label,
      shortLabel: "Oort",
      km: OORT_CLOUD_REGION.innerKm,
    })
    markers.sort((a, b) => a.km - b.km)
    return markers
  }, [distanceBodies])

  const travelPreset = findTravelSpeedPreset(travelPresetId)

  const selectedReadout = useMemo(() => {
    if (!selectedBodyId || travelOn) return null
    const region = findDistanceRegionByCanvasId(selectedBodyId)
    if (region) {
      return {
        name: region.label,
        km: (region.innerKm + region.outerKm) / 2,
      }
    }
    const body = distanceBodies.find((item) => item.canvasId === selectedBodyId)
    if (!body) return null
    const km = bodyWorldKm(body, parentKmByCatalogId(distanceBodies))
    if (km == null) return null
    return { name: body.row.name, km }
  }, [distanceBodies, selectedBodyId, travelOn])

  const measureBanner = measureArmed
    ? {
        text: "Tap a body on the map to set the second point.",
        actionLabel: "Cancel",
        onAction: () => setMeasureArmed(false),
      }
    : measure
      ? {
          text: `${measure.bodyAName} to ${measure.bodyBName}: ${measure.lightTimeLabel}.`,
          actionLabel: "Clear",
          onAction: clearMeasure,
        }
      : null

  useEffect(() => {
    if (
      !selectedBodyId ||
      isDistancePageBodySelectable(
        model,
        json,
        bodyDisplayFilter,
        selectedBodyId,
        sizeScale.debouncedPxPerKm,
        distanceScale.debouncedPxPerKm,
        0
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
  ])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement) {
        const tag = target.tagName
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return
        }
      }
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        const visible = (
          filterSizeCanvasBodiesForDisplay(
            distanceBodies,
            bodyDisplayFilter,
            sizeScale.debouncedPxPerKm,
            0
          ) as typeof distanceBodies
        )
          .map((body) => ({
            id: body.canvasId,
            km: bodyWorldKm(body, parentKmByCatalogId(distanceBodies)),
          }))
          .filter((body): body is { id: string; km: number } => body.km != null)
          .sort((a, b) => a.km - b.km)
        if (visible.length === 0) return
        event.preventDefault()
        const index = visible.findIndex((body) => body.id === selectedBodyId)
        const delta = event.key === "ArrowRight" ? 1 : -1
        const next =
          visible[
            (index < 0
              ? delta > 0
                ? 0
                : visible.length - 1
              : index + delta + visible.length) % visible.length
          ]
        if (next) focusBody(next.id)
        return
      }
      if (event.key === "+" || event.key === "=") {
        event.preventDefault()
        onWheelZoomStep(1)
        return
      }
      if (event.key === "-" || event.key === "_") {
        event.preventDefault()
        onWheelZoomStep(-1)
        return
      }
      if (event.key === " ") {
        if (!travelOn) return
        event.preventDefault()
        setTravelPausedFromUser(!travelPaused)
        return
      }
      if (event.key === "Escape") {
        if (measureArmed) {
          setMeasureArmed(false)
          return
        }
        if (measureBodyAId || measureBodyBId) {
          clearMeasure()
          return
        }
        if (travelOn) {
          turnTravelOff()
          return
        }
        setSelectedBodyId(null)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [
    bodyDisplayFilter,
    clearMeasure,
    distanceBodies,
    focusBody,
    measureArmed,
    measureBodyAId,
    measureBodyBId,
    onWheelZoomStep,
    selectedBodyId,
    setTravelPausedFromUser,
    sizeScale.debouncedPxPerKm,
    travelOn,
    travelPaused,
    turnTravelOff,
  ])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative isolate min-h-[calc(100svh-var(--app-header-h))] w-full">
        <PageExportHeaderButton
          target={distancePageExportTarget({
            travelOn,
            travelPresetId,
            storyOn,
            orbitOn,
            body: selectedBodyId ?? undefined,
          })}
        />
        <DistanceCanvas
          model={model}
          json={json}
          onBodySelect={selectBodyFromMap}
          selectedBodyId={selectedBodyId}
          bodyDisplayFilter={bodyDisplayFilter}
          pxPerKmSize={
            pinchLive ? sizeScale.pxPerKm : sizeScale.debouncedPxPerKm
          }
          pxPerKmDistance={
            pinchLive ? distanceScale.pxPerKm : distanceScale.debouncedPxPerKm
          }
          orbitOn={orbitOn}
          cameraKmStore={cameraKmStore}
          travelActive={travelOn}
          travelPaused={travelPaused}
          travelKmPerSecond={travelPreset.kmPerSecond}
          travelPresetId={travelPreset.id}
          travelEndKm={OORT_CLOUD_REGION.outerKm}
          onTravelReachedEnd={turnTravelOff}
          autoPauseStops={autoPauseStops}
          onTravelAutoPause={handleTravelAutoPause}
          storyOn={storyOn}
          pausedStoryId={pausedStoryId}
          onPinchZoomStart={onPinchZoomStart}
          onPinchZoomTo={onPinchZoomTo}
          onPinchZoomEnd={onPinchZoomEnd}
          onWheelZoomStep={onWheelZoomStep}
          cameraCommand={cameraCommand}
          rulerUnit={distanceUnit}
          measureSpan={measureSpan}
          measureArmed={measureArmed}
          onMeasurePick={onMeasurePick}
          measureBanner={measureBanner}
        />

        {travelOn ? (
          <LightSpeedBanner
            presetId={travelPreset.id}
            paused={travelPaused}
            pausedAtBodyName={autoPausedBodyName}
            pausedForStory={pausedStoryId != null}
          />
        ) : null}

        {travelOn ? (
          <LightSpeedEtaReadout
            distanceBodies={distanceBodies}
            bodyDisplayFilter={bodyDisplayFilter}
            pxPerKmSize={sizeScale.debouncedPxPerKm}
            pxPerKmDistance={distanceScale.debouncedPxPerKm}
            cameraKmStore={cameraKmStore}
            presetId={travelPreset.id}
            onSelectBody={focusBody}
            autoPauseStops={autoPauseStops}
            pausedStopId={autoPausedStopId}
          />
        ) : (
          <DistanceNeighborArrows
            distanceBodies={distanceBodies}
            bodyDisplayFilter={bodyDisplayFilter}
            pxPerKmSize={sizeScale.debouncedPxPerKm}
            pxPerKmDistance={distanceScale.debouncedPxPerKm}
            cameraKmStore={cameraKmStore}
            unit={distanceUnit}
            selectedBodyId={selectedBodyId}
            onJump={(canvasId) => focusBody(canvasId, "smooth")}
          />
        )}

        <CanvasBottomHudStack aria-label="Distance canvas controls">
          <DistanceTraveledReadout
            cameraKmStore={cameraKmStore}
            pxPerKmDistance={distanceScale.debouncedPxPerKm}
            unit={distanceUnit}
            onUnitChange={setDistanceUnit}
            disableUnitSelect={travelOn}
            pinnedKm={selectedReadout?.km ?? null}
            pinnedName={selectedReadout?.name ?? null}
            trailingControl={
              travelOn ? (
                <LightSpeedMultiplierControl
                  presetId={travelPreset.id}
                  paused={travelPaused}
                  onPresetIdChange={setTravelPresetId}
                  onPausedChange={setTravelPausedFromUser}
                  onStartFromSun={() => {
                    clearAutoPauseBanner()
                    issueCameraCommand({ type: "home", behavior: "instant" })
                  }}
                  autoPauseConfig={autoPauseConfig}
                  onAutoPauseConfigChange={onAutoPauseConfigChange}
                  onStop={turnTravelOff}
                  distanceUnit={distanceUnit}
                  pxPerKmDistance={distanceScale.debouncedPxPerKm}
                />
              ) : null
            }
          />

          <DistanceMinimapScrubber
            cameraKmStore={cameraKmStore}
            markers={minimapMarkers}
            onSeek={(km) => {
              clearAutoPauseBanner()
              issueCameraCommand({ type: "center", km, behavior: "instant" })
            }}
          />

          <DistanceSymbolBar
            model={model}
            json={json}
            bodyDisplayFilter={bodyDisplayFilter}
            pxPerKmSize={sizeScale.debouncedPxPerKm}
            cameraKmStore={cameraKmStore}
            selectedBodyId={selectedBodyId}
            onSelectBody={focusSymbolBarBody}
          />
        </CanvasBottomHudStack>

        <ScaleControlSidebarPortal
          title="Diameter"
          cycleButtonLabel={sizeScale.cycleButtonLabel}
          sliderValue={sizeScale.sliderValue}
          readout={sizeScale.readout}
          isPending={sizeScale.isPending}
          setSliderValue={handleManualSizeSliderChange}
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
          title="Distance"
          showCalibrationControls={false}
          cycleButtonLabel={distanceScale.cycleButtonLabel}
          sliderValue={distanceScale.sliderValue}
          readout={distanceScale.readout}
          isPending={distanceScale.isPending}
          setSliderValue={handleManualDistanceSliderChange}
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
          onSelectBody={focusBody}
        />

        <DistanceMeasureSidebarPortal
          bodies={distanceBodies}
          bodyAId={measureBodyAId}
          bodyBId={measureBodyBId}
          armed={measureArmed}
          selectedBodyId={selectedBodyId}
          measure={measure}
          onBodyAIdChange={(id) => {
            setMeasureBodyAId(id)
            setMeasureArmed(false)
          }}
          onBodyBIdChange={(id) => {
            setMeasureBodyBId(id)
            setMeasureArmed(false)
          }}
          onUseSelected={() => {
            if (!selectedBodyId || isDistanceRegionCanvasId(selectedBodyId)) {
              return
            }
            setMeasureBodyAId(selectedBodyId)
            setMeasureArmed(false)
          }}
          onArmedChange={setMeasureArmed}
          onSwap={() => {
            setMeasureBodyAId(measureBodyBId)
            setMeasureBodyBId(measureBodyAId)
          }}
          onFitSpan={fitMeasureSpan}
          onClear={clearMeasure}
        />

        <OrbitToolSidebarPortal
          selectedBodyKind={orbitSidebarProps.selectedBodyKind}
          hasOrbitData={orbitSidebarProps.hasOrbitData}
          distanceRegionLabel={orbitSidebarProps.distanceRegionLabel}
          orbitOn={orbitOn}
          onOrbitOnChange={handleOrbitOnChange}
        />

        <LightSpeedSidebarPortal
          lightSpeedOn={travelOn}
          onLightSpeedOnChange={onTravelSidebarChange}
          autoPauseConfig={autoPauseConfig}
          onAutoPauseConfigChange={onAutoPauseConfigChange}
        />

        <DistanceStorySidebarPortal
          storyOn={storyOn}
          onStoryOnChange={setStoryOn}
        />

        <DistancePageLeftSidebarPortal
          model={model}
          json={json}
          selectedBodyId={selectedBodyId}
          pxPerKmSize={sizeScale.pxPerKm}
          pxPerKmDistance={distanceScale.pxPerKm}
          pxPerMm={calibration.pxPerMm}
          isCalibrated={calibration.isCalibrated}
          onOpenCalibration={() => setCalibrationDialogOpen(true)}
          onSelectBody={focusBody}
          isRegion={orbitSidebarProps.distanceRegionLabel != null}
          orbitOn={orbitOn}
          orbitDisabled={
            orbitSidebarProps.selectedBodyKind == null ||
            !orbitSidebarProps.hasOrbitData
          }
          onCenter={() => {
            if (selectedBodyId) focusBody(selectedBodyId, "smooth")
          }}
          onFit={fitSunToSelection}
          fitFromSunOn={fitFromSunOn}
          fitDisabled={fitDisabled}
          onToggleOrbit={() => handleOrbitOnChange(!orbitOn)}
          orbitGuide={
            orbitFitView
              ? {
                  orbitOn,
                  onOrbitOnChange: handleOrbitOnChange,
                  onZoomToVisibleScale: zoomToOrbitRange,
                  onResetScale: resetOrbitZoomScale,
                  canResetScale: orbitZoomPriorScale != null,
                  nearlyCircular: orbitFitView.nearlyCircular,
                }
              : null
          }
          onMeasure={() => {
            if (!selectedBodyId || isDistanceRegionCanvasId(selectedBodyId)) {
              return
            }
            setMeasureBodyAId(selectedBodyId)
            setMeasureBodyBId(null)
            setMeasureArmed(true)
          }}
        />
      </div>
    </TooltipProvider>
  )
}
