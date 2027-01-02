import { useEffect, useMemo, useState } from "react"

import {
  appearanceFromTheme,
  retainExportAppearance,
} from "@/lib/export/export-appearance"
import { tokensForTheme } from "@/lib/export/export-colors"

import {
  DISTANCE_FIT_ORBIT_PX_OPTIONS,
  pxPerKmForFitDistance,
} from "@/hooks/use-distance-scale"
import { createDistanceCameraKmStore } from "@/lib/solar-system/distance/distance-camera-km"
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import {
  sortDayLengthBodies,
  visibleDayLengthBodyList,
  type DayLengthBody,
} from "@/lib/solar-system/day-length/day-length-model"
import {
  captureProgress,
  moonCaptureDay,
  seasonsCaptureDay,
  simCaptureTimeSec,
  travelCaptureKm,
  type ExportCapture,
} from "@/lib/export/capture-clock"
import { findTravelSpeedPreset } from "@/lib/solar-system/distance/light-speed"
import {
  MOON_PHASE_IDS,
  SYNODIC_TEACHING_DAYS,
} from "@/lib/solar-system/moon/moon-phase-model"
import { defaultOrbitsDistancePxPerKm } from "@/lib/solar-system/orbits/orbits-scale"
import {
  pxPerKmToSliderValueMoonLadder,
  sliderValueToPxPerKmMoonLadder,
} from "@/lib/solar-system/scale/scale-presets"
import {
  buildPlanetarySystemModel,
  sideBySideOrigins,
} from "@/lib/solar-system/systems/system-model"
import { isSystemSlug } from "@/lib/solar-system/systems/system-registry"
import { initialSystemPxPerKm } from "@/lib/solar-system/systems/system-scale"
import { BodyDisk } from "@/components/solar-system/body-disk"
import { WorksheetSunFigure } from "@/components/solar-system/worksheet-sun-figure"
import { SolarWalkStopsFigure } from "@/routes/_web/teachers/activities/-components/solar-walk-figure"
import {
  buildWalkModel,
  DEFAULT_STEP_LENGTH_M,
  DEFAULT_WALK_LAST_STOP,
  DEFAULT_WALK_LENGTH_M,
  walkBodiesFromScale,
} from "@/routes/_web/teachers/activities/-walk-math"
import { scaleBodiesFromModel } from "@/routes/_web/teachers/worksheets/-scale-math"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import {
  JUNE_SOLSTICE_DAY,
  resolveTiltBodyId,
  shownTiltDeg,
  sortTiltBodies,
  TILT_YEAR_DAYS,
} from "@/lib/solar-system/tilt/tilt-model"
import { DistanceCanvas } from "@/routes/_app/concepts/distance/-components/distance-canvas"
import { DayLengthGrid } from "@/routes/_app/concepts/day-length/-components/day-length-grid"
import { MoonPhasesCanvas } from "@/routes/_app/concepts/moon-phases/-components/moon-phases-canvas"
import { OrbitsCanvas } from "@/routes/_app/concepts/orbits/-components/orbits-canvas"
import { SeasonsCanvas } from "@/routes/_app/concepts/seasons/-components/seasons-canvas"
import { DayLengthVisual } from "@/routes/_app/concepts/seasons/-components/day-length-visual"
import {
  SunlightAngleVisual,
  SunlightCompare,
} from "@/routes/_app/concepts/seasons/-components/sunlight-angle-visual"
import { SizeComparisonCanvas } from "@/routes/_app/concepts/size/-components/size-canvas"
import {
  PlanetarySystemCanvas,
  tintForCompareIndex,
} from "@/routes/_app/solar-system/systems/-components/planetary-system-canvas"
import { TiltCompareCanvas } from "@/routes/_app/concepts/tilt/-components/tilt-compare-canvas"
import {
  AxialTiltEarthFigure,
  AxialTiltSunSides,
} from "@/components/lesson/axial-tilt-figure"
import { DayNightFigure } from "@/components/lesson/day-night-figure"
import { EARTH_CATALOG_ID } from "@/lib/solar-system/size/body-size-math"
import { SeasonsEquinoxGlobe } from "@/routes/_app/lessons/seasons/-components/seasons-equinox-globe"

import type {
  ExportCatalogItem,
  ExportData,
  ExportTheme,
} from "@/lib/export/types"

