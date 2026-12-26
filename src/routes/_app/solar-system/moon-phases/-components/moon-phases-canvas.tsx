import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react"

import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import {
  MOON_PHASE_IDS,
  MOON_PHASES,
  dayFromMoonOrbitPointer,
  moonOrbitPoint,
  moonPhaseFromDay,
  phaseAngleFromDay,
  type MoonPhaseId,
  type MoonSkyView,
} from "@/lib/solar-system/moon/moon-phase-model"
import { moonSkyViewFooter } from "@/lib/solar-system/moon/moon-sky-view"
import { moonDirectionTeachCaptions } from "@/lib/solar-system/moon/moon-phases-wizard"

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
  selectedPhase = null,
  onPickSlot,
  skyView = "both",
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
  selectedPhase?: MoonPhaseId | null
  onPickSlot?: (slotId: MoonPhaseId) => void
  skyView?: MoonSkyView
}) {
  const reactId = useId().replace(/:/g, "")
  const frameRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const [box, setBox] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const el = frameRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      setBox({ width: rect.width, height: rect.height })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const usableHeight = Math.max(0, box.height - Math.max(0, bottomInset))
  const compact = box.width < 720 || usableHeight < 420
  const frameClass = fillParent
    ? "relative h-full min-h-0 w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white"
    : fillFrame
      ? "relative h-[calc(100svh-var(--app-header-h)-2rem)] w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white"
      : "relative h-[min(68vh,620px)] w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white"

  const seekFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!allowSeek || !onDayChange || view !== "orbit") return
    const frame = frameRef.current
    if (!frame) return
    const rect = frame.getBoundingClientRect()
    const layout = orbitLayout(
      box.width,
      usableHeight,
      compact,
      earthViewReserve(compact, earthViewLarge, skyView)
    )
    onDayChange(
      dayFromMoonOrbitPointer(
        event.clientX - rect.left,
        event.clientY - rect.top,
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
      {box.width > 0 && box.height > 0 ? (
        view === "overview" ? (
          <OverviewScene
            width={box.width}
            height={usableHeight}
            compact={compact}
            showOrbitLabels={showOrbitLabels}
            reactId={reactId}
            skyView={skyView}
          />
        ) : view === "compare-shadow" ? (
          <CompareShadowScene
            width={box.width}
            height={usableHeight}
            compact={compact}
            locked={compareLocked}
            onPick={onPickCompare}
            skyView={skyView}
          />
        ) : view === "shape-teach" ? (
          <ShapeTeachScene
            width={box.width}
            height={usableHeight}
            compact={compact}
            skyView={skyView}
          />
        ) : view === "direction-teach" ? (
          <DirectionTeachScene
            width={box.width}
            height={usableHeight}
            compact={compact}
            answerRevealed={answerRevealed}
            skyView={skyView}
          />
        ) : view === "earth-closeup" ? (
          <EarthCloseupScene
            width={box.width}
            height={usableHeight}
            day={day}
            lighting={earthCloseupLighting}
            caption={caption}
            skyView={skyView}
          />
        ) : view === "place" ? (
          <PlaceScene
            width={box.width}
            height={usableHeight}
            compact={compact}
            placedPhases={placedPhases}
            selectedPhase={selectedPhase}
            onPickSlot={onPickSlot}
            showOrbitLabels={showOrbitLabels}
            reactId={reactId}
            skyView={skyView}
          />
        ) : (
          <OrbitScene
            width={box.width}
            height={usableHeight}
            compact={compact}
            day={day}
            showEarthView={showEarthView}
            earthViewLarge={earthViewLarge}
            showAllMoons={view === "space"}
            caption={caption}
            showPhaseName={showPhaseName}
            showLitPercent={showLitPercent}
            showWaxingWaning={showWaxingWaning}
            showOrbitLabels={showOrbitLabels}
            reactId={reactId}
            skyView={skyView}
          />
        )
      ) : null}
      <p
        className="pointer-events-none absolute left-3 text-xs text-white/70"
        style={{ bottom: Math.max(0, bottomInset) + 8 }}
      >
        {view === "shape-teach" ||
        view === "direction-teach" ||
        view === "compare-shadow" ? null : (
          <span className="block">Sizes and distances are not to scale.</span>
        )}
        {view === "space" ? null : (
          <span className="block">{moonSkyViewFooter(skyView)}</span>
        )}
      </p>
    </div>
  )
}

