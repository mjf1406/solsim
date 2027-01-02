import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react"

import {
  exportFigureStyle,
  exportFrameRadiusClass,
} from "@/lib/export/export-appearance"
import { useExportStageAppearance } from "@/hooks/use-export-stage-appearance"
import {
  bodyDiskSrc,
  EARTH_NORTH_POLE_SRC,
} from "@/lib/solar-system/placeholders"
import {
  MOON_PHASE_IDS,
  MOON_PHASES,
  dayFromMoonOrbitPointer,
  earthSpinDegFromDay,
  moonOrbitPoint,
  moonPhaseFromDay,
  phaseAngleFromDay,
  type MoonPhaseId,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"
import {
  computeMoonPhasesLayout,
  type MoonPhasesFigureLayout,
  type MoonPhasesOrbitLayout,
} from "@/lib/solar-system/moon/moon-phases-layout"
import { moonSkyViewFooter } from "@/lib/solar-system/moon/moon-sky-view"
import { moonDirectionTeachCaptions } from "@/lib/solar-system/moon/moon-phases-placement"
import {
  getCanvasLocalCssPoint,
  getLayoutCssSize,
} from "@/lib/pointer/canvas-client-xy"

import { EarthViewInset } from "./earth-view-inset"
import { EarthViewMoons } from "./earth-view-moons"
import { MoonDisk } from "./moon-disk"

export type MoonPhasesCanvasView =
  | "overview"
  | "orbit"
  | "space"
  | "earth-closeup"
  | "shape-teach"
  | "direction-teach"
  | "compare-shadow"
  | "place"

export function MoonPhasesCanvas({
  view,
  day,
  allowSeek = false,
  fillParent = false,
  fillFrame = false,
  bottomInset = 0,
  showEarthView = true,
  earthViewLarge = false,
  caption,
  earthCloseupLighting = "earth-view",
  onDayChange,
  onPickCompare,
  compareLocked = false,
  showPhaseName = true,
  showLitPercent = true,
  showWaxingWaning = true,
  showOrbitLabels = showWaxingWaning,
  answerRevealed = false,
  placedPhases = [],
  hoveredSlots = [],
  onPickSlot,
  skyView = "both",
  transparentBackground = false,
  teachProgress = null,
  freezeTeach = false,
  showSunEarthLine = false,
}: {
  view: MoonPhasesCanvasView
  day: number
  allowSeek?: boolean
  fillParent?: boolean
  fillFrame?: boolean
  bottomInset?: number
  showEarthView?: boolean
  earthViewLarge?: boolean
  caption?: string
  earthCloseupLighting?: "earth-view" | "full"
  onDayChange?: (day: number) => void
  onPickCompare?: (choice: "phase" | "shadow") => void
  compareLocked?: boolean
  showPhaseName?: boolean
  showLitPercent?: boolean
  showWaxingWaning?: boolean
  showOrbitLabels?: boolean
  answerRevealed?: boolean
  placedPhases?: readonly MoonPhaseId[]
  hoveredSlots?: readonly MoonPhaseId[]
  onPickSlot?: (slotId: MoonPhaseId) => void
  skyView?: MoonSkyView
  transparentBackground?: boolean
  /** 0–1 loop position for waxing/waning export capture. */
  teachProgress?: number | null
  freezeTeach?: boolean
  showSunEarthLine?: boolean
}) {
  const reactId = useId().replace(/:/g, "")
  const frameRef = useRef<HTMLDivElement>(null)
  useExportStageAppearance(frameRef)
  const dragging = useRef(false)
  const [box, setBox] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const el = frameRef.current
    if (!el) return
    const update = () => {
      setBox(getLayoutCssSize(el))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const usableHeight = Math.max(0, box.height - Math.max(0, bottomInset))
  const layout =
    box.width > 0 && usableHeight > 0
      ? computeMoonPhasesLayout({
          width: box.width,
          height: usableHeight,
          skyView,
          scene: view,
          showEarthView: view === "orbit" && showEarthView,
          earthViewLarge,
          showOrbitLabels,
        })
      : null
  const frameFill = transparentBackground ? "bg-transparent" : "bg-[#020617]"
  const radius = exportFrameRadiusClass("rounded-xl", frameRef.current)
  const frameClass = fillParent
    ? `relative h-full min-h-0 w-full touch-none overflow-hidden ${radius} ${frameFill} text-white`
    : fillFrame
      ? `relative h-[calc(100svh-var(--app-header-h)-2rem)] w-full touch-none overflow-hidden ${radius} ${frameFill} text-white`
      : `relative h-[min(68vh,620px)] w-full touch-none overflow-hidden ${radius} ${frameFill} text-white`

  const seekFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!allowSeek || !onDayChange || view !== "orbit") return
    if (!layout || layout.kind !== "orbit") return
    const frame = frameRef.current
    if (!frame) return
    const point = getCanvasLocalCssPoint(frame, event.clientX, event.clientY)
    onDayChange(
      dayFromMoonOrbitPointer(
        point.x,
        point.y,
        layout.cx,
        layout.cy,
        layout.rx,
        layout.ry
      )
    )
  }

  return (
    <div
      ref={frameRef}
      className={frameClass}
      style={exportFigureStyle(transparentBackground, frameRef.current)}
      data-export-transparent={transparentBackground ? "true" : undefined}
      onPointerDown={(event) => {
        if (!allowSeek || view !== "orbit") return
        dragging.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
        seekFromPointer(event)
      }}
      onPointerMove={(event) => {
        if (!dragging.current) return
        seekFromPointer(event)
      }}
      onPointerUp={() => {
        dragging.current = false
      }}
      onPointerCancel={() => {
        dragging.current = false
      }}
    >
      {layout?.kind === "orbit" && view === "overview" ? (
        <OverviewScene
          layout={layout}
          canvasWidth={box.width}
          showOrbitLabels={showOrbitLabels}
          reactId={reactId}
          skyView={skyView}
        />
      ) : null}
      {layout?.kind === "orbit" && view === "place" ? (
        <PlaceScene
          layout={layout}
          placedPhases={placedPhases}
          hoveredSlots={hoveredSlots}
          onPickSlot={onPickSlot}
          showOrbitLabels={showOrbitLabels}
          reactId={reactId}
          skyView={skyView}
        />
      ) : null}
      {layout?.kind === "orbit" && (view === "orbit" || view === "space") ? (
        <OrbitScene
          layout={layout}
          day={day}
          showEarthView={showEarthView}
          showAllMoons={view === "space"}
          caption={caption}
          showPhaseName={showPhaseName}
          showLitPercent={showLitPercent}
          showWaxingWaning={showWaxingWaning}
          showOrbitLabels={showOrbitLabels}
          reactId={reactId}
          skyView={skyView}
          showSunEarthLine={showSunEarthLine}
        />
      ) : null}
      {layout?.kind === "compare" ? (
        <CompareShadowScene
          layout={layout}
          height={usableHeight}
          locked={compareLocked}
          onPick={onPickCompare}
          skyView={skyView}
        />
      ) : null}
      {layout?.kind === "teach" && view === "shape-teach" ? (
        <ShapeTeachScene
          layout={layout}
          height={usableHeight}
          skyView={skyView}
        />
      ) : null}
      {layout?.kind === "teach" && view === "direction-teach" ? (
        <DirectionTeachScene
          layout={layout}
          height={usableHeight}
          answerRevealed={answerRevealed}
          skyView={skyView}
          teachProgress={teachProgress}
          freezeTeach={freezeTeach}
        />
      ) : null}
      {layout?.kind === "closeup" ? (
        <EarthCloseupScene
          layout={layout}
          height={usableHeight}
          day={day}
          lighting={earthCloseupLighting}
          caption={caption}
          skyView={skyView}
        />
      ) : null}
      <p
        className="pointer-events-none absolute left-3 max-w-[calc(100%-1.5rem)] text-white/70"
        style={{
          bottom: Math.max(0, bottomInset) + 8,
          fontSize: layout?.type.footerPx ?? 12,
        }}
      >
        {view === "shape-teach" ||
        view === "direction-teach" ||
        view === "compare-shadow" ||
        usableHeight < 220 ? null : (
          <span className="block">Sizes and distances are not to scale.</span>
        )}
        {view === "space" ? null : (
          <span className="block">{moonSkyViewFooter(skyView)}</span>
        )}
      </p>
    </div>
  )
}

