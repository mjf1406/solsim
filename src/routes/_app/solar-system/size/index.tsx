import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  createFileRoute,
  deepEqual,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import { PageExportHeaderButton } from "@/components/export/page-export-button"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { sizePageExportTarget } from "@/lib/export/page-export-target"
import { ScaleControlSidebarPortal } from "@/components/scale/scale-control-sidebar-panel"
import { CanvasBottomHudStack } from "@/components/solar-system/body-symbol-bar-shell"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useCanvasScale } from "@/hooks/use-canvas-scale"
import { useDisplayCalibration } from "@/hooks/use-display-calibration"

import {
  ensureBodyVisibleInFilter,
  filterSizeCanvasBodiesForDisplay,
  isRenderableAtScale,
  isSizeBodyIdVisibleUnderFilter,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import { pxPerKmToFitBody } from "@/lib/solar-system/size/body-size-math"
import type { SizeLayoutMode } from "@/lib/solar-system/size/size-layout"
import {
  sliderValueForPinchFactor,
  sliderValueForPinchFactorMoonLadder,
  stepSnapStopSliderValue,
} from "@/lib/solar-system/scale/scale-presets"

import {
  buildSizePageModel,
  collectSizeCanvasBodies,
  fetchSciFiSizeCatalog,
  fetchSolarSystemJson,
  findSizeBodyDetail,
  findSizeRowNameById,
  type SizeCanvasLabelMode,
  type SizePageModel,
} from "./-data"
import {
  bodyDiameterRatio,
  formatMeasureRatioForLabel,
} from "./-components/measure/measure-body-math"
import type {
  BodyMeasureOverlay,
  MeasureSubjectKind,
  MeasureTargetHitBody,
} from "./-components/measure/measure-types"
import { SizePageMeasureSidebarPortal } from "./-components/measure/size-measure-sidebar-section"
import { SizePageBodyTypesSidebarPortal } from "./-components/size-body-types-sidebar-panel"
import { SizeLayoutBar } from "./-components/size-layout-bar"
import { SizeSymbolBar } from "./-components/size-symbol-bar"
import { SizeComparisonCanvas } from "./-components/size-canvas"
import { SizeSelectionAttentionOverlay } from "./-components/size-selection-attention-overlay"
import { SizePageEducationNoticesSidebarContent } from "./-components/size-education-notices-sidebar-panel"
import { SizePageLabelsSidebarPortal } from "./-components/size-labels-sidebar-panel"
import {
  SizeSelectedBodySidebarContent,
  SizeSelectedBodySidebarFooter,
} from "./-components/size-selected-body-sidebar-panel"
import {
  finalizeNavigateSearch,
  moonLadderPxPerKmBounds,
  parseSizeRouteSearch,
  pxPerKmToSliderForCalibration,
  serializeSizePageSearch,
  sizeSearchToBodyDisplayFilter,
  type SizeRouteSearch,
} from "./-url-search"

export const Route = createFileRoute("/_app/solar-system/size/")({
  validateSearch: (search: Record<string, unknown>): SizeRouteSearch =>
    parseSizeRouteSearch(search),
  loader: async () => {
    const [json, sciFiCatalog] = await Promise.all([
      fetchSolarSystemJson(),
      fetchSciFiSizeCatalog(),
    ])
    return { model: buildSizePageModel(json, sciFiCatalog) }
  },
  errorComponent: SizeRouteError,
  component: SolarSystemSizePage,
})

const SizePageLeftSidebarPortal = memo(function SizePageLeftSidebarPortal({
  model,
  selectedBodyId,
  pxPerKm,
  pxPerMm,
  isCalibrated,
  onOpenCalibration,
  compareCanvasId,
  onCompareCanvasIdChange,
  onSelectBody,
  onZoomToFit,
  onMeasureWithBody,
  measureArmed,
  measureUnitCanvasId,
  onUseRuler,
  onCancelRuler,
}: {
  model: SizePageModel
  selectedBodyId: string | null
  pxPerKm: number
  pxPerMm: number
  isCalibrated: boolean
  onOpenCalibration: () => void
  compareCanvasId: string | null
  onCompareCanvasIdChange: (canvasId: string) => void
  onSelectBody: (canvasId: string) => void
  onZoomToFit: () => void
  onMeasureWithBody: () => void
  measureArmed: boolean
  measureUnitCanvasId: string | null
  onUseRuler: (canvasId: string) => void
  onCancelRuler: () => void
}) {
  const { leftSidebarContentMount, leftSidebarFooterMount } =
    useAppHeaderSlots()
  if (!leftSidebarContentMount) return null
  return (
    <>
      {createPortal(
        <SizeSelectedBodySidebarContent
          model={model}
          selectedBodyId={selectedBodyId}
          pxPerKm={pxPerKm}
          pxPerMm={pxPerMm}
          isCalibrated={isCalibrated}
          onOpenCalibration={onOpenCalibration}
          compareCanvasId={compareCanvasId}
          onSelectBody={onSelectBody}
          measureUnitCanvasId={measureUnitCanvasId}
          measureArmed={measureArmed}
          onUseRuler={onUseRuler}
          onCancelRuler={onCancelRuler}
        />,
        leftSidebarContentMount
      )}
      {leftSidebarFooterMount
        ? createPortal(
            <SizeSelectedBodySidebarFooter
              model={model}
              selectedBodyId={selectedBodyId}
              pxPerKm={pxPerKm}
              compareCanvasId={compareCanvasId}
              onCompareCanvasIdChange={onCompareCanvasIdChange}
              onZoomToFit={onZoomToFit}
              onMeasureWithBody={onMeasureWithBody}
              measureArmed={measureArmed}
              measureUnitCanvasId={measureUnitCanvasId}
            />,
            leftSidebarFooterMount
          )
        : null}
    </>
  )
})

function SizeRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof Error ? error.message : "Something went wrong."
  return (
    <div className="p-6">
      <h1 className="font-heading text-2xl">Solar System — Size</h1>
      <p className="mt-4 text-sm text-destructive" role="alert">
        {message}
      </p>
    </div>
  )
}

