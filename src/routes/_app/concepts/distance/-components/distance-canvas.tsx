import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react"

import { Button } from "@/components/ui/button"
import {
  bodyCircleLabelRect,
  CANVAS_BODY_LABEL_FONT_LARGE,
  canvasLabelFitsInsideDiskHorizontalCount,
  inflateCanvasLabelRect,
  measureCanvasLabelBox,
  resolveDistanceLabelLanes,
  type CanvasBodyLabelRect,
  type DistanceLabelLeader,
  type DistanceLabelLeaderAttachment,
} from "@/lib/canvas"
import { DISTANCE_CANVAS_BASE_INSET_PX } from "@/hooks/use-distance-scale"
import { useSidebarHorizontalInsetPx } from "@/hooks/use-sidebar-horizontal-inset-px"
import { usePinchZoom, type PinchZoomCenter } from "@/hooks/use-pinch-zoom"
import { screenDeltaToLayoutCss } from "@/lib/pointer/canvas-client-xy"
import { BODY_CLASS_STYLE } from "@/lib/constants"
import {
  DISTANCE_REGIONS,
  DISTANCE_REGION_BELOW_ECLIPTIC_PX,
  type DistanceRegion,
} from "@/lib/solar-system/distance-regions"
import {
  anchorCameraAfterZoom,
  clampCameraCenterKm,
  DISTANCE_VIEW_CULL_MARGIN_PX,
  initialCameraCenterKm,
  isScreenIntervalVisible,
  layoutVisibleDistanceRegion,
  panCameraByScreenPx,
  screenXToWorldKm,
  worldKmToScreenX,
  type DistanceCameraCommand,
} from "@/lib/solar-system/distance/distance-camera"
import type { DistanceUnitOrAll } from "@/lib/solar-system/distance/distance-units"
import {
  buildDistanceRuler,
  type DistanceRulerTick,
} from "@/lib/solar-system/distance/distance-ruler"
import {
  layoutVisibleStoryBeats,
  STORY_NOTE_FONT,
} from "@/lib/solar-system/distance/distance-story"
import type { DistanceCameraKmStore } from "@/lib/solar-system/distance/distance-camera-km"
import {
  bodyWorldKm,
  parentKmByCatalogId,
} from "@/lib/solar-system/distance/distance-measure"
import {
  DEFAULT_TRAVEL_PRESET_ID,
  findTravelSpeedPreset,
  lightSpeedMultiplierFromPreset,
  type LightSpeedMultiplier,
} from "@/lib/solar-system/distance/light-speed"
import {
  findCrossedAutoPauseStop,
  travelAutoPauseApproachKm,
  travelStopLeadKm,
  type TravelAutoPauseStop,
} from "@/lib/solar-system/distance/travel-auto-pause"
import {
  applyBodyTypePreset,
  filterSizeCanvasBodiesForDisplay,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import { sizeBodyKindToBodyClass } from "@/lib/solar-system/body-class"
import { exportFigureStyle } from "@/lib/export/export-appearance"
import { useExportStageAppearance } from "@/hooks/use-export-stage-appearance"
import { cn } from "@/lib/utils"

import {
  collectDistanceBodies,
  type DistanceBody,
  type SolarSystemJson,
  type SizePageModel,
} from "../-data"
import { BodyDisk } from "@/components/solar-system/body-disk"
import {
  gasGiantRingsForBody,
  gasGiantRingsForSrc,
} from "@/lib/solar-system/gas-giant-rings"
import {
  bodyDiskSrc,
  diskSrcKeepsRoundClip,
} from "@/lib/solar-system/placeholders"

import {
  DistanceDiskSlice,
  distanceDiskCenterX,
  distanceDiskDpr,
  distanceDiskUsesSlice,
} from "./distance-disk-slice"
import { LightSpeedParticles } from "./light-speed-particles"
import { LightSpeedPhoton } from "./light-speed-photon"

/**
 * Distance map (DOM, virtual camera):
 * - Horizontal position is km from the Sun, projected from `cameraCenterKm`.
 * - The map is not a wide scrolling element, so zoom is not capped by browser
 *   layout limits.
 * - Disk diameter uses true scale. Bodies under 1 CSS px use a transparent hit pad.
 */

const PROXY_DISK_DIAMETER_PX = 1
const PROXY_DISK_HIT_PAD_PX = 20
const PLANET_LABEL_GAP_ABOVE_DISK_PX = 50
const DISTANCE_INSIDE_LABEL_HORIZONTAL_COUNT = 3
const ORBIT_ZONE_MIN_HEIGHT_PX = 16
const PAN_TAP_THRESHOLD_PX = 5
const CAMERA_ANIMATION_MS = 420

type OrbitOverlayLayout = {
  zoneLeft: number
  zoneTop: number
  zoneWidth: number
  zoneHeight: number
  svgLeft: number
  svgTop: number
  svgWidth: number
  svgHeight: number
  lineX1Local: number
  lineYLocal: number
  lineX2Local: number
  lineY2Local: number
  strokeDasharray: string | undefined
  stroke: string
  strokeWidth: number
  strokeOpacity: number
  peri: OrbitApsisMarkerLayout | null
  apo: OrbitApsisMarkerLayout | null
}

type OrbitApsisMarkerLayout = {
  cx: number
  cy: number
  src: string
  drawDiameterPx: number
  isProxyDisk: boolean
  label: string
  labelLeft: number
  labelTop: number
}

type RegionView = {
  region: DistanceRegion
  y: number
  labelHeight: number
  segments: Array<{ x1: number; x2: number }>
  labels: Array<{ left: number; top: number; right: number }>
  innerTickX: number | null
  outerTickX: number | null
}

type MapView = {
  viewportW: number
  viewportH: number
  midY: number
  gutterLeft: number
  gutterRight: number
  gutterCenterX: number
  gutterWidth: number
}

type MeasureSpan = {
  leftKm: number
  rightKm: number
  label: string
}

type MeasureView = {
  x1: number
  x2: number
  label: string
}

type StoryNoteView = {
  id: string
  text: string
  left: number
  width: number
  highlighted: boolean
}

type DistanceScene = {
  items: DistanceLayoutItem[]
  orbit: OrbitOverlayLayout | null
  regions: RegionView[]
  ticks: DistanceRulerTick[]
  measure: MeasureView | null
  storyNotes: StoryNoteView[]
  view: MapView
}

const EMPTY_VIEW: MapView = {
  viewportW: 0,
  viewportH: 0,
  midY: 0,
  gutterLeft: 0,
  gutterRight: 0,
  gutterCenterX: 0,
  gutterWidth: 0,
}

const EMPTY_SCENE: DistanceScene = {
  items: [],
  orbit: null,
  regions: [],
  ticks: [],
  measure: null,
  storyNotes: [],
  view: EMPTY_VIEW,
}

let measureCtxSingleton: CanvasRenderingContext2D | null = null

function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null
  if (!measureCtxSingleton) {
    const c = document.createElement("canvas")
    measureCtxSingleton = c.getContext("2d")
  }
  return measureCtxSingleton
}

function expandRectToMinimumHitSize(
  rect: CanvasBodyLabelRect,
  minWidth = 44,
  minHeight = 32
): CanvasBodyLabelRect {
  const width = rect.right - rect.left
  const height = rect.bottom - rect.top
  const dx = Math.max(0, (minWidth - width) / 2)
  const dy = Math.max(0, (minHeight - height) / 2)
  return {
    left: rect.left - dx,
    top: rect.top - dy,
    right: rect.right + dx,
    bottom: rect.bottom + dy,
  }
}

type LayoutEntry = DistanceBody & {
  src: string
  trueDiameterPx: number
  drawDiameterPx: number
  isProxyDisk: boolean
}

type DistanceLayoutSource = {
  bodiesAll: DistanceBody[]
  entries: LayoutEntry[]
  worldKmById: Map<string, number>
  parents: Map<string, number>
}

/** Body disks and world km. Rebuilt when the catalog or size scale changes, not every camera frame. */
function buildDistanceLayoutSource(
  model: SizePageModel,
  json: SolarSystemJson,
  bodyDisplayFilter: SizeBodyDisplayFilter,
  pxPerKmSize: number
): DistanceLayoutSource {
  const bodiesAll = collectDistanceBodies(model, json)
  const bodiesFiltered = filterSizeCanvasBodiesForDisplay(
    bodiesAll,
    bodyDisplayFilter,
    Math.max(pxPerKmSize, Number.EPSILON),
    0
  ) as DistanceBody[]
  const parents = parentKmByCatalogId(bodiesAll)
  const entries: LayoutEntry[] = bodiesFiltered
    .map((b) => {
      const raw = b.row.diameterKm * pxPerKmSize
      const trueDiameterPx =
        Number.isFinite(raw) && raw > 0 ? raw : Number.EPSILON
      const isProxyDisk = trueDiameterPx < 1
      const drawDiameterPx = isProxyDisk
        ? PROXY_DISK_DIAMETER_PX
        : Math.max(0.25, trueDiameterPx)
      return {
        ...b,
        src: bodyDiskSrc(b.row.name, b.kind),
        trueDiameterPx,
        drawDiameterPx,
        isProxyDisk,
      }
    })
    .sort((a, b) => a.drawDiameterPx - b.drawDiameterPx)
  const worldKmById = new Map<string, number>()
  for (const entry of entries) {
    const km = bodyWorldKm(entry, parents)
    if (km != null) worldKmById.set(entry.canvasId, km)
  }
  return { bodiesAll, entries, worldKmById, parents }
}