function CanvasCaption({
  children,
  top,
  fontSize,
}: {
  children: ReactNode
  top: number
  fontSize: number
}) {
  return (
    <p
      className="pointer-events-none absolute left-1/2 z-30 max-w-[min(42rem,calc(100%-1.5rem))] -translate-x-1/2 px-3 text-center text-white/80"
      style={{ top, fontSize }}
    >
      {children}
    </p>
  )
}

function OverviewScene({
  layout,
  canvasWidth,
  showOrbitLabels,
  reactId,
  skyView,
}: {
  layout: MoonPhasesOrbitLayout
  canvasWidth: number
  showOrbitLabels: boolean
  reactId: string
  skyView: MoonSkyView
}) {
  return (
    <>
      <OrbitRings layout={layout} reactId={reactId} />
      {showOrbitLabels &&
      layout.ry >= 48 &&
      layout.overviewArrangement !== "strip" ? (
        <OrbitDirectionLabels layout={layout} />
      ) : null}
      <SunAndEarth layout={layout} />
      {MOON_PHASES.map((phase) => {
        const placed = layout.labels.find((item) => item.id === phase.id)
        const point = placed
          ? { x: placed.moonX, y: placed.moonY }
          : moonOrbitPoint(
              phase.day,
              layout.cx,
              layout.cy,
              layout.rx,
              layout.ry
            )
        return (
          <div key={phase.id}>
            <div
              className="pointer-events-none absolute z-20"
              style={{
                left: point.x,
                top: point.y,
                transform: "translate(-50%, -50%)",
              }}
            >
              <MoonDisk
                sizePx={layout.moonSize}
                lighting="space"
                title={phase.name}
              />
            </div>
            <div
              className="pointer-events-none absolute z-30 flex flex-col items-center gap-0.5"
              style={{
                left: placed?.labelX ?? point.x,
                top: placed?.labelY ?? point.y,
                transform: "translate(-50%, -50%)",
              }}
            >
              <EarthViewMoons
                sizePx={layout.earthViewDisk}
                phaseAngleDeg={phase.angleDeg}
                skyView={skyView}
                title={phase.name}
                labelPx={layout.type.hemispherePx}
                shortLabels={layout.shortHemisphereLabels}
                showLabel={layout.showHemisphereLabels}
              />
              <span
                className="text-center font-medium text-white"
                style={{
                  fontSize: layout.type.phaseNamePx,
                  maxWidth:
                    layout.overviewArrangement === "strip"
                      ? Math.max(48, canvasWidth / 8 - 6)
                      : undefined,
                }}
              >
                {phase.name}
              </span>
            </div>
          </div>
        )
      })}
      <CanvasCaption
        top={layout.overviewArrangement === "strip" ? 6 : 12}
        fontSize={layout.type.captionPx}
      >
        Each Moon is half lit by the Sun. The small disks show what Earth sees.
      </CanvasCaption>
    </>
  )
}