function SolarSystemSizePage() {
  const { model } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const [labelMode, setLabelMode] = useState<SizeCanvasLabelMode>(
    () => search.labels
  )
  const [layoutMode, setLayoutMode] = useState<SizeLayoutMode>(
    () => search.layout ?? "orbit"
  )
  const [layoutEpoch, setLayoutEpoch] = useState(0)
  const [resetAvailable, setResetAvailable] = useState(false)
  const [contentBox, setContentBox] = useState({ width: 0, height: 0 })
  const [compareCanvasId, setCompareCanvasId] = useState<string | null>(
    () => search.compare ?? null
  )
  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(
    () => search.body ?? null
  )
  const [bodyDisplayFilter, setBodyDisplayFilter] =
    useState<SizeBodyDisplayFilter>(() => sizeSearchToBodyDisplayFilter(search))
  const [listSelectionAttentionKey, setListSelectionAttentionKey] = useState(0)
  const [selectionAttentionOverlay, setSelectionAttentionOverlay] = useState<{
    target: { x: number; y: number }
    playId: number
  } | null>(null)

  const [measureSubjectKind] = useState<MeasureSubjectKind>("body")
  const [measureUnitCanvasId, setMeasureUnitCanvasId] = useState<string | null>(
    null
  )
  const [measureArmed, setMeasureArmed] = useState(false)
  const [bodyMeasureOverlay, setBodyMeasureOverlay] =
    useState<BodyMeasureOverlay>(null)

  const calibration = useDisplayCalibration()
  const [calibrationDialogOpen, setCalibrationDialogOpen] = useState(false)
  const scale = useCanvasScale({
    pxPerMm: calibration.pxPerMm,
    isCalibrated: calibration.isCalibrated,
  })

  const maxPxPerKm = calibration.isCalibrated
    ? scale.range.maxPxPerKm
    : moonLadderPxPerKmBounds().maxPxPerKm
  const livePxPerKm = scale.pxPerKm
  const setScaleSlider = scale.setSliderValue

  const pinchStartPxRef = useRef(scale.pxPerKm)
  const pinchingRef = useRef(false)
  const [pinchLive, setPinchLive] = useState(false)
  const canvasPxPerKm = pinchLive ? scale.pxPerKm : scale.debouncedPxPerKm

  const onPinchZoomStart = useCallback(() => {
    pinchingRef.current = true
    pinchStartPxRef.current = scale.pxPerKm
    setPinchLive(true)
  }, [scale.pxPerKm])

  const onPinchZoomTo = useCallback(
    (factor: number) => {
      const sliderValue = calibration.isCalibrated
        ? sliderValueForPinchFactor(
            pinchStartPxRef.current,
            factor,
            scale.range
          )
        : sliderValueForPinchFactorMoonLadder(pinchStartPxRef.current, factor)
      scale.setSliderValue(sliderValue)
    },
    [calibration.isCalibrated, scale]
  )

  const onPinchZoomEnd = useCallback(() => {
    pinchingRef.current = false
  }, [])

  useEffect(() => {
    if (!pinchLive || pinchingRef.current) return
    if (scale.pxPerKm === scale.debouncedPxPerKm) setPinchLive(false)
  }, [pinchLive, scale.debouncedPxPerKm, scale.pxPerKm])

  const onWheelZoomStep = useCallback(
    (direction: 1 | -1) => {
      scale.setSliderValue(
        stepSnapStopSliderValue(scale.sliderValue, scale.snapStops, direction)
      )
    },
    [scale]
  )

  const searchRef = useRef(search)
  const syncedCompareRef = useRef<string | null>(null)
  useEffect(() => {
    searchRef.current = search
  }, [search])

  useEffect(() => {
    /* Router search is external input (link, back/forward). */
    /* eslint-disable react-hooks/set-state-in-effect -- sync URL → UI */
    setLabelMode(search.labels)
    setLayoutMode(search.layout ?? "orbit")
    setBodyDisplayFilter(sizeSearchToBodyDisplayFilter(search))
    setSelectedBodyId(search.body ?? null)
    setCompareCanvasId(search.compare ?? null)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [search])

  useEffect(() => {
    if (search.zoom == null) return
    scale.setSliderValue(
      pxPerKmToSliderForCalibration({
        pxPerKm: search.zoom,
        isCalibrated: calibration.isCalibrated,
        pxPerMm: calibration.pxPerMm,
      })
    )
    /* eslint-disable-next-line react-hooks/exhaustive-deps -- omit `scale`; identity churn would re-run every paint */
  }, [
    search.zoom,
    calibration.isCalibrated,
    calibration.pxPerMm,
    scale.setSliderValue,
  ])

  useEffect(() => {
    const partial = serializeSizePageSearch({
      selectedBodyId,
      labelMode,
      bodyDisplayFilter,
      debouncedPxPerKm: scale.debouncedPxPerKm,
      layoutMode,
      compareCanvasId,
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
    compareCanvasId,
    labelMode,
    layoutMode,
    navigate,
    scale.debouncedPxPerKm,
    selectedBodyId,
  ])

  const cycleLabelMode = useCallback(() => {
    setLabelMode((m) => (m === "on" ? "auto" : m === "auto" ? "off" : "on"))
  }, [])

  const selectBodyFromBodyTypesList = useCallback(
    (bodyId: string) => {
      const bodies = collectSizeCanvasBodies(model)
      const body = bodies.find((item) => item.canvasId === bodyId)
      if (body) {
        const hiddenOrTiny = !isSizeBodyIdVisibleUnderFilter(
          model,
          bodyDisplayFilter,
          bodyId,
          livePxPerKm
        )
        setBodyDisplayFilter((prev) =>
          ensureBodyVisibleInFilter(prev, body, bodies)
        )
        if (
          hiddenOrTiny &&
          isRenderableAtScale(body.row.diameterKm, maxPxPerKm, 1)
        ) {
          const minSide = Math.min(contentBox.width, contentBox.height)
          if (minSide > 0) {
            const fit = pxPerKmToFitBody(body.row.diameterKm, minSide, 0.45)
            const atLeastOnePx = 1 / body.row.diameterKm
            setScaleSlider(
              pxPerKmToSliderForCalibration({
                pxPerKm: Math.max(fit, atLeastOnePx),
                isCalibrated: calibration.isCalibrated,
                pxPerMm: calibration.pxPerMm,
              })
            )
          }
        }
      }
      setSelectedBodyId(bodyId)
      setListSelectionAttentionKey((k) => k + 1)
    },
    [
      bodyDisplayFilter,
      calibration.isCalibrated,
      calibration.pxPerMm,
      contentBox.height,
      contentBox.width,
      livePxPerKm,
      maxPxPerKm,
      model,
      setScaleSlider,
    ]
  )

  const onListSelectionAttentionTarget = useCallback(
    (p: { x: number; y: number; burstKey: number }) => {
      setSelectionAttentionOverlay({
        target: { x: p.x, y: p.y },
        playId: p.burstKey,
      })
    },
    []
  )

  const clearSelectionAttentionOverlay = useCallback(() => {
    setSelectionAttentionOverlay(null)
  }, [])

  const selectedBodyLabel = findSizeRowNameById(model, selectedBodyId)

  useEffect(() => {
    if (!selectedBodyId) return
    const pxPerKm = scale.isPending ? scale.pxPerKm : scale.debouncedPxPerKm
    if (
      isSizeBodyIdVisibleUnderFilter(
        model,
        bodyDisplayFilter,
        selectedBodyId,
        pxPerKm
      )
    ) {
      return
    }
    if (scale.isPending) return
    let active = true
    queueMicrotask(() => {
      if (active) setSelectedBodyId(null)
    })
    return () => {
      active = false
    }
  }, [
    model,
    bodyDisplayFilter,
    selectedBodyId,
    scale.debouncedPxPerKm,
    scale.isPending,
    scale.pxPerKm,
  ])

  useEffect(() => {
    if (measureUnitCanvasId != null) return
    if (!selectedBodyId) return
    const pxPerKm = scale.isPending ? scale.pxPerKm : scale.debouncedPxPerKm
    if (
      compareCanvasId &&
      isSizeBodyIdVisibleUnderFilter(
        model,
        bodyDisplayFilter,
        compareCanvasId,
        pxPerKm
      )
    ) {
      return
    }
    if (
      !isSizeBodyIdVisibleUnderFilter(
        model,
        bodyDisplayFilter,
        selectedBodyId,
        pxPerKm
      )
    ) {
      return
    }
    let active = true
    queueMicrotask(() => {
      if (active) setMeasureUnitCanvasId(selectedBodyId)
    })
    return () => {
      active = false
    }
  }, [
    compareCanvasId,
    measureUnitCanvasId,
    selectedBodyId,
    model,
    bodyDisplayFilter,
    scale.debouncedPxPerKm,
    scale.isPending,
    scale.pxPerKm,
  ])

  useEffect(() => {
    if (measureArmed) return
    if (!compareCanvasId) {
      syncedCompareRef.current = null
      return
    }
    if (syncedCompareRef.current === compareCanvasId) return
    const pxPerKm = scale.isPending ? scale.pxPerKm : scale.debouncedPxPerKm
    if (
      !isSizeBodyIdVisibleUnderFilter(
        model,
        bodyDisplayFilter,
        compareCanvasId,
        pxPerKm
      )
    ) {
      return
    }
    syncedCompareRef.current = compareCanvasId
    setMeasureUnitCanvasId(compareCanvasId)
  }, [
    compareCanvasId,
    measureArmed,
    model,
    bodyDisplayFilter,
    scale.debouncedPxPerKm,
    scale.isPending,
    scale.pxPerKm,
  ])

  useEffect(() => {
    if (!measureUnitCanvasId) return
    if (
      isSizeBodyIdVisibleUnderFilter(
        model,
        bodyDisplayFilter,
        measureUnitCanvasId,
        scale.debouncedPxPerKm
      )
    ) {
      return
    }
    let active = true
    queueMicrotask(() => {
      if (!active) return
      setMeasureUnitCanvasId(null)
      setMeasureArmed(false)
      setBodyMeasureOverlay(null)
    })
    return () => {
      active = false
    }
  }, [model, bodyDisplayFilter, measureUnitCanvasId, scale.debouncedPxPerKm])

  const onMeasurePick = useCallback(
    (hit: MeasureTargetHitBody | null) => {
      setMeasureArmed(false)
      if (!hit || measureSubjectKind !== "body") return
      if (!measureUnitCanvasId) return
      const bodies = collectSizeCanvasBodies(model)
      const unit = bodies.find((b) => b.canvasId === measureUnitCanvasId)
      const target = bodies.find((b) => b.canvasId === hit.canvasId)
      if (!unit || !target) return
      const uk = unit.row.diameterKm
      const tk = target.row.diameterKm
      if (tk < uk) {
        const now = performance.now()
        setBodyMeasureOverlay({
          kind: "reject",
          targetCanvasId: hit.canvasId,
          shakeEndMs: now + 520,
          xEndMs: now + 2000,
        })
        return
      }
      setSelectedBodyId(hit.canvasId)
      setCompareCanvasId(measureUnitCanvasId)
      setBodyMeasureOverlay({
        kind: "success",
        targetCanvasId: hit.canvasId,
        unitCanvasId: measureUnitCanvasId,
        ratio: bodyDiameterRatio(tk, uk),
      })
    },
    [measureSubjectKind, measureUnitCanvasId, model]
  )

  useEffect(() => {
    if (bodyMeasureOverlay?.kind !== "reject") return
    const now = performance.now()
    const ms = Math.max(0, bodyMeasureOverlay.xEndMs - now)
    const id = window.setTimeout(() => {
      setBodyMeasureOverlay((prev) => (prev?.kind === "reject" ? null : prev))
    }, ms + 10)
    return () => window.clearTimeout(id)
  }, [bodyMeasureOverlay])

  const clearBodyMeasureOverlay = useCallback(() => {
    setBodyMeasureOverlay(null)
  }, [])

  const resetLayout = useCallback(() => {
    setLayoutEpoch((epoch) => epoch + 1)
  }, [])

  const swapRejectedMeasure = useCallback(() => {
    if (bodyMeasureOverlay?.kind !== "reject") return
    if (!measureUnitCanvasId) return
    const smallerId = bodyMeasureOverlay.targetCanvasId
    const largerId = measureUnitCanvasId
    const bodies = collectSizeCanvasBodies(model)
    const smaller = bodies.find((body) => body.canvasId === smallerId)
    const larger = bodies.find((body) => body.canvasId === largerId)
    if (!smaller || !larger) return
    if (!(larger.row.diameterKm >= smaller.row.diameterKm)) return
    setMeasureArmed(false)
    setMeasureUnitCanvasId(smallerId)
    setCompareCanvasId(smallerId)
    setSelectedBodyId(largerId)
    setBodyMeasureOverlay({
      kind: "success",
      targetCanvasId: largerId,
      unitCanvasId: smallerId,
      ratio: bodyDiameterRatio(larger.row.diameterKm, smaller.row.diameterKm),
    })
  }, [bodyMeasureOverlay, measureUnitCanvasId, model])

  const zoomSelectedBodyToFit = useCallback(() => {
    const detail = findSizeBodyDetail(model, selectedBodyId, scale.pxPerKm)
    if (!detail) return
    const minSide = Math.min(contentBox.width, contentBox.height)
    if (!(minSide > 0)) return
    scale.setSliderValue(
      pxPerKmToSliderForCalibration({
        pxPerKm: pxPerKmToFitBody(detail.diameterKm, minSide, 0.45),
        isCalibrated: calibration.isCalibrated,
        pxPerMm: calibration.pxPerMm,
      })
    )
  }, [
    calibration.isCalibrated,
    calibration.pxPerMm,
    contentBox.height,
    contentBox.width,
    model,
    scale,
    selectedBodyId,
  ])

  const measureWithSelectedBody = useCallback(() => {
    if (!selectedBodyId) return
    setMeasureUnitCanvasId(selectedBodyId)
    setBodyMeasureOverlay(null)
    setMeasureArmed(true)
  }, [selectedBodyId])

  const useRuler = useCallback((canvasId: string) => {
    setMeasureUnitCanvasId(canvasId)
    setBodyMeasureOverlay(null)
    setMeasureArmed(true)
  }, [])

  const clearMeasureArmed = useCallback(() => {
    setMeasureArmed(false)
  }, [])

  const openCalibration = useCallback(() => {
    setCalibrationDialogOpen(true)
  }, [])

  const measureBanner = useMemo(() => {
    if (measureArmed) {
      const unitName =
        findSizeRowNameById(model, measureUnitCanvasId) ?? "the unit"
      return {
        text: `Tap a larger body to measure with ${unitName}.`,
        actionLabel: "Cancel",
        onAction: clearMeasureArmed,
      }
    }
    if (bodyMeasureOverlay?.kind === "success") {
      const targetName = findSizeRowNameById(
        model,
        bodyMeasureOverlay.targetCanvasId
      )
      const unitName = findSizeRowNameById(
        model,
        bodyMeasureOverlay.unitCanvasId
      )
      return {
        text:
          targetName && unitName
            ? `${targetName} is about ${formatMeasureRatioForLabel(bodyMeasureOverlay.ratio)} times as wide as ${unitName}.`
            : "Measured.",
        actionLabel: "Clear",
        onAction: clearBodyMeasureOverlay,
      }
    }
    if (bodyMeasureOverlay?.kind === "reject") {
      const targetName = findSizeRowNameById(
        model,
        bodyMeasureOverlay.targetCanvasId
      )
      return {
        text: targetName
          ? `${targetName} is smaller than the unit. Try a larger body.`
          : "That body is smaller than the unit.",
        actionLabel: "Clear",
        onAction: clearBodyMeasureOverlay,
        secondaryActionLabel: "Swap",
        onSecondaryAction: swapRejectedMeasure,
      }
    }
    return null
  }, [
    bodyMeasureOverlay,
    clearBodyMeasureOverlay,
    clearMeasureArmed,
    measureArmed,
    measureUnitCanvasId,
    model,
    swapRejectedMeasure,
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
        const visible = filterSizeCanvasBodiesForDisplay(
          collectSizeCanvasBodies(model),
          bodyDisplayFilter,
          scale.debouncedPxPerKm,
          1
        )
        if (visible.length === 0) return
        event.preventDefault()
        const index = visible.findIndex(
          (body) => body.canvasId === selectedBodyId
        )
        const delta = event.key === "ArrowRight" ? 1 : -1
        const next =
          visible[
            (index < 0
              ? delta > 0
                ? 0
                : visible.length - 1
              : index + delta + visible.length) % visible.length
          ]
        if (next) selectBodyFromBodyTypesList(next.canvasId)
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
      if (event.key === "Escape") {
        if (measureArmed) {
          setMeasureArmed(false)
          return
        }
        if (bodyMeasureOverlay) {
          setBodyMeasureOverlay(null)
          return
        }
        setSelectedBodyId(null)
        return
      }
      if (event.key === "r" || event.key === "R") {
        resetLayout()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [
    bodyDisplayFilter,
    bodyMeasureOverlay,
    measureArmed,
    model,
    onWheelZoomStep,
    resetLayout,
    scale.debouncedPxPerKm,
    selectBodyFromBodyTypesList,
    selectedBodyId,
  ])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative isolate min-h-[calc(100svh-var(--app-header-h))] w-full">
        <PageExportHeaderButton
          target={sizePageExportTarget({
            layout: layoutMode,
            labels: labelMode,
            body: selectedBodyId ?? undefined,
            zoom: scale.pxPerKm,
          })}
        />
        <SizePageEducationNoticesSidebarContent />
        <SizeComparisonCanvas
          model={model}
          labelMode={labelMode}
          selectedBodyId={selectedBodyId}
          onBodySelect={setSelectedBodyId}
          bodyDisplayFilter={bodyDisplayFilter}
          pxPerKm={canvasPxPerKm}
          listSelectionAttentionKey={listSelectionAttentionKey}
          onListSelectionAttentionTarget={onListSelectionAttentionTarget}
          measureArmed={measureArmed}
          measureUnitCanvasId={measureUnitCanvasId}
          bodyMeasureOverlay={bodyMeasureOverlay}
          onMeasurePick={onMeasurePick}
          onPinchZoomStart={onPinchZoomStart}
          onPinchZoomTo={onPinchZoomTo}
          onPinchZoomEnd={onPinchZoomEnd}
          onWheelZoomStep={onWheelZoomStep}
          layoutMode={layoutMode}
          layoutEpoch={layoutEpoch}
          onResetAvailableChange={setResetAvailable}
          onContentBoxChange={setContentBox}
          measureBanner={measureBanner}
        />
        <CanvasBottomHudStack aria-label="Size layout and body shortcuts">
          <SizeLayoutBar
            mode={layoutMode}
            canReset={resetAvailable}
            onMode={setLayoutMode}
            onReset={resetLayout}
          />
          <SizeSymbolBar
            model={model}
            bodyDisplayFilter={bodyDisplayFilter}
            pxPerKm={scale.debouncedPxPerKm}
            selectedBodyId={selectedBodyId}
            onSelectBody={selectBodyFromBodyTypesList}
          />
        </CanvasBottomHudStack>
        <ScaleControlSidebarPortal
          cycleButtonLabel={scale.cycleButtonLabel}
          sliderValue={scale.sliderValue}
          readout={scale.readout}
          isPending={scale.isPending}
          setSliderValue={scale.setSliderValue}
          cycleMode={scale.cycleMode}
          snapStops={scale.snapStops}
          calibration={calibration}
          calibrationDialogOpen={calibrationDialogOpen}
          onCalibrationDialogOpenChange={setCalibrationDialogOpen}
        />
        <SizePageBodyTypesSidebarPortal
          model={model}
          bodyDisplayFilter={bodyDisplayFilter}
          setBodyDisplayFilter={setBodyDisplayFilter}
          pxPerKm={scale.debouncedPxPerKm}
          maxPxPerKm={maxPxPerKm}
          selectedBodyId={selectedBodyId}
          onSelectBody={selectBodyFromBodyTypesList}
        />
        {selectionAttentionOverlay ? (
          <SizeSelectionAttentionOverlay
            target={selectionAttentionOverlay.target}
            playId={selectionAttentionOverlay.playId}
            onDone={clearSelectionAttentionOverlay}
          />
        ) : null}
        <SizePageLabelsSidebarPortal
          labelMode={labelMode}
          onCycleLabelMode={cycleLabelMode}
          selectedBodyLabel={selectedBodyLabel}
        />
        <SizePageMeasureSidebarPortal
          model={model}
          bodyDisplayFilter={bodyDisplayFilter}
          pxPerKm={scale.debouncedPxPerKm}
          selectedBodyId={selectedBodyId}
          unitCanvasId={measureUnitCanvasId}
          onUnitCanvasIdChange={setMeasureUnitCanvasId}
          armed={measureArmed}
          onArmedChange={setMeasureArmed}
          overlay={bodyMeasureOverlay}
          onClearOverlay={clearBodyMeasureOverlay}
        />
        <SizePageLeftSidebarPortal
          model={model}
          selectedBodyId={selectedBodyId}
          pxPerKm={scale.pxPerKm}
          pxPerMm={calibration.pxPerMm}
          isCalibrated={calibration.isCalibrated}
          onOpenCalibration={openCalibration}
          compareCanvasId={compareCanvasId}
          onCompareCanvasIdChange={setCompareCanvasId}
          onSelectBody={selectBodyFromBodyTypesList}
          onZoomToFit={zoomSelectedBodyToFit}
          onMeasureWithBody={measureWithSelectedBody}
          measureArmed={measureArmed}
          measureUnitCanvasId={measureUnitCanvasId}
          onUseRuler={useRuler}
          onCancelRuler={clearMeasureArmed}
        />
      </div>
    </TooltipProvider>
  )
}