function earthViewReserve(
  compact: boolean,
  large: boolean,
  skyView: MoonSkyView
) {
  if (!large) return { right: 0, top: 0 }
  if (compact) return { right: 0, top: skyView === "both" ? 320 : 300 }
  return { right: skyView === "both" ? 360 : 268, top: 0 }
}

function orbitLayout(
  width: number,
  height: number,
  compact: boolean,
  reserve: { right: number; top: number; bottom?: number } = {
    right: 0,
    top: 0,
  }
) {
  const sunSize = compact ? 56 : 84
  const earthSize = compact ? 52 : 72
  const moonSize = compact ? 28 : 40
  const leftPad = compact ? 78 : 108
  const rightPad = Math.max(compact ? 72 : 96, reserve.right)
  const top = Math.max(0, reserve.top)
  const bottom = Math.max(0, reserve.bottom ?? 48)
  const usable = Math.max(0, height - top - bottom)
  const cx = Math.min(
    width - rightPad - 70,
    Math.max(width * 0.54, leftPad + sunSize)
  )
  const cy = top + usable * 0.52
  const rx = Math.max(
    70,
    Math.min(width * 0.26, cx - leftPad - sunSize * 0.35, width - cx - rightPad)
  )
  const ry = Math.max(
    40,
    Math.min(usable * 0.3, cy - top - 36, height - bottom - cy - 48)
  )
  return { sunSize, earthSize, moonSize, cx, cy, rx, ry }
}

function OverviewScene({
  width,
  height,
  compact,
  showOrbitLabels,
  reactId,
  skyView,
}: {
  width: number
  height: number
  compact: boolean
  showOrbitLabels: boolean
  reactId: string
  skyView: MoonSkyView
}) {
  const layout = orbitLayout(width, height, compact, {
    right: 0,
    top: compact ? 72 : 48,
    bottom: skyView === "both" ? 64 : 48,
  })
  const earthView = compact ? 18 : 24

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
        const outward =
          skyView === "both" ? (compact ? 1.62 : 1.7) : compact ? 1.42 : 1.48
        const labelX = layout.cx + (point.x - layout.cx) * outward
        const labelY = layout.cy + (point.y - layout.cy) * outward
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
                left: labelX,
                top: labelY,
                transform: "translate(-50%, -50%)",
              }}
            >
              <EarthViewMoons
                sizePx={earthView}
                phaseAngleDeg={phase.angleDeg}
                skyView={skyView}
                title={phase.name}
              />
              <span
                className={`text-center font-medium text-white ${
                  skyView === "both" ? "max-w-40" : "max-w-24"
                } ${compact ? "text-[10px] leading-tight" : "text-xs"}`}
              >
                {phase.name}
              </span>
            </div>
          </div>
        )
      })}
      <p className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 text-sm text-white/80">
        Each Moon is half lit by the Sun. The small disks show what Earth sees.
      </p>
    </>
  )
}