function PlaceScene({
  layout,
  placedPhases,
  hoveredSlots,
  onPickSlot,
  showOrbitLabels,
  reactId,
  skyView,
}: {
  layout: MoonPhasesOrbitLayout
  placedPhases: readonly MoonPhaseId[]
  hoveredSlots: readonly MoonPhaseId[]
  onPickSlot?: (slotId: MoonPhaseId) => void
  showOrbitLabels: boolean
  reactId: string
  skyView: MoonSkyView
}) {
  return (
    <>
      <OrbitRings layout={layout} reactId={reactId} />
      {showOrbitLabels ? <OrbitDirectionLabels layout={layout} /> : null}
      <SunAndEarth layout={layout} />
      {MOON_PHASES.map((phase) => {
        const point = moonOrbitPoint(
          phase.day,
          layout.cx,
          layout.cy,
          layout.rx,
          layout.ry
        )
        const placed = placedPhases.includes(phase.id)
        return (
          <div
            key={phase.id}
            className="absolute z-30 flex flex-col items-center gap-0.5"
            style={{
              left: point.x,
              top: point.y,
              transform: "translate(-50%, -50%)",
            }}
          >
            {placed ? (
              <>
                <EarthViewMoons
                  sizePx={layout.slotSize}
                  phaseAngleDeg={phase.angleDeg}
                  skyView={skyView}
                  title={phase.name}
                  labelPx={layout.type.hemispherePx}
                  shortLabels={layout.shortHemisphereLabels}
                />
                <span
                  className="text-center font-medium text-white"
                  style={{ fontSize: layout.type.phaseNamePx }}
                >
                  {phase.name}
                </span>
              </>
            ) : (
              <button
                type="button"
                data-moon-slot={phase.id}
                data-drop-hover={
                  hoveredSlots.includes(phase.id) ? "true" : undefined
                }
                aria-label="Empty orbit slot"
                className={`rounded-full border-2 transition-colors ${
                  hoveredSlots.includes(phase.id)
                    ? "border-solid border-white bg-white/35 shadow-[0_0_0_6px_rgba(255,255,255,0.28)]"
                    : "border-dashed border-white/35 bg-white/5 hover:bg-white/10"
                }`}
                style={{ width: layout.slotSize, height: layout.slotSize }}
                onClick={() => onPickSlot?.(phase.id)}
              />
            )}
          </div>
        )
      })}
      {MOON_PHASES.every((phase) => placedPhases.includes(phase.id)) ? null : (
        <CanvasCaption top={12} fontSize={layout.type.captionPx}>
          Drop each Moon picture on its place in the orbit.
        </CanvasCaption>
      )}
    </>
  )
}