import type { SceneState } from "../-scene-state"

const STAGE_WIDTH = 1280

function clampSizePx(pxPerKm: number): number {
  const slider = pxPerKmToSliderValueMoonLadder(pxPerKm)
  return sliderValueToPxPerKmMoonLadder(slider)
}

function zoomPx(pxPerKm: number, direction: 1 | -1): number {
  return direction === 1 ? pxPerKm * 1.15 : pxPerKm / 1.15
}

function visibleDayLengthBodies(
  bodies: readonly DayLengthBody[],
  state: Extract<SceneState, { scene: "day-length" }>
): DayLengthBody[] {
  return sortDayLengthBodies(
    visibleDayLengthBodyList(bodies, state),
    state.sort
  )
}

export function ExportScene({
  item,
  data,
  state,
  transparentBackground,
  theme = "dark",
  width = STAGE_WIDTH,
  interactive = false,
  onStateChange,
  capture = null,
}: {
  item: ExportCatalogItem
  data: ExportData
  state: SceneState
  transparentBackground: boolean
  theme?: ExportTheme
  width?: number
  interactive?: boolean
  onStateChange?: (state: SceneState) => void
  capture?: ExportCapture | null
}) {
  const cameraKmStore = useMemo(() => createDistanceCameraKmStore(), [])
  const moonDay = state.scene === "moon-phases" ? state.day : 0
  const seasonsDay = state.scene === "seasons" ? state.day : 0
  const playing =
    capture == null &&
    (state.scene === "moon-phases" || state.scene === "seasons") &&
    state.playing
  const [liveDay, setLiveDay] = useState(
    state.scene === "moon-phases" || state.scene === "seasons" ? state.day : 0
  )

  useEffect(() => {
    if (state.scene === "moon-phases" || state.scene === "seasons") {
      setLiveDay(state.day)
    }
  }, [state, item.id, moonDay, seasonsDay])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (item.scene === "moon-phases") {
        setLiveDay((day) => (day + dt * 3.6) % SYNODIC_TEACHING_DAYS)
      } else if (item.scene === "seasons") {
        setLiveDay((day) => {
          const next = day + dt * (TILT_YEAR_DAYS / 8)
          return next > TILT_YEAR_DAYS ? 1 : next
        })
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [playing, item.scene])

  const capturedMoonDay =
    capture && state.scene === "moon-phases"
      ? moonCaptureDay(state.day, capture)
      : liveDay
  const capturedSeasonsDay =
    capture && state.scene === "seasons"
      ? seasonsCaptureDay(state.day, capture)
      : liveDay

  const tokens = tokensForTheme(theme)

  useEffect(() => {
    return retainExportAppearance(
      appearanceFromTheme(theme, transparentBackground)
    )
  }, [theme, transparentBackground])

  const fill = transparentBackground ? "bg-transparent" : ""
  const stageStyle = {
    backgroundColor: transparentBackground
      ? "transparent"
      : tokens.backgroundColor,
    color: tokens.fontColor,
    ["--export-font-color" as string]: tokens.fontColor,
    ["--export-muted-font-color" as string]: tokens.mutedFontColor,
    ["--export-bg-color" as string]: tokens.backgroundColor,
    ["--export-line-color" as string]: tokens.lineColor,
    ["--export-chip-fill" as string]: tokens.chipFill,
    ["--export-chip-border" as string]: tokens.chipBorder,
    ["--export-label-stroke" as string]: tokens.labelStroke,
  }
  const selectBody = interactive
    ? (bodyId: string | null) => {
        if (!onStateChange) return
        if (
          state.scene === "size" ||
          state.scene === "distance" ||
          state.scene === "orbits"
        ) {
          onStateChange({ ...state, selectedBodyId: bodyId })
        }
      }
    : undefined

  if (item.scene === "worksheet-sun" && state.scene === "worksheet-sun") {
    const sunKm = data.sizeModel.sun?.diameterKm ?? 1_391_400
    const sunDiameterMm =
      state.variant === "size-edge" ? sunKm / 1000 : sunKm / 10_000_000
    const widthMm = state.variant === "size-edge" ? 180 : 260
    const heightMm = state.variant === "size-edge" ? 110 : 140
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="flex h-full w-full items-center justify-center bg-white"
        style={stageStyle}
      >
        <WorksheetSunFigure
          variant={state.variant}
          art={state.art}
          widthMm={widthMm}
          heightMm={heightMm}
          sunDiameterMm={sunDiameterMm}
          sunSizeLabel={
            state.variant === "size-edge"
              ? `${Math.round(sunDiameterMm)} mm`
              : `${sunDiameterMm.toFixed(2)} mm`
          }
        />
      </div>
    )
  }

  if (item.scene === "solar-walk" && state.scene === "solar-walk") {
    const model = buildWalkModel({
      bodies: walkBodiesFromScale(scaleBodiesFromModel(data.sizeModel)),
      spaceId: "soccer",
      customLengthM: DEFAULT_WALK_LENGTH_M,
      lastStop: DEFAULT_WALK_LAST_STOP,
      sizeMode: "match",
      separateSunMm: 100,
      stepLengthM: DEFAULT_STEP_LENGTH_M,
      system: "metric",
    })
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="flex h-full w-full items-center justify-center bg-white"
        style={stageStyle}
      >
        <SolarWalkStopsFigure
          stops={model?.stops ?? []}
          art={state.art}
          widthMm={240}
          heightMm={120}
        />
      </div>
    )
  }

  if (item.scene === "art" && item.artSrc) {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="flex h-full w-full items-center justify-center"
        style={stageStyle}
      >
        {item.artRings ? (
          <div className="flex h-full w-full items-center justify-center p-8">
            <BodyDisk
              src={item.artSrc}
              fit="rings"
              className="h-full max-h-full w-auto max-w-full"
            />
          </div>
        ) : (
          <img
            src={item.artSrc}
            alt=""
            className="h-full w-full object-contain p-8"
          />
        )}
      </div>
    )
  }

  if (item.scene === "size" && state.scene === "size") {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className={`relative h-full w-full ${fill}`}
        style={stageStyle}
      >
        <SizeComparisonCanvas
          model={data.sizeModel}
          embedded
          transparentBackground={transparentBackground}
          pxPerKm={state.pxPerKm}
          bodyDisplayFilter={state.filter}
          labelMode={state.labels}
          layoutMode={state.layout}
          selectedBodyId={state.selectedBodyId}
          onBodySelect={selectBody}
          onWheelZoomStep={
            interactive && onStateChange
              ? (direction) =>
                  onStateChange({
                    ...state,
                    pxPerKm: clampSizePx(zoomPx(state.pxPerKm, direction)),
                  })
              : undefined
          }
          onPinchZoomTo={
            interactive && onStateChange
              ? (factor) =>
                  onStateChange({
                    ...state,
                    pxPerKm: clampSizePx(state.pxPerKm * factor),
                  })
              : undefined
          }
        />
      </div>
    )
  }

  if (item.scene === "distance" && state.scene === "distance") {
    const fit = pxPerKmForFitDistance(
      1.523679 * KM_PER_AU,
      width,
      DISTANCE_FIT_ORBIT_PX_OPTIONS
    )
    const pxSize = state.pxPerKmSize ?? fit
    const pxDistance = state.pxPerKmDistance ?? fit
    const travel = findTravelSpeedPreset(state.travelPresetId)
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className={`relative h-full w-full ${fill}`}
        style={stageStyle}
      >
        <DistanceCanvas
          model={data.sizeModel}
          json={data.json}
          embedded
          transparentBackground={transparentBackground}
          pxPerKmSize={pxSize}
          pxPerKmDistance={pxDistance}
          cameraKmStore={cameraKmStore}
          bodyDisplayFilter={state.filter}
          storyOn={state.storyOn}
          orbitOn={state.orbitOn}
          selectedBodyId={state.selectedBodyId}
          onBodySelect={selectBody}
          travelActive={state.travel}
          travelPaused={capture != null}
          travelKm={
            capture && state.travel
              ? travelCaptureKm(travel.kmPerSecond, capture, 30 * KM_PER_AU)
              : null
          }
          travelKmPerSecond={travel.kmPerSecond}
          travelEndKm={30 * KM_PER_AU}
          travelPresetId={travel.id}
          rulerUnit={state.rulerUnit}
          onWheelZoomStep={
            interactive && onStateChange
              ? (direction) =>
                  onStateChange({
                    ...state,
                    pxPerKmSize: zoomPx(pxSize, direction),
                    pxPerKmDistance: zoomPx(pxDistance, direction),
                  })
              : undefined
          }
          onPinchZoomTo={
            interactive && onStateChange
              ? (factor) =>
                  onStateChange({
                    ...state,
                    pxPerKmSize: pxSize * factor,
                    pxPerKmDistance: pxDistance * factor,
                  })
              : undefined
          }
        />
      </div>
    )
  }

  if (item.scene === "orbits" && state.scene === "orbits") {
    const fit = defaultOrbitsDistancePxPerKm(width)
    const pxSize = state.pxPerKmSize ?? fit
    const pxDistance = state.pxPerKmDistance ?? fit
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className={`relative h-full w-full ${fill}`}
        style={stageStyle}
      >
        <OrbitsCanvas
          model={data.sizeModel}
          json={data.json}
          embedded
          transparentBackground={transparentBackground}
          pxPerKmSize={pxSize}
          pxPerKmDistance={pxDistance}
          bodyDisplayFilter={state.filter}
          orbitModel={state.orbitModel}
          paused={capture != null || !state.playing}
          simSpeedSecondsPerWallSecond={state.speed}
          simTimeSec={
            capture
              ? simCaptureTimeSec(state.simTimeSec, state.speed, capture)
              : state.playing
                ? undefined
                : state.simTimeSec
          }
          selectedBodyId={state.selectedBodyId}
          onBodySelect={selectBody}
        />
      </div>
    )
  }

  if (item.scene === "tilt" && state.scene === "tilt") {
    const bodies = sortTiltBodies(
      data.tiltBodies.filter((body) => state.kinds[body.kind]),
      state.sort,
      state.overrides
    )
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="flex h-full w-full flex-col p-4"
        style={stageStyle}
      >
        <TiltCompareCanvas
          bodies={bodies}
          overrides={state.overrides}
          transparentBackground={transparentBackground}
          selectedId={interactive ? state.selectedId : null}
          onSelect={(catalogId) => {
            if (!interactive || !onStateChange) return
            onStateChange({ ...state, selectedId: catalogId })
          }}
          onTilt={(catalogId, degrees) => {
            if (!interactive || !onStateChange) return
            onStateChange({
              ...state,
              selectedId: catalogId,
              overrides: { ...state.overrides, [catalogId]: degrees },
            })
          }}
        />
      </div>
    )
  }

  if (item.scene === "seasons" && state.scene === "seasons") {
    const bodyId = resolveTiltBodyId(data.tiltBodies, state.bodyId ?? undefined)
    const body =
      data.tiltBodies.find((entry) => entry.catalogId === bodyId) ??
      data.tiltBodies[0]
    if (!body) {
      return (
        <div
          data-export-root
          data-export-theme={theme}
          className="h-full w-full"
        />
      )
    }
    const tiltDeg = state.tiltDeg ?? shownTiltDeg(body.obliquityDeg, undefined)
    if (state.pair) {
      const pairBody = (
        <>
          <SeasonsCanvas
            body={body}
            shownTiltDeg={tiltDeg}
            day={JUNE_SOLSTICE_DAY}
            playing={false}
            showToolbar={false}
            allowSeek={false}
            spreadRays
            fillParent
            pair
            pinSunOnRight
            hideSunDisk={state.pairSharedSun}
            caption={state.pairSharedSun ? undefined : state.pairLeftCaption}
            showTiltLabels={state.showTiltLabels}
            colorizeFocusBeams={state.pairSharedSun}
            omitBeamLegend={state.pairSharedSun}
            transparentBackground={transparentBackground}
            onDayChange={() => undefined}
            onPlayingChange={() => undefined}
          />
          <SeasonsCanvas
            body={body}
            shownTiltDeg={tiltDeg}
            day={state.pairRightDay}
            playing={false}
            showToolbar={false}
            allowSeek={false}
            spreadRays
            fillParent
            pair
            pinSunOnRight={false}
            hideSunDisk={state.pairSharedSun}
            caption={state.pairSharedSun ? undefined : state.pairRightCaption}
            showTiltLabels={state.showTiltLabels}
            colorizeFocusBeams={state.pairSharedSun}
            omitBeamLegend={state.pairSharedSun}
            transparentBackground={transparentBackground}
            onDayChange={() => undefined}
            onPlayingChange={() => undefined}
          />
        </>
      )
      if (!state.pairSharedSun) {
        return (
          <div
            data-export-root
            data-export-theme={theme}
            data-export-transparent={transparentBackground ? "true" : undefined}
            className={`grid h-full w-full grid-cols-2 gap-2 ${fill}`}
            style={stageStyle}
          >
            {pairBody}
          </div>
        )
      }
      return (
        <div
          data-export-root
          data-export-theme={theme}
          data-export-transparent={transparentBackground ? "true" : undefined}
          className={`grid h-full w-full grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)] ${fill}`}
          style={stageStyle}
        >
          <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
            <p className="shrink-0 px-3 py-3 text-center text-2xl font-semibold text-white">
              {state.pairLeftCaption}
            </p>
            <div className="pointer-events-none absolute top-[4.25rem] left-3 z-30 flex items-center gap-2 rounded-full border border-white/15 bg-[#0f172a]/85 px-3 py-1 text-sm text-white/90">
              <span className="font-medium text-orange-400">Direct</span>
              <span
                aria-hidden
                className="h-2.5 w-16 rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, #f97316 0%, #fbbf24 45%, #38bdf8 100%)",
                }}
              />
              <span className="font-medium text-sky-400">Indirect</span>
            </div>
            <p className="pointer-events-none absolute bottom-3 left-3 z-30 text-xs text-white/70">
              Sizes are not to scale.
            </p>
            <div className="min-h-0 flex-1">
              <SeasonsCanvas
                body={body}
                shownTiltDeg={tiltDeg}
                day={JUNE_SOLSTICE_DAY}
                playing={false}
                showToolbar={false}
                allowSeek={false}
                spreadRays
                fillParent
                pair
                pinSunOnRight
                hideSunDisk
                showTiltLabels={state.showTiltLabels}
                colorizeFocusBeams
                omitBeamLegend
                transparentBackground={transparentBackground}
                onDayChange={() => undefined}
                onPlayingChange={() => undefined}
              />
            </div>
          </div>
          <div className="flex h-full min-h-0 flex-col">
            <p className="invisible shrink-0 px-3 py-3 text-center text-2xl font-semibold">
              Sun
            </p>
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <img
                src={bodyDiskSrc("Sun", "star")}
                alt=""
                className="size-28 max-w-none"
              />
            </div>
          </div>
          <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
            <p className="shrink-0 px-3 py-3 text-center text-2xl font-semibold text-white">
              {state.pairRightCaption}
            </p>
            <div className="min-h-0 flex-1">
              <SeasonsCanvas
                body={body}
                shownTiltDeg={tiltDeg}
                day={state.pairRightDay}
                playing={false}
                showToolbar={false}
                allowSeek={false}
                spreadRays
                fillParent
                pair
                pinSunOnRight={false}
                hideSunDisk
                showTiltLabels={state.showTiltLabels}
                colorizeFocusBeams
                omitBeamLegend
                transparentBackground={transparentBackground}
                onDayChange={() => undefined}
                onPlayingChange={() => undefined}
              />
            </div>
          </div>
        </div>
      )
    }
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className={`h-full w-full ${fill}`}
        style={stageStyle}
      >
        <SeasonsCanvas
          body={body}
          shownTiltDeg={tiltDeg}
          day={capturedSeasonsDay}
          playing={capture == null && state.playing}
          showToolbar={false}
          allowSeek={false}
          fillParent
          spreadRays={state.spreadRays}
          omitSun={state.omitSun}
          hideNight={state.hideNight}
          stationaryQuarters={state.stationaryQuarters}
          showSeasonLabels={state.showSeasonLabels}
          showTiltLabels={state.showTiltLabels}
          colorizeFocusBeams={state.colorizeFocusBeams}
          labelRays={state.labelRays}
          caption={state.caption || undefined}
          transparentBackground={transparentBackground}
          onDayChange={setLiveDay}
          onPlayingChange={() => undefined}
        />
      </div>
    )
  }

  if (item.scene === "sunlight-compare" && state.scene === "sunlight-compare") {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="flex h-full w-full p-6"
        style={stageStyle}
      >
        <SunlightCompare
          compact={state.compact}
          fillStage
          transparentBackground={transparentBackground}
        />
      </div>
    )
  }

  if (
    item.scene === "seasons-day-length" &&
    state.scene === "seasons-day-length"
  ) {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="flex h-full w-full p-4"
        style={stageStyle}
      >
        <DayLengthVisual
          preset={state.preset}
          hideControls
          fillStage
          onPresetChange={
            interactive && onStateChange
              ? (preset) => onStateChange({ ...state, preset })
              : undefined
          }
        />
      </div>
    )
  }

  if (item.scene === "sunlight-angle" && state.scene === "sunlight-angle") {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="flex h-full w-full p-6"
        style={stageStyle}
      >
        <SunlightAngleVisual
          angleDeg={state.angleDeg}
          showChrome={state.showChrome}
          fillStage
          transparentBackground={transparentBackground}
          onAngleChange={
            interactive && onStateChange
              ? (angleDeg) => onStateChange({ ...state, angleDeg })
              : undefined
          }
        />
      </div>
    )
  }

  if (item.scene === "equinox-globe" && state.scene === "equinox-globe") {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className={`h-full w-full ${fill}`}
        style={stageStyle}
      >
        <SeasonsEquinoxGlobe
          tip={state.tip}
          sunOnRight={state.sunOnRight}
          showLabels={state.showLabels}
          hideSunDisk={state.hideSunDisk}
          transparentBackground={transparentBackground}
        />
      </div>
    )
  }

  if (item.scene === "equinox-pair" && state.scene === "equinox-pair") {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className={`grid h-full w-full grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)] ${fill}`}
        style={stageStyle}
      >
        <div className="flex h-full min-h-0 flex-col overflow-hidden">
          <p className="shrink-0 px-3 py-3 text-center text-2xl font-semibold text-white">
            March
          </p>
          <div className="min-h-0 flex-1">
            <SeasonsEquinoxGlobe
              tip="toward"
              sunOnRight
              hideSunDisk
              showLabels={state.showLabels}
              transparentBackground={transparentBackground}
            />
          </div>
        </div>
        <div className="flex h-full min-h-0 flex-col">
          <p className="invisible shrink-0 px-3 py-3 text-center text-2xl font-semibold">
            Sun
          </p>
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <img
              src={bodyDiskSrc("Sun", "star")}
              alt=""
              className="size-28 max-w-none"
            />
          </div>
        </div>
        <div className="flex h-full min-h-0 flex-col overflow-hidden">
          <p className="shrink-0 px-3 py-3 text-center text-2xl font-semibold text-white">
            September
          </p>
          <div className="min-h-0 flex-1">
            <SeasonsEquinoxGlobe
              tip="away"
              sunOnRight={false}
              hideSunDisk
              showLabels={state.showLabels}
              transparentBackground={transparentBackground}
            />
          </div>
        </div>
      </div>
    )
  }

  if (item.scene === "moon-phases" && state.scene === "moon-phases") {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className={`h-full w-full ${fill}`}
        style={stageStyle}
      >
        <MoonPhasesCanvas
          view={state.view}
          day={capturedMoonDay}
          fillParent
          allowSeek={false}
          skyView={state.skyView}
          showEarthView={state.showEarthView}
          showPhaseName={state.showPhaseName}
          showLitPercent={state.showLitPercent}
          showWaxingWaning={state.showWaxingWaning}
          caption={state.caption || undefined}
          transparentBackground={transparentBackground}
          placedPhases={state.view === "place" ? MOON_PHASE_IDS : undefined}
          freezeTeach={
            state.view === "direction-teach" &&
            capture == null &&
            item.kind !== "animation"
          }
          teachProgress={
            state.view === "direction-teach" && capture
              ? captureProgress(capture)
              : null
          }
        />
      </div>
    )
  }

  if (item.scene === "day-night" && state.scene === "day-night") {
    const pinAngleDeg = capture
      ? captureProgress(capture) * 360
      : state.pinAngleDeg
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="relative h-full w-full bg-[#07141f]"
        style={stageStyle}
      >
        <DayNightFigure
          rotationDeg={pinAngleDeg}
          showPin={state.showPin}
          spinning={capture == null && state.spinning}
          fromAbove={state.fromAbove}
          pair={state.pair}
        />
      </div>
    )
  }

  if (item.scene === "tilt-earth-axis" && state.scene === "tilt-earth-axis") {
    const earth =
      data.tiltBodies.find((body) => body.catalogId === EARTH_CATALOG_ID) ??
      data.tiltBodies[0]
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="relative h-full w-full bg-[#07141f]"
        style={stageStyle}
      >
        {earth ? (
          state.sides ? (
            <AxialTiltSunSides body={earth} />
          ) : (
            <AxialTiltEarthFigure
              body={earth}
              tiltDeg={state.tiltDeg}
              showUpright={state.showUpright}
              showLabels
              spinning={capture == null && state.spinning}
              rotationDeg={capture ? captureProgress(capture) * 360 : 0}
            />
          )
        ) : null}
      </div>
    )
  }

  if (item.scene === "day-length" && state.scene === "day-length") {
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className="relative h-full w-full"
        style={stageStyle}
      >
        <DayLengthGrid
          bodies={visibleDayLengthBodies(data.dayLengthBodies, state)}
          transparentBackground={transparentBackground}
          paused={capture != null || !state.playing}
          simSecondsPerWallSecond={state.speed}
          lineupToken={state.lineupToken}
          simTimeSec={
            capture
              ? simCaptureTimeSec(state.simTimeSec, state.speed, capture)
              : state.playing
                ? undefined
                : state.simTimeSec
          }
          selectedId={null}
          onSelect={() => undefined}
        />
      </div>
    )
  }

  if (
    item.scene === "system" &&
    state.scene === "system" &&
    isSystemSlug(state.slug)
  ) {
    const host = buildPlanetarySystemModel(
      data.json,
      data.systemsCatalog,
      state.slug
    )
    if (!host) {
      return (
        <div
          data-export-root
          data-export-theme={theme}
          data-export-transparent={transparentBackground ? "true" : undefined}
          className="h-full w-full"
          style={stageStyle}
        />
      )
    }
    const models = [
      host,
      ...state.compareSlugs
        .filter((slug) => slug !== state.slug)
        .map((slug) =>
          buildPlanetarySystemModel(data.json, data.systemsCatalog, slug)
        )
        .filter((model) => model != null),
    ]
    const origins =
      state.compareMode === "concentric"
        ? Object.fromEntries(
            models.map((model) => [model.slug, { xKm: 0, yKm: 0 }])
          )
        : sideBySideOrigins(models)
    const distancePx =
      state.pxPerKmDistance ?? initialSystemPxPerKm(host, width)
    const sizePx = state.pxPerKmSize ?? 90 / host.host.diameterKm
    return (
      <div
        data-export-root
        data-export-theme={theme}
        data-export-transparent={transparentBackground ? "true" : undefined}
        className={`relative h-full w-full ${fill}`}
        style={stageStyle}
      >
        <PlanetarySystemCanvas
          systems={models.map((model, index) => ({
            model,
            originXKm: origins[model.slug]?.xKm ?? 0,
            originYKm: origins[model.slug]?.yKm ?? 0,
            tint:
              model.slug === host.slug
                ? null
                : tintForCompareIndex(Math.max(0, index - 1)),
          }))}
          filter={state.filter}
          pxPerKmSize={sizePx}
          pxPerKmDistance={distancePx}
          orbitModel={state.orbitModel}
          barycenterEnabled={state.barycenterEnabled}
          rotationEnabled={state.rotationEnabled}
          revolutionEnabled={state.revolutionEnabled}
          paused={capture != null || !state.playing}
          simSpeedSecondsPerWallSecond={state.speed}
          simTimeSec={
            capture
              ? simCaptureTimeSec(state.simTimeSec, state.speed, capture)
              : state.playing
                ? undefined
                : state.simTimeSec
          }
          selectedBodyId={null}
          onBodySelect={() => undefined}
          centerOnBodyId={null}
          centerOnBodyToken={0}
          compareMode={state.compareMode}
          onOriginChange={() => undefined}
          onPinchZoomTo={
            interactive && onStateChange
              ? (factor) =>
                  onStateChange({
                    ...state,
                    pxPerKmSize: sizePx * factor,
                    pxPerKmDistance: distancePx * factor,
                  })
              : undefined
          }
          embedded
          transparentBackground={transparentBackground}
        />
      </div>
    )
  }

  return (
    <div data-export-root data-export-theme={theme} className="h-full w-full" />
  )
}