function PlaceScene({
  width,
  height,
  compact,
  placedPhases,
  selectedPhase,
  onPickSlot,
  showOrbitLabels,
  reactId,
  skyView,
}: {
  width: number
  height: number
  compact: boolean
  placedPhases: readonly MoonPhaseId[]
  selectedPhase: MoonPhaseId | null
  onPickSlot?: (slotId: MoonPhaseId) => void
  showOrbitLabels: boolean
  reactId: string
  skyView: MoonSkyView
}) {
  const layout = orbitLayout(width, height, compact)
  const slotSize = compact ? 56 : 68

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
                  sizePx={slotSize}
                  phaseAngleDeg={phase.angleDeg}
                  skyView={skyView}
                  title={phase.name}
                />
                <span
                  className={`max-w-24 text-center font-medium text-white ${
                    compact ? "text-[10px] leading-tight" : "text-xs"
                  }`}
                >
                  {phase.name}
                </span>
              </>
            ) : (
              <button
                type="button"
                data-moon-slot={phase.id}
                aria-label="Empty orbit slot"
                className={`rounded-full border-2 border-dashed bg-white/5 ${
                  selectedPhase
                    ? "border-white/70 hover:bg-white/15"
                    : "border-white/35 hover:bg-white/10"
                }`}
                style={{ width: slotSize, height: slotSize }}
                onClick={() => onPickSlot?.(phase.id)}
              />
            )}
          </div>
        )
      })}
      {MOON_PHASES.every((phase) => placedPhases.includes(phase.id)) ? null : (
        <p className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 text-sm text-white/80">
          Drop each Moon picture on its place in the orbit.
        </p>
      )}
    </>
  )
}

function OrbitScene({
  width,
  height,
  compact,
  day,
  showEarthView,
  earthViewLarge,
  showAllMoons,
  caption,
  showPhaseName,
  showLitPercent,
  showWaxingWaning,
  showOrbitLabels,
  reactId,
  skyView,
}: {
  width: number
  height: number
  compact: boolean
  day: number
  showEarthView: boolean
  earthViewLarge: boolean
  showAllMoons: boolean
  caption?: string
  showPhaseName: boolean
  showLitPercent: boolean
  showWaxingWaning: boolean
  showOrbitLabels: boolean
  reactId: string
  skyView: MoonSkyView
}) {
  const layout = orbitLayout(
    width,
    height,
    compact,
    earthViewReserve(compact, earthViewLarge, skyView)
  )
  const moon = moonOrbitPoint(day, layout.cx, layout.cy, layout.rx, layout.ry)
  const phase = moonPhaseFromDay(day)
  const earthViewSize = earthViewLarge
    ? compact
      ? skyView === "both"
        ? 120
        : 160
      : skyView === "both"
        ? 148
        : 220
    : compact
      ? 64
      : 88
  const stackEarthView = earthViewLarge && compact

  return (
    <>
      <OrbitRings layout={layout} reactId={reactId} />
      {showOrbitLabels ? <OrbitDirectionLabels layout={layout} /> : null}
      <SunAndEarth layout={layout} />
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
      {caption ? (
        <p
          className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 text-sm font-medium text-white ${
            stackEarthView ? "top-[18.75rem]" : "top-3"
          }`}
        >
          {caption}
        </p>
      ) : (
        <p
          className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 text-sm text-white/80 ${
            stackEarthView ? "top-[18.75rem]" : "top-3"
          }`}
        >
          The Sun always lights half of the Moon.
        </p>
      )}
      {showEarthView ? (
        <div
          className={
            stackEarthView
              ? "pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2"
              : "pointer-events-none absolute top-3 right-3 z-30"
          }
        >
          <EarthViewInset
            day={day}
            sizePx={earthViewSize}
            compact={earthViewLarge ? false : compact}
            showPhaseName={showPhaseName}
            showLitPercent={showLitPercent}
            showWaxingWaning={showWaxingWaning}
            skyView={skyView}
          />
        </div>
      ) : null}
    </>
  )
}

function EarthCloseupScene({
  width,
  height,
  day,
  lighting,
  caption,
  skyView,
}: {
  width: number
  height: number
  day: number
  lighting: "earth-view" | "full"
  caption?: string
  skyView: MoonSkyView
}) {
  const size = Math.max(120, Math.min(width, height) * 0.42)
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
      {lighting === "earth-view" ? (
        <EarthViewMoons
          sizePx={size}
          phaseAngleDeg={phaseAngleFromDay(day)}
          skyView={skyView}
          showLabel
        />
      ) : (
        <MoonDisk
          sizePx={size}
          phaseAngleDeg={phaseAngleFromDay(day)}
          lighting={lighting}
          hemisphere={skyView === "south" ? "south" : "north"}
        />
      )}
      <p className="text-sm text-white/80">
        {caption ?? "The Moon from Earth"}
      </p>
    </div>
  )
}