/** Stop record for a toolbar jump, including bodies Pause at is not watching. */
function approachStopFromLayout(
  source: DistanceLayoutSource,
  canvasId: string
): TravelAutoPauseStop | null {
  const body = source.bodiesAll.find((item) => item.canvasId === canvasId)
  if (!body) return null
  const worldKm = bodyWorldKm(body, source.parents)
  if (worldKm == null || !Number.isFinite(worldKm)) return null
  return {
    canvasId: body.canvasId,
    name: body.row.name,
    kind: body.kind,
    worldKm,
    diameterKm: body.row.diameterKm,
  }
}

type DistanceLayoutItem = {
  canvasId: string
  name: string
  src: string
  cx: number
  cy: number
  drawDiameterPx: number
  isProxyDisk: boolean
  labelRect: CanvasBodyLabelRect
  labelHitRect: CanvasBodyLabelRect
  leader: DistanceLabelLeader | null
}

function LabelHitArea({
  canvasId,
  labelRect,
  hitRect,
  name,
  interactive,
  zIndex = 5,
}: {
  canvasId: string
  labelRect: CanvasBodyLabelRect
  hitRect: CanvasBodyLabelRect
  name: string
  interactive: boolean
  zIndex?: number
}) {
  const innerLeft = labelRect.left - hitRect.left
  const innerTop = labelRect.top - hitRect.top
  return (
    <div
      data-body-id={canvasId}
      className={cn(!interactive && "pointer-events-none")}
      style={{
        position: "absolute",
        left: hitRect.left,
        top: hitRect.top,
        width: hitRect.right - hitRect.left,
        height: hitRect.bottom - hitRect.top,
        zIndex,
        pointerEvents: interactive ? "auto" : "none",
        cursor: interactive ? "pointer" : "default",
      }}
    >
      <span
        className="whitespace-nowrap select-none"
        style={{
          position: "absolute",
          left: innerLeft,
          top: innerTop,
          font: CANVAS_BODY_LABEL_FONT_LARGE,
          color: "var(--export-font-color, #ffffff)",
          WebkitTextStroke: "3px var(--export-label-stroke, #000000)",
          paintOrder: "stroke fill",
          lineHeight: 1,
        }}
      >
        {name}
      </span>
    </div>
  )
}

function leaderPolylinePointsLocal(
  leader: DistanceLabelLeader,
  originLeft: number,
  originTop: number
): string {
  return leader.points
    .map((p) => `${p.x - originLeft},${p.y - originTop}`)
    .join(" ")
}