function OrbitScene({
  layout,
  day,
  showEarthView,
  showAllMoons,
  caption,
  showPhaseName,
  showLitPercent,
  showWaxingWaning,
  showOrbitLabels,
  reactId,
  skyView,
  showSunEarthLine = false,
}: {
  layout: MoonPhasesOrbitLayout
  day: number
  showEarthView: boolean
  showAllMoons: boolean
  caption?: string
  showPhaseName: boolean
  showLitPercent: boolean
  showWaxingWaning: boolean
  showOrbitLabels: boolean
  reactId: string
  skyView: MoonSkyView
  showSunEarthLine?: boolean
}) {
  const moon = moonOrbitPoint(day, layout.cx, layout.cy, layout.rx, layout.ry)
  const phase = moonPhaseFromDay(day)
  const inset = layout.earthView

  return (
    <>
      <OrbitRings layout={layout} reactId={reactId} />
      {showOrbitLabels && layout.ry >= 64 ? (
        <OrbitDirectionLabels layout={layout} />
      ) : null}
      {showSunEarthLine ? (
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
        >
          <line
            x1={layout.sunX}
            y1={layout.cy}
            x2={layout.cx}
            y2={layout.cy}
            stroke="rgba(248,250,252,0.7)"
            strokeWidth={2}
            strokeDasharray="8 6"
          />
        </svg>
      ) : null}
      <SunAndEarth layout={layout} day={day} />
      {showAllMoons ? (
        MOON_PHASES.map((item) => {
          const point = moonOrbitPoint(
            item.day,
            layout.cx,
            layout.cy,
            layout.rx,
            layout.ry
          )
          const active = item.id === phase.id
          return (
            <div
              key={item.id}
              className="pointer-events-none absolute z-20"
              style={{
                left: point.x,
                top: point.y,
                transform: "translate(-50%, -50%)",
                opacity: active ? 1 : 0.45,
              }}
            >
              <MoonDisk sizePx={layout.moonSize} lighting="space" />
            </div>
          )
        })
      ) : (
        <div
          className="pointer-events-none absolute z-20"
          style={{
            left: moon.x,
            top: moon.y,
            transform: "translate(-50%, -50%)",
          }}
        >
          <MoonDisk
            sizePx={layout.moonSize + 6}
            lighting="space"
            title={showPhaseName ? phase.name : undefined}
          />
        </div>
      )}
      {layout.compact && !inset.stacked ? (
        <p
          className="pointer-events-none absolute left-3 z-30 max-w-[42%] text-white/80"
          style={{ top: 8, fontSize: layout.type.captionPx }}
        >
          {caption ?? "The Sun always lights half of the Moon."}
        </p>
      ) : (
        <CanvasCaption
          top={inset.visible ? inset.captionTop : 12}
          fontSize={layout.type.captionPx}
        >
          {caption ?? "The Sun always lights half of the Moon."}
        </CanvasCaption>
      )}
      {showEarthView && inset.visible ? (
        <div
          className={
            inset.stacked
              ? "pointer-events-none absolute left-1/2 z-30 -translate-x-1/2"
              : "pointer-events-none absolute z-30"
          }
          style={
            inset.stacked ? { top: inset.top } : { top: inset.top, right: 12 }
          }
        >
          <EarthViewInset
            day={day}
            sizePx={inset.sizePx}
            compact={!inset.sizePx || inset.sizePx < 72}
            showPhaseName={showPhaseName}
            showLitPercent={showLitPercent}
            showWaxingWaning={showWaxingWaning}
            skyView={skyView}
            shortLabels={layout.shortHemisphereLabels}
            type={layout.type}
          />
        </div>
      ) : null}
    </>
  )
}