function teachFigureSize(width: number, height: number, compact: boolean) {
  return Math.max(
    80,
    Math.min(width * 0.28, height * 0.32, compact ? 112 : 176)
  )
}

function TeachFigureRow({
  height,
  children,
}: {
  height: number
  children: ReactNode
}) {
  return (
    <div
      className="absolute inset-x-0 top-0 flex items-center justify-center gap-4 px-3 pb-8 md:gap-12 md:px-4"
      style={{ height }}
    >
      {children}
    </div>
  )
}

function ShapeTeachScene({
  width,
  height,
  compact,
  skyView,
}: {
  width: number
  height: number
  compact: boolean
  skyView: MoonSkyView
}) {
  const size = teachFigureSize(width, height, compact)
  return (
    <TeachFigureRow height={height}>
      <ShapeTeachFigure
        name="Crescent"
        caption={["Less than half lit", "A thin curved strip"]}
        sizePx={size}
        phaseAngleDeg={45}
        skyView={skyView}
      />
      <ShapeTeachFigure
        name="Gibbous"
        caption={["More than half lit"]}
        sizePx={size}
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
  width,
  height,
  compact,
  answerRevealed,
  skyView,
}: {
  width: number
  height: number
  compact: boolean
  answerRevealed: boolean
  skyView: MoonSkyView
}) {
  const size = teachFigureSize(width, height, compact)
  const [progress, setProgress] = useState(0)
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

  useEffect(() => {
    if (reduceMotion) return
    let frame = 0
    const started = performance.now()
    const tick = (now: number) => {
      setProgress(directionTeachProgress(now - started))
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [reduceMotion])

  const waxingAngle = reduceMotion
    ? 45
    : WAXING_TEACH_START_DEG +
      progress * (WAXING_TEACH_END_DEG - WAXING_TEACH_START_DEG)
  const waningAngle = reduceMotion
    ? 315
    : WANING_TEACH_START_DEG +
      progress * (WANING_TEACH_END_DEG - WANING_TEACH_START_DEG)

  return (
    <TeachFigureRow height={height}>
      <ShapeTeachFigure
        name="Waxing"
        caption={
          answerRevealed ? moonDirectionTeachCaptions(skyView, true) : []
        }
        sizePx={size}
        phaseAngleDeg={waxingAngle}
        skyView={skyView}
      />
      <ShapeTeachFigure
        name="Waning"
        caption={
          answerRevealed ? moonDirectionTeachCaptions(skyView, false) : []
        }
        sizePx={size}
        phaseAngleDeg={waningAngle}
        skyView={skyView}
      />
    </TeachFigureRow>
  )
}

function ShapeTeachFigure({
  name,
  caption,
  sizePx,
  phaseAngleDeg,
  skyView,
}: {
  name: string
  caption: readonly string[]
  sizePx: number
  phaseAngleDeg: number
  skyView: MoonSkyView
}) {
  return (
    <figure
      className={`flex flex-col items-center gap-2 ${
        skyView === "both" ? "max-w-80" : "max-w-56"
      }`}
    >
      <EarthViewMoons
        sizePx={sizePx}
        phaseAngleDeg={phaseAngleDeg}
        skyView={skyView}
        showLabel
        title={`${name} Moon`}
      />
      <figcaption className="text-center">
        <p className="text-lg font-semibold text-white">{name}</p>
        {caption.map((line) => (
          <p key={line} className="mt-1 text-sm leading-snug text-white/80">
            {line}
          </p>
        ))}
      </figcaption>
    </figure>
  )
}

function CompareShadowScene({
  width,
  height,
  compact,
  locked,
  onPick,
  skyView,
}: {
  width: number
  height: number
  compact: boolean
  locked: boolean
  onPick?: (choice: "phase" | "shadow") => void
  skyView: MoonSkyView
}) {
  const size = Math.max(
    96,
    Math.min(width * 0.28, height * 0.38, compact ? 120 : 168)
  )
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-6 px-4 md:gap-12">
      <CompareChoice
        label="A"
        caption={locked ? "Real crescent" : undefined}
        disabled={locked || !onPick}
        onPick={() => onPick?.("phase")}
      >
        <EarthViewMoons
          sizePx={size}
          phaseAngleDeg={45}
          skyView={skyView}
          title="Real crescent"
        />
      </CompareChoice>
      <CompareChoice
        label="B"
        caption={locked ? "Round shadow" : undefined}
        disabled={locked || !onPick}
        onPick={() => onPick?.("shadow")}
      >
        <MoonDisk
          sizePx={size}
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
  children,
}: {
  label: string
  caption?: string
  disabled: boolean
  onPick: () => void
  children: ReactNode
}) {
  const body = (
    <>
      <span className="text-lg font-semibold text-white">{label}</span>
      {children}
      {caption ? (
        <span className="max-w-40 text-center text-sm text-white/80">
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

function OrbitDirectionLabels({
  layout,
}: {
  layout: ReturnType<typeof orbitLayout>
}) {
  const inset = Math.max(18, layout.moonSize * 0.7)
  const labelClass =
    "pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 text-xs font-medium tracking-wide text-white/75"
  return (
    <>
      <span
        className={labelClass}
        style={{
          left: layout.cx,
          top: layout.cy + layout.ry - inset,
        }}
      >
        Waxing
      </span>
      <span
        className={labelClass}
        style={{
          left: layout.cx,
          top: layout.cy - layout.ry + inset,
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
  layout: ReturnType<typeof orbitLayout>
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
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="2"
      />
      <title>{reactId}</title>
    </svg>
  )
}

function SunAndEarth({ layout }: { layout: ReturnType<typeof orbitLayout> }) {
  const sunX = Math.max(
    layout.sunSize / 2 + 12,
    layout.cx - layout.rx - layout.sunSize * 0.85
  )
  return (
    <>
      <img
        src={bodyDiskSrc("Sun", "star")}
        alt=""
        className="pointer-events-none absolute z-10 max-w-none"
        style={{
          left: sunX,
          top: layout.cy,
          width: layout.sunSize,
          height: layout.sunSize,
          transform: "translate(-50%, -50%)",
        }}
      />
      <img
        src={bodyDiskSrc("Earth", "planet")}
        alt=""
        className="pointer-events-none absolute z-10 max-w-none"
        style={{
          left: layout.cx,
          top: layout.cy,
          width: layout.earthSize,
          height: layout.earthSize,
          transform: "translate(-50%, -50%)",
        }}
      />
      <span
        className="pointer-events-none absolute z-10 text-xs font-medium text-white/80"
        style={{
          left: sunX,
          top: layout.cy + layout.sunSize / 2 + 6,
          transform: "translateX(-50%)",
        }}
      >
        Sun
      </span>
      <span
        className="pointer-events-none absolute z-10 text-xs font-medium text-white/80"
        style={{
          left: layout.cx,
          top: layout.cy + layout.earthSize / 2 + 6,
          transform: "translateX(-50%)",
        }}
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

export function moonPhaseSlotFromPoint(
  clientX: number,
  clientY: number
): MoonPhaseId | null {
  const node = document.elementFromPoint(clientX, clientY)
  const fromPoint = moonPhaseIdFromSlot(
    node?.closest("[data-moon-slot]") ?? null
  )
  if (fromPoint) return fromPoint
  const pad = 12
  let nearest: { id: MoonPhaseId; dist: number } | null = null
  for (const slot of document.querySelectorAll("[data-moon-slot]")) {
    const rect = slot.getBoundingClientRect()
    if (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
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