function DistanceLabelLeaderSvg({
  leader,
  zIndex = 1,
}: {
  leader: DistanceLabelLeader
  zIndex?: number
}) {
  const xs = leader.points.map((p) => p.x)
  const ys = leader.points.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const pad = 6
  const left = minX - pad
  const top = minY - pad
  const width = Math.max(1, maxX - minX + 2 * pad)
  const height = Math.max(1, maxY - minY + 2 * pad)
  const points = leaderPolylinePointsLocal(leader, left, top)

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute overflow-visible"
      style={{ left, top, width, height, zIndex }}
      viewBox={`0 0 ${width} ${height}`}
    >
      <polyline
        fill="none"
        points={points}
        stroke="var(--export-label-stroke, #000000)"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        fill="none"
        points={points}
        stroke="var(--export-font-color, #ffffff)"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function DistanceBodyLayers({
  item,
  interactive,
  selected,
  viewportW,
  viewportH,
  stackBase = 5,
}: {
  item: DistanceLayoutItem
  interactive: boolean
  selected: boolean
  viewportW: number
  viewportH: number
  stackBase?: number
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const pe: CSSProperties["pointerEvents"] = interactive ? "auto" : "none"
  const cursor: CSSProperties["cursor"] = interactive ? "pointer" : "default"
  const D = item.drawDiameterPx
  const r = D / 2
  const halfPad = PROXY_DISK_HIT_PAD_PX / 2
  const indicatorSize = Math.max(18, D + Math.max(8, Math.min(20, D * 0.16)))
  const indicatorStyle: CSSProperties = {
    position: "absolute",
    left: item.cx - indicatorSize / 2,
    top: item.cy - indicatorSize / 2,
    width: indicatorSize,
    height: indicatorSize,
    pointerEvents: "none",
    zIndex: stackBase + 20,
  }

  if (
    !item.isProxyDisk &&
    distanceDiskUsesSlice(item.drawDiameterPx, distanceDiskDpr())
  ) {
    return (
      <>
        <DistanceDiskSlice
          src={item.src}
          name={item.name}
          canvasId={item.canvasId}
          cx={item.cx}
          cy={item.cy}
          diameterPx={item.drawDiameterPx}
          viewportW={viewportW}
          viewportH={viewportH}
          selected={selected}
          interactive={interactive}
          stackBase={stackBase}
        />
        {item.leader ? (
          <DistanceLabelLeaderSvg leader={item.leader} zIndex={stackBase + 1} />
        ) : null}
        <LabelHitArea
          canvasId={item.canvasId}
          labelRect={item.labelRect}
          hitRect={item.labelHitRect}
          name={item.name}
          interactive={interactive}
          zIndex={stackBase + 5}
        />
      </>
    )
  }

  if (item.isProxyDisk) {
    return (
      <>
        {selected ? <SelectionIndicator style={indicatorStyle} /> : null}
        <div
          data-body-id={item.canvasId}
          className={cn(!interactive && "pointer-events-none")}
          style={{
            position: "absolute",
            left: item.cx - halfPad,
            top: item.cy - halfPad,
            width: PROXY_DISK_HIT_PAD_PX,
            height: PROXY_DISK_HIT_PAD_PX,
            pointerEvents: pe,
            cursor,
            zIndex: stackBase,
          }}
          aria-hidden
        />
        {item.leader ? (
          <DistanceLabelLeaderSvg leader={item.leader} zIndex={stackBase + 1} />
        ) : null}
        <LabelHitArea
          canvasId={item.canvasId}
          labelRect={item.labelRect}
          hitRect={item.labelHitRect}
          name={item.name}
          interactive={interactive}
          zIndex={stackBase + 5}
        />
      </>
    )
  }

  const rings = gasGiantRingsForBody(item.name, item.src)
  const roundClip = !rings && diskSrcKeepsRoundClip(item.src)
  const diskStyle = {
    position: "absolute" as const,
    left: item.cx - r,
    top: item.cy - r,
    width: D,
    height: D,
    borderRadius: roundClip ? "50%" : undefined,
    pointerEvents: pe,
    cursor,
    zIndex: stackBase,
  }

  return (
    <>
      {selected ? <SelectionIndicator style={indicatorStyle} /> : null}
      {!imgFailed ? (
        <BodyDisk
          name={item.name}
          src={item.src}
          decoding="async"
          data-body-id={item.canvasId}
          className={cn(
            roundClip ? "object-cover" : "object-contain",
            !interactive && "pointer-events-none"
          )}
          imgClassName="size-full"
          style={diskStyle}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div
          data-body-id={item.canvasId}
          className={cn(!interactive && "pointer-events-none")}
          style={{
            ...diskStyle,
            backgroundColor: "rgba(128, 128, 128, 0.45)",
          }}
          aria-hidden
        />
      )}
      {item.leader ? (
        <DistanceLabelLeaderSvg leader={item.leader} zIndex={stackBase + 1} />
      ) : null}
      <LabelHitArea
        canvasId={item.canvasId}
        labelRect={item.labelRect}
        hitRect={item.labelHitRect}
        name={item.name}
        interactive={interactive}
        zIndex={stackBase + 5}
      />
    </>
  )
}

function SelectionIndicator({ style }: { style: CSSProperties }) {
  return (
    <span
      aria-hidden
      className="absolute animate-pulse rounded-full border-2 border-sky-400/90 shadow-[0_0_18px_rgba(56,189,248,0.55)]"
      style={style}
    />
  )
}

function OrbitUnderlay({ overlay }: { overlay: OrbitOverlayLayout }) {
  const strokeOpacity = overlay.strokeOpacity > 0 ? overlay.strokeOpacity : 0.45
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute bg-[rgba(255,255,255,0.04)]"
        style={{
          left: overlay.zoneLeft,
          top: overlay.zoneTop,
          width: overlay.zoneWidth,
          height: overlay.zoneHeight,
          zIndex: 0,
        }}
      />
      <svg
        aria-hidden
        className="pointer-events-none absolute overflow-visible"
        style={{
          left: overlay.svgLeft,
          top: overlay.svgTop,
          width: overlay.svgWidth,
          height: overlay.svgHeight,
          zIndex: 1,
        }}
        viewBox={`0 0 ${overlay.svgWidth} ${overlay.svgHeight}`}
      >
        <line
          x1={overlay.lineX1Local}
          y1={overlay.lineYLocal}
          x2={overlay.lineX2Local}
          y2={overlay.lineY2Local}
          stroke={overlay.stroke}
          strokeWidth={overlay.strokeWidth}
          strokeOpacity={strokeOpacity}
          strokeDasharray={overlay.strokeDasharray}
          strokeLinecap="round"
        />
      </svg>
    </>
  )
}

function OrbitApsisDiskDecor({
  marker,
  zDisk,
  zLabel,
}: {
  marker: OrbitApsisMarkerLayout
  zDisk: number
  zLabel: number
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const D = marker.drawDiameterPx
  const r = D / 2

  if (marker.isProxyDisk) {
    return (
      <>
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-full bg-white/15 ring-1 ring-white/25"
          style={{
            left: marker.cx - r,
            top: marker.cy - r,
            width: D,
            height: D,
            opacity: 0.75,
            zIndex: zDisk,
          }}
        />
        <span
          aria-hidden
          className="pointer-events-none whitespace-nowrap select-none"
          style={{
            position: "absolute",
            left: marker.labelLeft,
            top: marker.labelTop,
            font: CANVAS_BODY_LABEL_FONT_LARGE,
            color: "var(--export-font-color, #ffffff)",
            WebkitTextStroke: "3px var(--export-label-stroke, #000000)",
            paintOrder: "stroke fill",
            lineHeight: 1,
            zIndex: zLabel,
          }}
        >
          {marker.label}
        </span>
      </>
    )
  }

  const rings = gasGiantRingsForSrc(marker.src)
  const roundClip = !rings && diskSrcKeepsRoundClip(marker.src)
  const diskStyle: CSSProperties = {
    position: "absolute",
    left: marker.cx - r,
    top: marker.cy - r,
    width: D,
    height: D,
    borderRadius: roundClip ? "50%" : undefined,
    opacity: 0.75,
    pointerEvents: "none",
    zIndex: zDisk,
  }

  return (
    <>
      {!imgFailed ? (
        <BodyDisk
          src={marker.src}
          decoding="async"
          className={
            roundClip
              ? "pointer-events-none object-cover"
              : "pointer-events-none object-contain"
          }
          imgClassName="size-full"
          style={diskStyle}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div
          aria-hidden
          className="pointer-events-none"
          style={{
            ...diskStyle,
            backgroundColor: "rgba(128, 128, 128, 0.45)",
          }}
        />
      )}
      <span
        aria-hidden
        className="pointer-events-none whitespace-nowrap select-none"
        style={{
          position: "absolute",
          left: marker.labelLeft,
          top: marker.labelTop,
          font: CANVAS_BODY_LABEL_FONT_LARGE,
          color: "var(--export-font-color, #ffffff)",
          WebkitTextStroke: "3px var(--export-label-stroke, #000000)",
          paintOrder: "stroke fill",
          lineHeight: 1,
          zIndex: zLabel,
        }}
      >
        {marker.label}
      </span>
    </>
  )
}

function OrbitApsisMarkers({ overlay }: { overlay: OrbitOverlayLayout }) {
  return (
    <>
      {overlay.peri ? (
        <OrbitApsisDiskDecor marker={overlay.peri} zDisk={6} zLabel={7} />
      ) : null}
      {overlay.apo ? (
        <OrbitApsisDiskDecor marker={overlay.apo} zDisk={6} zLabel={7} />
      ) : null}
    </>
  )
}

const REGION_STRIP_TICK_HALF_PX = 8
const REGION_STRIP_LINE_HIT_HALF_PX = 14

function DistanceRegionStrip({
  view,
  selected,
  interactive,
}: {
  view: RegionView
  selected: boolean
  interactive: boolean
}) {
  const baseStyle = BODY_CLASS_STYLE[view.region.strokeBodyClass]
  const dashArr =
    baseStyle.dash.length > 0 ? baseStyle.dash.join(" ") : undefined
  const stroke = selected ? "#38bdf8" : baseStyle.color
  const strokeWidth = selected
    ? Math.max(baseStyle.width, 1.25)
    : baseStyle.width
  const strokeOpacityUse = selected ? 0.95 : 0.82
  const rid = view.region.canvasId
  const xs = [
    ...view.segments.flatMap((seg) => [seg.x1, seg.x2]),
    view.innerTickX,
    view.outerTickX,
  ].filter((n): n is number => n != null)
  if (xs.length === 0) return null
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const svgPad = 1
  const svgLeft = minX - svgPad
  const svgTop = view.y - REGION_STRIP_TICK_HALF_PX
  const svgWidth = Math.max(1, maxX - minX + 2 * svgPad)
  const svgHeight = 2 * REGION_STRIP_TICK_HALF_PX
  const midLocal = view.y - svgTop

  return (
    <>
      <svg
        aria-hidden
        className="pointer-events-none absolute overflow-visible"
        style={{
          left: svgLeft,
          top: svgTop,
          width: svgWidth,
          height: svgHeight,
          zIndex: 3,
        }}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      >
        {view.segments.map((seg, i) => (
          <line
            key={`${rid}-seg-${i}`}
            x1={seg.x1 - svgLeft}
            y1={midLocal}
            x2={seg.x2 - svgLeft}
            y2={midLocal}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeOpacity={strokeOpacityUse}
            strokeDasharray={dashArr}
            strokeLinecap="round"
          />
        ))}
        {view.innerTickX != null ? (
          <line
            x1={view.innerTickX - svgLeft}
            y1={midLocal - REGION_STRIP_TICK_HALF_PX + 2}
            x2={view.innerTickX - svgLeft}
            y2={midLocal + REGION_STRIP_TICK_HALF_PX - 2}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeOpacity={strokeOpacityUse}
            strokeLinecap="round"
          />
        ) : null}
        {view.outerTickX != null ? (
          <line
            x1={view.outerTickX - svgLeft}
            y1={midLocal - REGION_STRIP_TICK_HALF_PX + 2}
            x2={view.outerTickX - svgLeft}
            y2={midLocal + REGION_STRIP_TICK_HALF_PX - 2}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeOpacity={strokeOpacityUse}
            strokeLinecap="round"
          />
        ) : null}
      </svg>
      {interactive
        ? view.segments.map((seg, i) => (
            <div
              key={`${rid}-line-hit-${i}`}
              data-body-id={rid}
              aria-hidden
              className="absolute bg-transparent"
              style={{
                left: seg.x1,
                top: view.y - REGION_STRIP_LINE_HIT_HALF_PX,
                width: Math.max(1, seg.x2 - seg.x1),
                height: 2 * REGION_STRIP_LINE_HIT_HALF_PX,
                zIndex: 3,
                cursor: "pointer",
              }}
            />
          ))
        : null}
      {view.labels.map((lb, i) => (
        <div
          key={`${rid}-lbl-${i}`}
          data-body-id={rid}
          className={cn(
            !interactive && "pointer-events-none",
            selected &&
              "rounded-md ring-2 ring-sky-400/90 ring-offset-2 ring-offset-transparent"
          )}
          style={{
            position: "absolute",
            left: lb.left,
            top: lb.top,
            width: Math.max(44, lb.right - lb.left),
            height: Math.max(32, view.labelHeight),
            zIndex: 4,
            pointerEvents: interactive ? "auto" : "none",
            cursor: interactive ? "pointer" : "default",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            className="whitespace-nowrap select-none"
            style={{
              font: CANVAS_BODY_LABEL_FONT_LARGE,
              color: selected ? "#7dd3fc" : "var(--export-font-color, #ffffff)",
              WebkitTextStroke: selected
                ? "3px #0c4a6e"
                : "3px var(--export-label-stroke, #000000)",
              paintOrder: "stroke fill",
              lineHeight: 1,
            }}
          >
            {view.region.label}
          </span>
        </div>
      ))}
    </>
  )
}

function DistanceRulerOverlay({
  ticks,
  gutterLeft,
  gutterRight,
  top,
}: {
  ticks: DistanceRulerTick[]
  gutterLeft: number
  gutterRight: number
  top: number
}) {
  if (ticks.length === 0 || gutterRight <= gutterLeft) return null
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-[2]"
      style={{
        left: gutterLeft,
        width: gutterRight - gutterLeft,
        top,
        height: 36,
      }}
    >
      {ticks.map((tick, index) => {
        const local = tick.screenX - gutterLeft
        if (local < -8 || local > gutterRight - gutterLeft + 8) return null
        return (
          <div key={index} className="absolute top-0" style={{ left: local }}>
            <div
              className={cn(
                "absolute -translate-x-1/2",
                tick.emphasis
                  ? "h-4 w-0.5 bg-sky-300"
                  : tick.major
                    ? "h-3 w-px bg-white/35"
                    : "top-1 h-1.5 w-px bg-white/20"
              )}
            />
            {tick.label ? (
              <span
                className={cn(
                  "absolute top-3.5 left-1/2 -translate-x-1/2 font-jetbrains-mono text-[10px] whitespace-nowrap",
                  tick.emphasis ? "font-semibold text-sky-200" : "text-white/55"
                )}
              >
                {tick.label}
              </span>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

/** Space between story-card text and the highlight ring. */
const STORY_NOTE_CARD_PAD_X_PX = 12
const STORY_NOTE_CARD_PAD_Y_PX = 8

function DistanceStoryNotes({
  notes,
  top,
  transparentBackground = false,
}: {
  notes: StoryNoteView[]
  top: number
  transparentBackground?: boolean
}) {
  if (notes.length === 0) return null
  return (
    <>
      {notes.map((note) => (
        <p
          key={note.id}
          data-story-id={note.id}
          className={cn(
            "pointer-events-none absolute z-[6] m-0 text-left text-sm leading-snug font-medium text-slate-100",
            note.highlighted &&
              "rounded-md bg-sky-400/10 ring-1 ring-sky-300/55"
          )}
          style={{
            left: note.highlighted
              ? note.left - STORY_NOTE_CARD_PAD_X_PX
              : note.left,
            top: note.highlighted ? top - STORY_NOTE_CARD_PAD_Y_PX : top,
            width: note.width,
            boxSizing: note.highlighted ? "content-box" : undefined,
            padding: note.highlighted
              ? `${STORY_NOTE_CARD_PAD_Y_PX}px ${STORY_NOTE_CARD_PAD_X_PX}px`
              : undefined,
            textShadow: transparentBackground
              ? undefined
              : "0 1px 2px #000000, 0 0 14px rgba(2, 6, 23, 0.95)",
          }}
        >
          {note.text}
        </p>
      ))}
    </>
  )
}

function MeasureBracket({
  measure,
  viewportW,
  midY,
}: {
  measure: MeasureView
  viewportW: number
  midY: number
}) {
  const minX = Math.min(measure.x1, measure.x2)
  const maxX = Math.max(measure.x1, measure.x2)
  const vis1 = Math.max(8, minX)
  const vis2 = Math.min(viewportW - 8, maxX)
  const showLine = vis2 - vis1 > 2
  const labelX = Math.min(viewportW - 24, Math.max(24, (minX + maxX) / 2))
  const y = midY + 108

  return (
    <div className="pointer-events-none absolute inset-0 z-[8]" aria-hidden>
      {showLine ? (
        <div
          className="absolute h-px bg-sky-300/80"
          style={{ left: vis1, width: vis2 - vis1, top: y }}
        />
      ) : null}
      {minX >= 0 && minX <= viewportW ? (
        <div
          className="absolute w-px bg-sky-300/80"
          style={{ left: minX, top: y - 8, height: 16 }}
        />
      ) : null}
      {maxX >= 0 && maxX <= viewportW ? (
        <div
          className="absolute w-px bg-sky-300/80"
          style={{ left: maxX, top: y - 8, height: 16 }}
        />
      ) : null}
      <div
        className="absolute max-w-[16rem] -translate-x-1/2 rounded-full border border-sky-400/40 bg-[#020617]/90 px-2.5 py-1 text-center text-[11px] leading-snug text-slate-100 shadow-lg"
        style={{ left: labelX, top: y + 8 }}
      >
        {measure.label}
      </div>
    </div>
  )
}

function clampLine(x: number, viewportW: number): number {
  return Math.min(viewportW + 40, Math.max(-40, x))
}

export function DistanceCanvas({
  model,
  json,
  onBodySelect,
  selectedBodyId = null,
  bodyDisplayFilter = applyBodyTypePreset("planets"),
  pxPerKmSize,
  pxPerKmDistance,
  orbitOn = false,
  cameraKmStore,
  travelActive = false,
  travelPaused = false,
  travelKm = null,
  travelKmPerSecond = 0,
  travelPresetId = DEFAULT_TRAVEL_PRESET_ID,
  travelEndKm = 0,
  onTravelReachedEnd,
  autoPauseStops = [],
  onTravelAutoPause,
  storyOn = true,
  pausedStoryId = null,
  onPinchZoomStart,
  onPinchZoomTo,
  onPinchZoomEnd,
  onWheelZoomStep,
  cameraCommand = null,
  rulerUnit = "km",
  measureSpan = null,
  measureArmed = false,
  onMeasurePick,
  measureBanner = null,
  embedded = false,
  transparentBackground = false,
}: {
  model: SizePageModel
  json: SolarSystemJson
  onBodySelect?: (bodyId: string | null) => void
  selectedBodyId?: string | null
  bodyDisplayFilter?: SizeBodyDisplayFilter
  pxPerKmSize: number
  pxPerKmDistance: number
  orbitOn?: boolean
  /** HUD readouts subscribe to this. Travel frames are throttled inside the store. */
  cameraKmStore: DistanceCameraKmStore
  travelActive?: boolean
  travelPaused?: boolean
  /** When set, freeze travel at this camera km. Used by teacher animation export. */
  travelKm?: number | null
  travelKmPerSecond?: number
  /** Active travel speed. Picks the ship image and how far its nose sticks out. */
  travelPresetId?: string
  /** Stop travel when the camera center reaches this km. */
  travelEndKm?: number
  onTravelReachedEnd?: () => void
  /** Ordered stops. The trip pauses at the first one it crosses. */
  autoPauseStops?: readonly TravelAutoPauseStop[]
  onTravelAutoPause?: (stop: TravelAutoPauseStop) => void
  /** Story notes in the gaps. On unless the sidebar hides them. */
  storyOn?: boolean
  /** Story note the trip is paused on. That note stays visible. */
  pausedStoryId?: string | null
  onPinchZoomStart?: () => void
  onPinchZoomTo?: (factor: number) => void
  onPinchZoomEnd?: () => void
  onWheelZoomStep?: (direction: 1 | -1) => void
  cameraCommand?: DistanceCameraCommand | null
  rulerUnit?: DistanceUnitOrAll
  measureSpan?: MeasureSpan | null
  measureArmed?: boolean
  onMeasurePick?: (bodyId: string | null) => void
  measureBanner?: {
    text: string
    actionLabel: string
    onAction: () => void
  } | null
  embedded?: boolean
  transparentBackground?: boolean
}) {
  const insets = useSidebarHorizontalInsetPx()
  const layoutSource = useMemo(
    () =>
      buildDistanceLayoutSource(model, json, bodyDisplayFilter, pxPerKmSize),
    [bodyDisplayFilter, json, model, pxPerKmSize]
  )
  const layoutSourceRef = useRef(layoutSource)
  layoutSourceRef.current = layoutSource
  const wrapperRef = useRef<HTMLDivElement>(null)
  useExportStageAppearance(wrapperRef)
  const cameraRef = useRef(0)
  const cameraReadyRef = useRef(false)
  const homeFollowPxRef = useRef(false)
  const homeFollowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const zoomAnchorRef = useRef<{ km: number; screenX: number } | null>(null)
  const clearZoomAnchorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  )
  const animRef = useRef<number | null>(null)
  const appliedCommandTokenRef = useRef<number | null>(null)
  const pendingCommandRef = useRef<DistanceCameraCommand | null>(null)
  const gutterRef = useRef({ width: 0, centerX: 0 })
  const panRef = useRef<{
    pointerId: number
    startX: number
    originCamera: number
    moved: boolean
    bodyId: string | null
  } | null>(null)

  const [grabbing, setGrabbing] = useState(false)
  const [scene, setScene] = useState<DistanceScene>(EMPTY_SCENE)

  const pxPerKmSizeRef = useRef(pxPerKmSize)
  const pxPerKmDistanceRef = useRef(pxPerKmDistance)
  const orbitOnRef = useRef(orbitOn)
  const selectedBodyIdRef = useRef(selectedBodyId)
  const cameraKmStoreRef = useRef(cameraKmStore)
  const notifyImmediateRef = useRef(true)
  const layingOutRef = useRef(false)
  const applyCameraCommandRef = useRef<
    (command: DistanceCameraCommand) => void
  >(() => {})
  const travelActiveRef = useRef(travelActive)
  const travelPausedRef = useRef(travelPaused)
  const travelKmRef = useRef(travelKm)
  const travelKmPerSecondRef = useRef(travelKmPerSecond)
  const travelEndKmRef = useRef(travelEndKm)
  const onTravelReachedEndRef = useRef(onTravelReachedEnd)
  const autoPauseStopsRef = useRef(autoPauseStops)
  const onTravelAutoPauseRef = useRef(onTravelAutoPause)
  const storyOnRef = useRef(storyOn)
  const pausedStoryIdRef = useRef(pausedStoryId)
  const lastAutoPausedStopIdRef = useRef<string | null>(null)
  const pausedApproachKmRef = useRef<number | null>(null)
  /** Toolbar landing that is not in the current Pause-at list. */
  const pinnedApproachStopRef = useRef<TravelAutoPauseStop | null>(null)
  const travelFrontInsetPxRef = useRef(0)
  const travelLightMultipleRef = useRef<LightSpeedMultiplier | null>(null)
  const onPinchZoomStartRef = useRef(onPinchZoomStart)
  const onPinchZoomToRef = useRef(onPinchZoomTo)
  const onPinchZoomEndRef = useRef(onPinchZoomEnd)
  const onWheelZoomStepRef = useRef(onWheelZoomStep)
  const rulerUnitRef = useRef(rulerUnit)
  const measureSpanRef = useRef(measureSpan)
  const measureArmedRef = useRef(measureArmed)
  const onMeasurePickRef = useRef(onMeasurePick)
  const onBodySelectRef = useRef(onBodySelect)
  const insetsRef = useRef(insets)
  const syncLayoutRef = useRef<() => void>(() => {})

  pxPerKmSizeRef.current = pxPerKmSize
  pxPerKmDistanceRef.current = pxPerKmDistance
  orbitOnRef.current = orbitOn
  selectedBodyIdRef.current = selectedBodyId
  cameraKmStoreRef.current = cameraKmStore
  travelActiveRef.current = travelActive
  travelPausedRef.current = travelPaused || travelKm != null
  travelKmRef.current = travelKm
  travelKmPerSecondRef.current = travelKmPerSecond
  const travelPreset = findTravelSpeedPreset(travelPresetId)
  travelFrontInsetPxRef.current = travelPreset.craft.frontInsetPx
  travelLightMultipleRef.current = travelActive
    ? lightSpeedMultiplierFromPreset(travelPreset)
    : null
  travelEndKmRef.current = travelEndKm
  onTravelReachedEndRef.current = onTravelReachedEnd
  autoPauseStopsRef.current = autoPauseStops
  onTravelAutoPauseRef.current = onTravelAutoPause
  storyOnRef.current = storyOn
  pausedStoryIdRef.current = pausedStoryId
  rulerUnitRef.current = rulerUnit
  measureSpanRef.current = measureSpan
  measureArmedRef.current = measureArmed
  onMeasurePickRef.current = onMeasurePick
  onBodySelectRef.current = onBodySelect
  insetsRef.current = insets

  const stopAnimation = useCallback(() => {
    if (animRef.current != null) {
      cancelAnimationFrame(animRef.current)
      animRef.current = null
    }
  }, [])

  const clampCamera = useCallback((km: number) => {
    return clampCameraCenterKm(
      km,
      gutterRef.current.width,
      DISTANCE_CANVAS_BASE_INSET_PX,
      pxPerKmDistanceRef.current
    )
  }, [])

  const animateCameraTo = useCallback(
    (targetKm: number) => {
      stopAnimation()
      const start = cameraRef.current
      const target = clampCamera(targetKm)
      const t0 = performance.now()
      const step = (now: number) => {
        const u = Math.min(1, (now - t0) / CAMERA_ANIMATION_MS)
        const eased = 1 - (1 - u) ** 3
        cameraRef.current = clampCamera(start + (target - start) * eased)
        syncLayoutRef.current()
        if (u < 1) animRef.current = requestAnimationFrame(step)
        else animRef.current = null
      }
      animRef.current = requestAnimationFrame(step)
    },
    [clampCamera, stopAnimation]
  )

  const applyCameraCommand = useCallback(
    (command: DistanceCameraCommand) => {
      if (!(gutterRef.current.width > 0)) {
        pendingCommandRef.current = command
        return
      }
      stopAnimation()
      cameraReadyRef.current = true
      lastAutoPausedStopIdRef.current = null
      pinnedApproachStopRef.current = null
      const playing = travelActiveRef.current && !travelPausedRef.current
      if (command.type === "home") {
        cameraRef.current = initialCameraCenterKm(
          gutterRef.current.width,
          DISTANCE_CANVAS_BASE_INSET_PX,
          pxPerKmDistanceRef.current
        )
        if (homeFollowTimerRef.current != null) {
          clearTimeout(homeFollowTimerRef.current)
          homeFollowTimerRef.current = null
        }
        homeFollowPxRef.current = command.followScale === true
        if (command.followScale) {
          homeFollowTimerRef.current = setTimeout(() => {
            homeFollowPxRef.current = false
            homeFollowTimerRef.current = null
          }, 500)
        }
        syncLayoutRef.current()
        return
      }
      homeFollowPxRef.current = false
      if (command.approachStopId) {
        lastAutoPausedStopIdRef.current = command.approachStopId
        pinnedApproachStopRef.current = approachStopFromLayout(
          layoutSourceRef.current,
          command.approachStopId
        )
        pausedApproachKmRef.current = clampCamera(command.km)
      }
      const behavior = playing ? "instant" : command.behavior
      if (behavior === "instant") {
        cameraRef.current = clampCamera(command.km)
        syncLayoutRef.current()
        return
      }
      animateCameraTo(command.km)
    },
    [animateCameraTo, clampCamera, stopAnimation]
  )

  applyCameraCommandRef.current = applyCameraCommand

  const setZoomAnchor = useCallback((center: PinchZoomCenter) => {
    const px = pxPerKmDistanceRef.current
    if (!(px > 0)) return
    zoomAnchorRef.current = {
      km: screenXToWorldKm(
        center.offsetX,
        cameraRef.current,
        gutterRef.current.centerX,
        px
      ),
      screenX: center.offsetX,
    }
    homeFollowPxRef.current = false
  }, [])

  useLayoutEffect(() => {
    onPinchZoomStartRef.current = onPinchZoomStart
    onPinchZoomToRef.current = onPinchZoomTo
    onPinchZoomEndRef.current = onPinchZoomEnd
    onWheelZoomStepRef.current = onWheelZoomStep
  }, [onPinchZoomStart, onPinchZoomTo, onPinchZoomEnd, onWheelZoomStep])

  const travelLocksMap = travelActive && !travelPaused

  usePinchZoom(wrapperRef, {
    enabled: Boolean(onPinchZoomTo) && !travelLocksMap,
    wheelZoomShiftKey: true,
    wheelZoomCtrlKey: true,
    onGestureStart: (center) => {
      panRef.current = null
      setGrabbing(false)
      setZoomAnchor(center)
      onPinchZoomStartRef.current?.()
    },
    onZoomTo: (factor, center) => {
      if (zoomAnchorRef.current) {
        zoomAnchorRef.current = {
          ...zoomAnchorRef.current,
          screenX: center.offsetX,
        }
      }
      onPinchZoomToRef.current?.(factor)
    },
    onGestureEnd: () => {
      if (clearZoomAnchorTimerRef.current != null) {
        clearTimeout(clearZoomAnchorTimerRef.current)
      }
      clearZoomAnchorTimerRef.current = setTimeout(() => {
        zoomAnchorRef.current = null
        clearZoomAnchorTimerRef.current = null
      }, 200)
      onPinchZoomEndRef.current?.()
    },
    onWheelZoomStep: (direction, center) => {
      setZoomAnchor(center)
      onWheelZoomStepRef.current?.(direction)
    },
  })

  useLayoutEffect(() => {
    const px = pxPerKmDistance
    pxPerKmDistanceRef.current = px
    if (!cameraReadyRef.current || !(gutterRef.current.width > 0)) {
      syncLayoutRef.current()
      return
    }
    const anchor = zoomAnchorRef.current
    if (anchor && px > 0) {
      cameraRef.current = clampCamera(
        anchorCameraAfterZoom({
          anchorKm: anchor.km,
          anchorScreenX: anchor.screenX,
          gutterCenterX: gutterRef.current.centerX,
          pxPerKmDistance: px,
        })
      )
      homeFollowPxRef.current = false
    } else if (homeFollowPxRef.current && px > 0) {
      cameraRef.current = initialCameraCenterKm(
        gutterRef.current.width,
        DISTANCE_CANVAS_BASE_INSET_PX,
        px
      )
      homeFollowPxRef.current = false
    } else {
      cameraRef.current = clampCamera(cameraRef.current)
    }
    syncLayoutRef.current()
  }, [clampCamera, pxPerKmDistance])

  useLayoutEffect(() => {
    if (!cameraCommand) return
    if (appliedCommandTokenRef.current === cameraCommand.token) return
    appliedCommandTokenRef.current = cameraCommand.token
    applyCameraCommand(cameraCommand)
  }, [applyCameraCommand, cameraCommand])

  useLayoutEffect(() => {
    if (travelKm == null) return
    cameraRef.current = clampCamera(travelKm)
    syncLayoutRef.current()
  }, [clampCamera, travelKm])

  useLayoutEffect(() => {
    if (!travelActive || travelPaused || travelKm != null) return
    let raf = 0
    let last = performance.now()
    let ended = false
    const tick = (now: number) => {
      if (ended) return
      const dt = Math.min(0.08, Math.max(0, (now - last) / 1000))
      last = now
      if (animRef.current != null) {
        raf = requestAnimationFrame(tick)
        return
      }
      const px = pxPerKmDistanceRef.current
      const width = gutterRef.current.width
      if (!(px > 0) || !(width > 0)) {
        raf = requestAnimationFrame(tick)
        return
      }
      const prevKm = cameraRef.current
      const km = prevKm + travelKmPerSecondRef.current * dt
      const leadKmForStop = (stop: TravelAutoPauseStop) =>
        travelStopLeadKm(stop, {
          pxPerKmSize: pxPerKmSizeRef.current,
          pxPerKmDistance: px,
          frontInsetPx: travelFrontInsetPxRef.current,
        })
      const crossed = findCrossedAutoPauseStop(
        autoPauseStopsRef.current,
        prevKm,
        km,
        lastAutoPausedStopIdRef.current,
        leadKmForStop
      )
      if (crossed) {
        const approachKm = clampCameraCenterKm(
          travelAutoPauseApproachKm(crossed.worldKm, leadKmForStop(crossed)),
          width,
          DISTANCE_CANVAS_BASE_INSET_PX,
          px
        )
        cameraRef.current = approachKm
        pausedApproachKmRef.current = approachKm
        lastAutoPausedStopIdRef.current = crossed.canvasId
        syncLayoutRef.current()
        ended = true
        onTravelAutoPauseRef.current?.(crossed)
        return
      }
      const endKm = travelEndKmRef.current
      if (endKm > 0 && km >= endKm) {
        cameraRef.current = clampCameraCenterKm(
          endKm,
          width,
          DISTANCE_CANVAS_BASE_INSET_PX,
          px
        )
        syncLayoutRef.current()
        ended = true
        onTravelReachedEndRef.current?.()
        return
      }
      cameraRef.current = clampCameraCenterKm(
        km,
        width,
        DISTANCE_CANVAS_BASE_INSET_PX,
        px
      )
      notifyImmediateRef.current = false
      syncLayoutRef.current()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      ended = true
      cancelAnimationFrame(raf)
    }
  }, [travelActive, travelKm, travelPaused])

  useLayoutEffect(() => {
    if (!travelActive) {
      lastAutoPausedStopIdRef.current = null
      pausedApproachKmRef.current = null
      pinnedApproachStopRef.current = null
    }
  }, [travelActive])

  useLayoutEffect(() => {
    if (!travelActive || !travelPaused) {
      if (!travelPaused) pausedApproachKmRef.current = null
      return
    }
    const stopId = lastAutoPausedStopIdRef.current
    const anchored = pausedApproachKmRef.current
    if (stopId == null || anchored == null) return
    const px = pxPerKmDistance
    const width = gutterRef.current.width
    if (!(px > 0) || !(width > 0)) return
    const deltaPx = Math.abs(cameraRef.current - anchored) * px
    if (deltaPx > 2) return
    const pinned = pinnedApproachStopRef.current
    const stop =
      autoPauseStopsRef.current.find((item) => item.canvasId === stopId) ??
      (pinned?.canvasId === stopId ? pinned : null)
    if (!stop) return
    const leadKm = travelStopLeadKm(stop, {
      pxPerKmSize,
      pxPerKmDistance: px,
      frontInsetPx: travelFrontInsetPxRef.current,
    })
    const next = clampCameraCenterKm(
      travelAutoPauseApproachKm(stop.worldKm, leadKm),
      width,
      DISTANCE_CANVAS_BASE_INSET_PX,
      px
    )
    pausedApproachKmRef.current = next
    if (next === cameraRef.current) return
    cameraRef.current = next
    syncLayoutRef.current()
  }, [pxPerKmDistance, pxPerKmSize, travelActive, travelPaused, travelPresetId])

  const syncLayout = useCallback(() => {
    if (layingOutRef.current) return
    const immediate = notifyImmediateRef.current
    notifyImmediateRef.current = true
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const viewportW = wrapper.clientWidth ?? 0
    const viewportH = wrapper.clientHeight ?? 0
    if (viewportW < 16 || viewportH < 16) return
    const ctx = getMeasureCtx()
    if (!ctx) return
    layingOutRef.current = true
    try {
      const liveInsets = insetsRef.current
      const gutterLeft = Math.max(0, liveInsets.left)
      const gutterRight = Math.max(gutterLeft + 1, viewportW - liveInsets.right)
      const gutterWidth = gutterRight - gutterLeft
      const gutterCenterX = gutterLeft + gutterWidth / 2
      gutterRef.current = { width: gutterWidth, centerX: gutterCenterX }

      const pxD = pxPerKmDistanceRef.current
      if (!cameraReadyRef.current && pxD > 0) {
        cameraRef.current = initialCameraCenterKm(
          gutterWidth,
          DISTANCE_CANVAS_BASE_INSET_PX,
          pxD
        )
        cameraReadyRef.current = true
      }
      const pending = pendingCommandRef.current
      if (pending && gutterWidth > 0) {
        pendingCommandRef.current = null
        applyCameraCommandRef.current(pending)
      }
      if (pxD > 0) {
        cameraRef.current = clampCameraCenterKm(
          cameraRef.current,
          gutterWidth,
          DISTANCE_CANVAS_BASE_INSET_PX,
          pxD
        )
      }

      const project = (km: number) =>
        worldKmToScreenX(km, cameraRef.current, gutterCenterX, pxD)

      const { bodiesAll, entries, worldKmById, parents } =
        layoutSourceRef.current
      const midY = viewportH / 2
      const margin = DISTANCE_VIEW_CULL_MARGIN_PX

      const posById = new Map<string, { cx: number; cy: number }>()
      for (const entry of entries) {
        const km = worldKmById.get(entry.canvasId)
        if (km == null) continue
        const cx = distanceDiskCenterX(project(km))
        posById.set(entry.canvasId, { cx, cy: midY })
      }

      const visible = entries.filter((entry) => {
        const pos = posById.get(entry.canvasId)
        if (!pos) return false
        return isScreenIntervalVisible(
          pos.cx,
          entry.drawDiameterPx / 2,
          viewportW,
          margin
        )
      })

      const moonPreferredLaneByCanvasId = new Map<string, number>()
      const moonsByParent = new Map<string, LayoutEntry[]>()
      for (const entry of visible) {
        if (entry.kind !== "moon" || !entry.parentPlanetId) continue
        const group = moonsByParent.get(entry.parentPlanetId) ?? []
        group.push(entry)
        moonsByParent.set(entry.parentPlanetId, group)
      }
      for (const group of moonsByParent.values()) {
        group.sort((a, b) => (a.moonOrbitKm ?? 0) - (b.moonOrbitKm ?? 0))
        const count = group.length
        for (let i = 0; i < count; i++) {
          const sign = i % 2 === 0 ? -1 : 1
          moonPreferredLaneByCanvasId.set(
            group[i]!.canvasId,
            sign * (count - i)
          )
        }
      }

      const laneHintsByCanvasId = new Map<
        string,
        {
          preferredLane?: number
          lockNaturalRect?: boolean
          leaderAttachment?: DistanceLabelLeaderAttachment
          isLabelInsideDisk?: boolean
        }
      >()
      for (const [canvasId, lane] of moonPreferredLaneByCanvasId) {
        laneHintsByCanvasId.set(canvasId, { preferredLane: lane })
      }

      const items: DistanceLayoutItem[] = []
      for (const entry of visible) {
        const pos = posById.get(entry.canvasId)
        if (!pos || !Number.isFinite(pos.cx)) continue
        const rDisk = entry.drawDiameterPx / 2
        const { w: labelW, h: labelH } = measureCanvasLabelBox(
          ctx,
          entry.row.name,
          CANVAS_BODY_LABEL_FONT_LARGE
        )
        const canTryInsideDisk =
          (entry.kind === "planet" ||
            entry.kind === "dwarf" ||
            entry.kind === "star") &&
          canvasLabelFitsInsideDiskHorizontalCount(
            labelW,
            labelH,
            rDisk,
            DISTANCE_INSIDE_LABEL_HORIZONTAL_COUNT
          )

        let rawLabel: CanvasBodyLabelRect
        if (canTryInsideDisk) {
          rawLabel = {
            left: pos.cx - labelW / 2,
            top: pos.cy - labelH / 2,
            right: pos.cx + labelW / 2,
            bottom: pos.cy + labelH / 2,
          }
          laneHintsByCanvasId.set(entry.canvasId, { isLabelInsideDisk: true })
        } else {
          rawLabel = bodyCircleLabelRect(
            ctx,
            entry.row.name,
            pos.cx,
            pos.cy,
            entry.drawDiameterPx,
            { forceOutside: true, font: CANVAS_BODY_LABEL_FONT_LARGE }
          )
          if (entry.kind === "planet" || entry.kind === "dwarf") {
            const labelWidth = rawLabel.right - rawLabel.left
            const labelHeight = rawLabel.bottom - rawLabel.top
            const gap = 6
            const right = pos.cx - rDisk - gap
            const bottom = pos.cy - rDisk - PLANET_LABEL_GAP_ABOVE_DISK_PX
            rawLabel = {
              left: right - labelWidth,
              top: bottom - labelHeight,
              right,
              bottom,
            }
            laneHintsByCanvasId.set(entry.canvasId, {
              lockNaturalRect: true,
              leaderAttachment: "left-elbow",
            })
          }
        }

        items.push({
          canvasId: entry.canvasId,
          name: entry.row.name,
          src: entry.src,
          cx: pos.cx,
          cy: pos.cy,
          drawDiameterPx: entry.drawDiameterPx,
          isProxyDisk: entry.isProxyDisk,
          labelRect: rawLabel,
          labelHitRect: expandRectToMinimumHitSize(
            inflateCanvasLabelRect(rawLabel, entry.isProxyDisk ? 12 : 6)
          ),
          leader: null,
        })
      }

      const placements = resolveDistanceLabelLanes(
        items.map((item) => {
          const hint = laneHintsByCanvasId.get(item.canvasId)
          return {
            id: item.canvasId,
            cx: item.cx,
            cy: item.cy,
            diskRadiusPx: item.drawDiameterPx / 2,
            isLabelInsideDisk: hint?.isLabelInsideDisk === true,
            naturalRect: item.labelRect,
            preferredLane: hint?.preferredLane,
            lockNaturalRect: hint?.lockNaturalRect,
            leaderAttachment: hint?.leaderAttachment,
          }
        })
      )

      const resolvedItems = items.map((item) => {
        const placement = placements.get(item.canvasId)
        const labelRect = placement?.labelRect ?? item.labelRect
        return {
          ...item,
          labelRect,
          leader: placement?.leader ?? null,
          labelHitRect: expandRectToMinimumHitSize(
            inflateCanvasLabelRect(labelRect, item.isProxyDisk ? 12 : 6)
          ),
        }
      })

      let orbit: OrbitOverlayLayout | null = null
      if (orbitOnRef.current && selectedBodyIdRef.current && pxD > 0) {
        const selected = bodiesAll.find(
          (body) => body.canvasId === selectedBodyIdRef.current
        )
        const entry = entries.find(
          (item) => item.canvasId === selectedBodyIdRef.current
        )
        if (
          selected &&
          entry &&
          selected.kind !== "star" &&
          selected.perihelionKm != null &&
          selected.aphelionKm != null &&
          Number.isFinite(selected.perihelionKm) &&
          Number.isFinite(selected.aphelionKm)
        ) {
          const parentWorld =
            selected.kind === "moon" && selected.parentPlanetId
              ? (parents.get(selected.parentPlanetId) ?? null)
              : 0
          if (parentWorld != null) {
            const periX = project(parentWorld + selected.perihelionKm)
            const apoX = project(parentWorld + selected.aphelionKm)
            const minCx = Math.min(periX, apoX)
            const maxCx = Math.max(periX, apoX)
            if (maxCx >= -margin && minCx <= viewportW + margin) {
              const D = entry.drawDiameterPx
              const r = D / 2
              const lineX1 = clampLine(minCx, viewportW)
              const lineX2 = clampLine(maxCx, viewportW)
              const zoneHeight = Math.max(D, ORBIT_ZONE_MIN_HEIGHT_PX)
              const orbitKindClass = sizeBodyKindToBodyClass(selected.kind)
              const orbitStyle = BODY_CLASS_STYLE[orbitKindClass]
              const periLabel =
                selected.kind === "moon"
                  ? "Closest (periapsis)"
                  : "Closest (perihelion)"
              const apoLabel =
                selected.kind === "moon"
                  ? "Farthest (apoapsis)"
                  : "Farthest (aphelion)"
              const markerAt = (
                x: number,
                label: string,
                above: boolean
              ): OrbitApsisMarkerLayout | null => {
                if (x < -300 || x > viewportW + 300) return null
                const { w: lw, h: lh } = measureCanvasLabelBox(
                  ctx,
                  label,
                  CANVAS_BODY_LABEL_FONT_LARGE
                )
                const labelGap = entry.isProxyDisk ? 8 : 6
                return {
                  cx: x,
                  cy: midY,
                  src: entry.src,
                  drawDiameterPx: D,
                  isProxyDisk: entry.isProxyDisk,
                  label,
                  labelLeft: x - lw / 2,
                  labelTop: above
                    ? midY - (entry.isProxyDisk ? 0 : r) - labelGap - lh
                    : midY + (entry.isProxyDisk ? 0 : r) + labelGap,
                }
              }
              const svgLeft = Math.min(lineX1, lineX2) - 4
              const svgWidth = Math.max(1, Math.abs(lineX2 - lineX1) + 8)
              orbit = {
                zoneLeft: Math.max(-40, Math.min(periX, apoX) - r),
                zoneTop: midY - zoneHeight / 2,
                zoneWidth: Math.max(
                  D,
                  Math.min(viewportW + 80, maxCx + r) - Math.max(-40, minCx - r)
                ),
                zoneHeight,
                svgLeft,
                svgTop: midY - 4,
                svgWidth,
                svgHeight: 8,
                lineX1Local: lineX1 - svgLeft,
                lineYLocal: 4,
                lineX2Local: lineX2 - svgLeft,
                lineY2Local: 4,
                strokeDasharray:
                  orbitStyle.dash.length > 0
                    ? orbitStyle.dash.join(" ")
                    : undefined,
                stroke: orbitStyle.color,
                strokeWidth: orbitStyle.width,
                strokeOpacity: orbitStyle.alpha > 0 ? orbitStyle.alpha : 0.45,
                peri: markerAt(periX, periLabel, true),
                apo: markerAt(apoX, apoLabel, false),
              }
            }
          }
        }
      }

      const regions: RegionView[] = []
      if (pxD > 0) {
        for (const region of DISTANCE_REGIONS) {
          const measured = measureCanvasLabelBox(
            ctx,
            region.label,
            CANVAS_BODY_LABEL_FONT_LARGE
          )
          const layout = layoutVisibleDistanceRegion({
            innerKm: region.innerKm,
            outerKm: region.outerKm,
            labelIntervalPx: region.labelIntervalPx,
            labelWidthPx: measured.w,
            cameraCenterKm: cameraRef.current,
            gutterCenterX,
            pxPerKmDistance: pxD,
            viewportW,
            marginPx: margin,
          })
          if (!layout) continue
          const y = midY + DISTANCE_REGION_BELOW_ECLIPTIC_PX
          regions.push({
            region,
            y,
            labelHeight: measured.h,
            segments: layout.segments,
            innerTickX: layout.innerTickX,
            outerTickX: layout.outerTickX,
            labels: layout.labelCenters.map((cx) => ({
              left: cx - measured.w / 2,
              top: y - measured.h / 2,
              right: cx + measured.w / 2,
            })),
          })
        }
      }

      const minKm = screenXToWorldKm(
        gutterLeft,
        cameraRef.current,
        gutterCenterX,
        pxD
      )
      const maxKm = screenXToWorldKm(
        gutterRight,
        cameraRef.current,
        gutterCenterX,
        pxD
      )
      const ticks =
        pxD > 0
          ? buildDistanceRuler({
              minKm,
              maxKm,
              pxPerKmDistance: pxD,
              cameraCenterKm: cameraRef.current,
              gutterCenterX,
              unit: rulerUnitRef.current,
              viewportW,
            })
          : []

      const span = measureSpanRef.current
      let measure: MeasureView | null = null
      if (span && pxD > 0) {
        measure = {
          x1: project(span.leftKm),
          x2: project(span.rightKm),
          label: span.label,
        }
      }

      const pausedStoryIdNow = pausedStoryIdRef.current
      const storyNotes: StoryNoteView[] =
        storyOnRef.current && pxD > 0
          ? layoutVisibleStoryBeats({
              cameraCenterKm: cameraRef.current,
              gutterCenterX,
              pxPerKmDistance: pxD,
              viewportW,
              marginPx: margin,
              measureTextWidth: (text) => {
                ctx.font = STORY_NOTE_FONT
                return ctx.measureText(text).width
              },
              excludeSpans: resolvedItems.flatMap((item) => {
                const radius = item.drawDiameterPx / 2
                return [
                  { left: item.cx - radius, right: item.cx + radius },
                  { left: item.labelRect.left, right: item.labelRect.right },
                ]
              }),
              pausedStoryId: pausedStoryIdNow,
              lightMultiple: travelLightMultipleRef.current,
            }).map((note) => ({
              id: note.beat.id,
              text: note.beat.text,
              left: note.left,
              width: note.width,
              highlighted: note.beat.id === pausedStoryIdNow,
            }))
          : []

      setScene({
        items: resolvedItems,
        orbit,
        regions,
        ticks,
        measure,
        storyNotes,
        view: {
          viewportW,
          viewportH,
          midY,
          gutterLeft,
          gutterRight,
          gutterCenterX,
          gutterWidth,
        },
      })
      const km = Math.max(0, cameraRef.current)
      cameraKmStoreRef.current.setKm(km, immediate)
    } finally {
      layingOutRef.current = false
    }
  }, [])

  syncLayoutRef.current = syncLayout

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const resizeObserver = new ResizeObserver(() => {
      syncLayoutRef.current()
    })
    resizeObserver.observe(wrapper)
    const onWinResize = () => syncLayoutRef.current()
    window.addEventListener("resize", onWinResize)
    syncLayoutRef.current()
    return () => {
      resizeObserver.disconnect()
      window.removeEventListener("resize", onWinResize)
    }
  }, [])

  useLayoutEffect(() => {
    syncLayoutRef.current()
  }, [
    bodyDisplayFilter,
    insets.left,
    insets.right,
    json,
    measureSpan,
    model,
    orbitOn,
    pausedStoryId,
    pxPerKmSize,
    rulerUnit,
    selectedBodyId,
    storyOn,
    travelActive,
    travelPresetId,
  ])

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const onWheel = (event: WheelEvent) => {
      if (travelActiveRef.current && !travelPausedRef.current) {
        event.preventDefault()
        return
      }
      const dy = event.deltaY
      const dx = event.deltaX
      const dominant = Math.abs(dy) >= Math.abs(dx) ? dy : dx
      if (dominant === 0) return
      event.preventDefault()
      const factor =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? wrapper.clientWidth
            : 1
      stopAnimation()
      homeFollowPxRef.current = false
      lastAutoPausedStopIdRef.current = null
      cameraRef.current = clampCamera(
        panCameraByScreenPx(
          cameraRef.current,
          -dominant * factor,
          pxPerKmDistanceRef.current
        )
      )
      syncLayoutRef.current()
    }
    wrapper.addEventListener("wheel", onWheel, { passive: false })
    return () => wrapper.removeEventListener("wheel", onWheel)
  }, [clampCamera, stopAnimation])

  useLayoutEffect(() => {
    return () => {
      stopAnimation()
      if (clearZoomAnchorTimerRef.current != null) {
        clearTimeout(clearZoomAnchorTimerRef.current)
      }
    }
  }, [stopAnimation])

  const onContentPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || travelLocksMap) return
    const target = event.target
    if (
      target instanceof Element &&
      target.closest("button, a, input, select")
    ) {
      return
    }
    const bodyId =
      target instanceof Element
        ? (target.closest("[data-body-id]")?.getAttribute("data-body-id") ??
          null)
        : null
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      originCamera: cameraRef.current,
      moved: false,
      bodyId,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onContentPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = panRef.current
    if (!pan || pan.pointerId !== event.pointerId || travelLocksMap) return
    const dx = screenDeltaToLayoutCss(
      event.currentTarget,
      event.clientX - pan.startX,
      0
    ).x
    if (!pan.moved && Math.abs(dx) < PAN_TAP_THRESHOLD_PX) return
    if (!pan.moved) {
      pan.moved = true
      setGrabbing(true)
      stopAnimation()
      homeFollowPxRef.current = false
      lastAutoPausedStopIdRef.current = null
    }
    cameraRef.current = clampCamera(
      panCameraByScreenPx(pan.originCamera, dx, pxPerKmDistanceRef.current)
    )
    syncLayoutRef.current()
  }

  const finishPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = panRef.current
    if (!pan || pan.pointerId !== event.pointerId) return
    panRef.current = null
    setGrabbing(false)
    if (pan.moved) return
    const id = pan.bodyId
    if (measureArmedRef.current) {
      onMeasurePickRef.current?.(id)
      return
    }
    onBodySelectRef.current?.(id)
  }

  const interactive = Boolean(onBodySelect) && !travelLocksMap
  const view = scene.view

  return (
    <div
      ref={wrapperRef}
      className={cn(
        embedded
          ? "relative h-full w-full overflow-hidden overflow-x-clip"
          : "fixed inset-x-0 top-(--app-header-h) z-1 h-[calc(100svh-var(--app-header-h))] overflow-hidden overflow-x-clip",
        transparentBackground ? "bg-transparent" : "bg-[#020617]",
        travelLocksMap ? "touch-none" : "touch-none",
        grabbing ? "cursor-grabbing" : interactive ? "cursor-grab" : undefined
      )}
      style={exportFigureStyle(transparentBackground, wrapperRef.current)}
      data-export-transparent={transparentBackground ? "true" : undefined}
      aria-label={
        travelLocksMap
          ? "Travel visualizer is moving the map. Pause it to pan yourself."
          : "Scaled distances from the Sun. Drag or scroll to pan. Pinch, Shift+wheel, or trackpad pinch to zoom. Tap a body or its name to select it."
      }
    >
      <div
        className={cn(
          "relative h-full min-h-full w-full",
          interactive && "select-none",
          travelLocksMap && "pointer-events-none"
        )}
        onPointerDown={interactive ? onContentPointerDown : undefined}
        onPointerMove={interactive ? onContentPointerMove : undefined}
        onPointerUp={interactive ? finishPan : undefined}
        onPointerCancel={interactive ? finishPan : undefined}
        role="presentation"
      >
        {view.gutterWidth > 0 ? (
          <div
            aria-hidden
            className="pointer-events-none absolute z-0 h-px bg-white/15"
            style={{
              left: view.gutterLeft,
              width: view.gutterWidth,
              top: view.midY,
            }}
          />
        ) : null}
        <DistanceRulerOverlay
          ticks={scene.ticks}
          gutterLeft={view.gutterLeft}
          gutterRight={view.gutterRight}
          top={travelActive ? 72 : 16}
        />
        {scene.orbit ? <OrbitUnderlay overlay={scene.orbit} /> : null}
        <DistanceStoryNotes
          notes={scene.storyNotes}
          transparentBackground={transparentBackground}
          top={Math.max(
            travelActive ? 118 : 64,
            Math.min(view.midY - 168, Math.round(view.viewportH * 0.22))
          )}
        />
        {scene.regions.map((region) => (
          <DistanceRegionStrip
            key={region.region.canvasId}
            view={region}
            selected={selectedBodyId === region.region.canvasId}
            interactive={interactive}
          />
        ))}
        {scene.items.map((item) => (
          <DistanceBodyLayers
            key={item.canvasId}
            item={item}
            interactive={interactive}
            selected={item.canvasId === selectedBodyId}
            viewportW={view.viewportW}
            viewportH={view.viewportH}
            stackBase={scene.orbit && item.canvasId === selectedBodyId ? 10 : 5}
          />
        ))}
        {scene.orbit ? <OrbitApsisMarkers overlay={scene.orbit} /> : null}
        {scene.measure ? (
          <MeasureBracket
            measure={scene.measure}
            viewportW={view.viewportW}
            midY={view.midY}
          />
        ) : null}
        <LightSpeedPhoton
          screenX={view.gutterCenterX}
          screenY={view.midY}
          active={travelActive && view.viewportW > 0}
          craft={findTravelSpeedPreset(travelPresetId).craft}
        />
      </div>
      {measureBanner ? (
        <div
          className="pointer-events-none absolute z-20 flex justify-center px-3"
          style={{
            top: travelActive ? 64 : 12,
            left: insets.left,
            right: insets.right,
          }}
        >
          <div className="pointer-events-auto flex max-w-[min(36rem,100%)] items-center gap-2 rounded-full border border-sky-400/40 bg-[#020617]/90 px-3 py-1.5 text-sm text-slate-100 shadow-lg">
            <p className="min-w-0 leading-snug">{measureBanner.text}</p>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7 shrink-0"
              onClick={measureBanner.onAction}
            >
              {measureBanner.actionLabel}
            </Button>
          </div>
        </div>
      ) : null}
      <LightSpeedParticles
        wrapperRef={wrapperRef}
        active={travelActive}
        paused={travelPaused}
        kmPerSecond={travelKmPerSecond}
        embedded={embedded}
      />
    </div>
  )
}