function EarthCloseupScene({
  layout,
  height,
  day,
  lighting,
  caption,
  skyView,
}: {
  layout: MoonPhasesFigureLayout
  height: number
  day: number
  lighting: "earth-view" | "full"
  caption?: string
  skyView: MoonSkyView
}) {
  return (
    <div
      className="absolute inset-x-0 top-0 flex flex-col items-center justify-center gap-3"
      style={{ height }}
    >
      {lighting === "earth-view" ? (
        <EarthViewMoons
          sizePx={layout.figureSize}
          phaseAngleDeg={phaseAngleFromDay(day)}
          skyView={skyView}
          showLabel
          labelPx={layout.type.hemispherePx}
          shortLabels={layout.shortHemisphereLabels}
        />
      ) : (
        <MoonDisk
          sizePx={layout.figureSize}
          phaseAngleDeg={phaseAngleFromDay(day)}
          lighting={lighting}
          hemisphere={skyView === "south" ? "south" : "north"}
        />
      )}
      <p className="text-white/80" style={{ fontSize: layout.type.captionPx }}>
        {caption ?? "The Moon from Earth"}
      </p>
    </div>
  )
}

function TeachFigureRow({
  layout,
  height,
  children,
}: {
  layout: MoonPhasesFigureLayout
  height: number
  children: ReactNode
}) {
  return (
    <div
      className={`absolute inset-x-0 top-0 flex items-center justify-center px-3 pb-8 ${
        layout.stacked ? "flex-col gap-4" : "flex-row gap-4 md:gap-12 md:px-4"
      }`}
      style={{ height }}
    >
      {children}
    </div>
  )
}

function ShapeTeachScene({
  layout,
  height,
  skyView,
}: {
  layout: MoonPhasesFigureLayout
  height: number
  skyView: MoonSkyView
}) {
  return (
    <TeachFigureRow layout={layout} height={height}>
      <ShapeTeachFigure
        name="Crescent"
        caption={["Less than half lit", "A thin curved strip"]}
        layout={layout}
        phaseAngleDeg={45}
        skyView={skyView}
      />
      <ShapeTeachFigure
        name="Gibbous"
        caption={["More than half lit"]}
        layout={layout}
        phaseAngleDeg={135}
        skyView={skyView}
      />
    </TeachFigureRow>
  )
}

const DIRECTION_TEACH_CYCLE_MS = 7200
const DIRECTION_TEACH_HOLD_MS = 700
const WAXING_TEACH_START_DEG = 22
const WAXING_TEACH_END_DEG = 158
const WANING_TEACH_START_DEG = 202
const WANING_TEACH_END_DEG = 338

function directionTeachProgress(elapsedMs: number): number {
  const t = elapsedMs % DIRECTION_TEACH_CYCLE_MS
  if (t < DIRECTION_TEACH_HOLD_MS) return 0
  if (t > DIRECTION_TEACH_CYCLE_MS - DIRECTION_TEACH_HOLD_MS) return 1
  return (
    (t - DIRECTION_TEACH_HOLD_MS) /
    (DIRECTION_TEACH_CYCLE_MS - DIRECTION_TEACH_HOLD_MS * 2)
  )
}

function DirectionTeachScene({
  layout,
  height,
  answerRevealed,
  skyView,
  teachProgress,
  freezeTeach,
}: {
  layout: MoonPhasesFigureLayout
  height: number
  answerRevealed: boolean
  skyView: MoonSkyView
  teachProgress: number | null
  freezeTeach: boolean
}) {
  const [progress, setProgress] = useState(0)
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const frozen = freezeTeach || reduceMotion
  const driven = teachProgress != null

  useEffect(() => {
    if (frozen || driven) return
    let frame = 0
    const started = performance.now()
    const tick = (now: number) => {
      setProgress(directionTeachProgress(now - started))
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [driven, frozen])

  const loopProgress = driven
    ? directionTeachProgress(teachProgress * DIRECTION_TEACH_CYCLE_MS)
    : progress
  const waxingAngle = frozen
    ? 45
    : WAXING_TEACH_START_DEG +
      loopProgress * (WAXING_TEACH_END_DEG - WAXING_TEACH_START_DEG)
  const waningAngle = frozen
    ? 315
    : WANING_TEACH_START_DEG +
      loopProgress * (WANING_TEACH_END_DEG - WANING_TEACH_START_DEG)

  return (
    <TeachFigureRow layout={layout} height={height}>
      <ShapeTeachFigure
        name="Waxing"
        caption={
          answerRevealed ? moonDirectionTeachCaptions(skyView, true) : []
        }
        layout={layout}
        phaseAngleDeg={waxingAngle}
        skyView={skyView}
      />
      <ShapeTeachFigure
        name="Waning"
        caption={
          answerRevealed ? moonDirectionTeachCaptions(skyView, false) : []
        }
        layout={layout}
        phaseAngleDeg={waningAngle}
        skyView={skyView}
      />
    </TeachFigureRow>
  )
}

function ShapeTeachFigure({
  name,
  caption,
  layout,
  phaseAngleDeg,
  skyView,
}: {
  name: string
  caption: readonly string[]
  layout: MoonPhasesFigureLayout
  phaseAngleDeg: number
  skyView: MoonSkyView
}) {
  return (
    <figure className="flex max-w-[min(28rem,46vw)] flex-col items-center gap-2">
      <EarthViewMoons
        sizePx={layout.figureSize}
        phaseAngleDeg={phaseAngleDeg}
        skyView={skyView}
        showLabel
        title={`${name} Moon`}
        labelPx={layout.type.hemispherePx}
        shortLabels={layout.shortHemisphereLabels}
      />
      <figcaption className="text-center">
        <p
          className="font-semibold text-white"
          style={{ fontSize: layout.type.teachTitlePx }}
        >
          {name}
        </p>
        {caption.map((line) => (
          <p
            key={line}
            className="mt-1 leading-snug text-white/80"
            style={{ fontSize: layout.type.teachCaptionPx }}
          >
            {line}
          </p>
        ))}
      </figcaption>
    </figure>
  )
}

function CompareShadowScene({
  layout,
  height,
  locked,
  onPick,
  skyView,
}: {
  layout: MoonPhasesFigureLayout
  height: number
  locked: boolean
  onPick?: (choice: "phase" | "shadow") => void
  skyView: MoonSkyView
}) {
  return (
    <div
      className={`absolute inset-x-0 top-0 flex items-center justify-center px-4 ${
        layout.stacked ? "flex-col gap-4" : "flex-row gap-6 md:gap-12"
      }`}
      style={{ height }}
    >
      <CompareChoice
        label="A"
        caption={locked ? "Real crescent" : undefined}
        disabled={locked || !onPick}
        onPick={() => onPick?.("phase")}
        fontSize={layout.type.compareLabelPx}
        captionPx={layout.type.teachCaptionPx}
      >
        <EarthViewMoons
          sizePx={layout.figureSize}
          phaseAngleDeg={45}
          skyView={skyView}
          title="Real crescent"
          labelPx={layout.type.hemispherePx}
          shortLabels={layout.shortHemisphereLabels}
        />
      </CompareChoice>
      <CompareChoice
        label="B"
        caption={locked ? "Round shadow" : undefined}
        disabled={locked || !onPick}
        onPick={() => onPick?.("shadow")}
        fontSize={layout.type.compareLabelPx}
        captionPx={layout.type.teachCaptionPx}
      >
        <MoonDisk
          sizePx={layout.figureSize}
          lighting="shadow-bite"
          hemisphere={skyView === "south" ? "south" : "north"}
        />
      </CompareChoice>
    </div>
  )
}

function CompareChoice({
  label,
  caption,
  disabled,
  onPick,
  fontSize,
  captionPx,
  children,
}: {
  label: string
  caption?: string
  disabled: boolean
  onPick: () => void
  fontSize: number
  captionPx: number
  children: ReactNode
}) {
  const body = (
    <>
      <span className="font-semibold text-white" style={{ fontSize }}>
        {label}
      </span>
      {children}
      {caption ? (
        <span
          className="max-w-48 text-center text-white/80"
          style={{ fontSize: captionPx }}
        >
          {caption}
        </span>
      ) : null}
    </>
  )
  if (disabled) {
    return <div className="flex flex-col items-center gap-2">{body}</div>
  }
  return (
    <button
      type="button"
      className="flex flex-col items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 hover:bg-white/10"
      onClick={onPick}
    >
      {body}
    </button>
  )
}

function OrbitDirectionLabels({ layout }: { layout: MoonPhasesOrbitLayout }) {
  const inset = Math.max(18, layout.moonSize * 0.7)
  return (
    <>
      <span
        className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 font-medium tracking-wide text-white/75"
        style={{
          left: layout.cx,
          top: layout.cy + layout.ry - inset,
          fontSize: layout.type.directionLabelPx,
        }}
      >
        Waxing
      </span>
      <span
        className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 font-medium tracking-wide text-white/75"
        style={{
          left: layout.cx,
          top: layout.cy - layout.ry + inset,
          fontSize: layout.type.directionLabelPx,
        }}
      >
        Waning
      </span>
    </>
  )
}

function OrbitRings({
  layout,
  reactId,
}: {
  layout: MoonPhasesOrbitLayout
  reactId: string
}) {
  return (
    <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden>
      <ellipse
        cx={layout.cx}
        cy={layout.cy}
        rx={layout.rx}
        ry={layout.ry}
        fill="none"
        stroke="var(--export-line-color, rgba(255,255,255,0.28))"
        strokeWidth={Math.max(2, Math.round(layout.scale * 2))}
      />
      <title>{reactId}</title>
    </svg>
  )
}

function SunAndEarth({
  layout,
  day,
}: {
  layout: MoonPhasesOrbitLayout
  day?: number
}) {
  const earthSpinDeg = day == null ? 0 : earthSpinDegFromDay(day)
  return (
    <>
      <img
        src={bodyDiskSrc("Sun", "star")}
        alt=""
        className="pointer-events-none absolute z-10 max-w-none"
        style={{
          left: layout.sunX,
          top: layout.cy,
          width: layout.sunSize,
          height: layout.sunSize,
          transform: "translate(-50%, -50%)",
        }}
      />
      <img
        src={EARTH_NORTH_POLE_SRC}
        alt=""
        className="pointer-events-none absolute z-10 max-w-none"
        style={{
          left: layout.cx,
          top: layout.cy,
          width: layout.earthSize,
          height: layout.earthSize,
          transform: `translate(-50%, -50%) rotate(${earthSpinDeg}deg)`,
        }}
      />
      <span
        className="pointer-events-none absolute z-10 font-medium text-white/80"
        style={
          layout.compact && layout.ry < 48
            ? {
                left: layout.sunX + layout.sunSize / 2 + 6,
                top: layout.cy,
                transform: "translateY(-50%)",
                fontSize: layout.type.bodyLabelPx,
              }
            : {
                left: layout.sunX,
                top: layout.cy + layout.sunSize / 2 + 6,
                transform: "translateX(-50%)",
                fontSize: layout.type.bodyLabelPx,
              }
        }
      >
        Sun
      </span>
      <span
        className="pointer-events-none absolute z-10 font-medium text-white/80"
        style={
          layout.compact && layout.ry < 48
            ? {
                left: layout.cx + layout.earthSize / 2 + 6,
                top: layout.cy,
                transform: "translateY(-50%)",
                fontSize: layout.type.bodyLabelPx,
              }
            : {
                left: layout.cx,
                top: layout.cy + layout.earthSize / 2 + 6,
                transform: "translateX(-50%)",
                fontSize: layout.type.bodyLabelPx,
              }
        }
      >
        Earth
      </span>
    </>
  )
}

function moonPhaseIdFromSlot(slot: Element | null): MoonPhaseId | null {
  const id = slot?.getAttribute("data-moon-slot")
  if (!id) return null
  return (MOON_PHASE_IDS as readonly string[]).includes(id)
    ? (id as MoonPhaseId)
    : null
}

const MOON_SLOT_HIT_PAD = 12

function rectsOverlap(
  a: DOMRectReadOnly,
  b: DOMRectReadOnly,
  pad: number
): boolean {
  return !(
    a.right < b.left - pad ||
    a.left > b.right + pad ||
    a.bottom < b.top - pad ||
    a.top > b.bottom + pad
  )
}

function overlapArea(a: DOMRectReadOnly, b: DOMRectReadOnly): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return Math.max(0, width) * Math.max(0, height)
}

export function moonPhaseSlotFromPoint(
  clientX: number,
  clientY: number
): MoonPhaseId | null {
  const node = document.elementFromPoint(clientX, clientY)
  const fromPoint = moonPhaseIdFromSlot(
    node?.closest("[data-moon-slot]") ?? null
  )
  if (fromPoint) return fromPoint
  let nearest: { id: MoonPhaseId; dist: number } | null = null
  for (const slot of document.querySelectorAll("[data-moon-slot]")) {
    const rect = slot.getBoundingClientRect()
    if (
      clientX >= rect.left - MOON_SLOT_HIT_PAD &&
      clientX <= rect.right + MOON_SLOT_HIT_PAD &&
      clientY >= rect.top - MOON_SLOT_HIT_PAD &&
      clientY <= rect.bottom + MOON_SLOT_HIT_PAD
    ) {
      const dx = clientX - (rect.left + rect.width / 2)
      const dy = clientY - (rect.top + rect.height / 2)
      const dist = dx * dx + dy * dy
      const id = moonPhaseIdFromSlot(slot)
      if (id && (!nearest || dist < nearest.dist)) nearest = { id, dist }
    }
  }
  return nearest?.id ?? null
}

function moonPhaseSlotsFromRect(imageRect: DOMRectReadOnly): MoonPhaseId[] {
  const hits: { id: MoonPhaseId; area: number; dist: number }[] = []
  const imageCx = imageRect.left + imageRect.width / 2
  const imageCy = imageRect.top + imageRect.height / 2
  for (const slot of document.querySelectorAll("[data-moon-slot]")) {
    const rect = slot.getBoundingClientRect()
    if (!rectsOverlap(imageRect, rect, MOON_SLOT_HIT_PAD)) continue
    const id = moonPhaseIdFromSlot(slot)
    if (!id) continue
    const area = overlapArea(imageRect, rect)
    const dx = imageCx - (rect.left + rect.width / 2)
    const dy = imageCy - (rect.top + rect.height / 2)
    hits.push({ id, area, dist: dx * dx + dy * dy })
  }
  hits.sort((a, b) => b.area - a.area || a.dist - b.dist)
  return hits.map((hit) => hit.id)
}

function shiftRect(rect: DOMRectReadOnly, dx: number, dy: number): DOMRect {
  return new DOMRect(rect.x + dx, rect.y + dy, rect.width, rect.height)
}

/** Slots overlapped by the pointer or by a dragged moon disk. */
export function moonPhaseSlotsFromDrag(
  clientX: number,
  clientY: number,
  lastGhostPointer?: { x: number; y: number } | null,
  fallbackDisks: readonly DOMRectReadOnly[] = []
): MoonPhaseId[] {
  const overlapped: MoonPhaseId[] = []
  const add = (id: MoonPhaseId | null) => {
    if (id && !overlapped.includes(id)) overlapped.push(id)
  }
  add(moonPhaseSlotFromPoint(clientX, clientY))
  const disks = [...document.querySelectorAll("[data-moon-drag-disk]")]
  const dx = lastGhostPointer ? clientX - lastGhostPointer.x : 0
  const dy = lastGhostPointer ? clientY - lastGhostPointer.y : 0
  const rects =
    disks.length > 0
      ? disks.map((disk) => shiftRect(disk.getBoundingClientRect(), dx, dy))
      : fallbackDisks
  for (const rect of rects) {
    for (const id of moonPhaseSlotsFromRect(rect)) add(id)
  }
  return overlapped
}
