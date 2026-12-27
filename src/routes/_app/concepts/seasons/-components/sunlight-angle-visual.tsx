import { useRef, useState, type PointerEvent } from "react"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import {
  DIRECT_SUN_DEG,
  INDIRECT_SUN_DEG,
  INDIRECT_SUNLIGHT_FROM_DEG,
  SUNLIGHT_ANGLE_MAX_DEG,
  litGroundSize,
  sunlightAngleFromOffset,
} from "@/lib/solar-system/tilt/sunlight-spread"

const GROUND_Y = 248
const HIT_X = 320
const RAY_DISTANCE = 180
const HALF_BUNDLE = 42

type Ray = { x1: number; y1: number; x2: number; y2: number }

function beam(angleDeg: number): { rays: Ray[]; left: number; right: number } {
  const theta = (angleDeg * Math.PI) / 180
  const dx = Math.sin(theta)
  const dy = Math.cos(theta)
  const px = Math.cos(theta)
  const py = -Math.sin(theta)
  const origin = {
    x: HIT_X - dx * RAY_DISTANCE,
    y: GROUND_Y - dy * RAY_DISTANCE,
  }
  const offsets = [-HALF_BUNDLE, HALF_BUNDLE]
  const rays = offsets.map((offset) => {
    const x1 = origin.x + px * offset
    const y1 = origin.y + py * offset
    const t = (GROUND_Y - y1) / dy
    return { x1, y1, x2: x1 + dx * t, y2: GROUND_Y }
  })
  const xs = rays.map((ray) => ray.x2)
  return { rays, left: Math.min(...xs), right: Math.max(...xs) }
}

function SunlightBeamFigure({
  angleDeg,
  compact = false,
  floating = false,
  pulseSize = false,
  fillStage = false,
  onAngleChange,
}: {
  angleDeg: number
  compact?: boolean
  floating?: boolean
  /** Step 4. Grow and glow the lit-ground number after Show the answer. */
  pulseSize?: boolean
  /** Export stage. Let the beam figure grow with the frame. */
  fillStage?: boolean
  /** Step 5. Drag on the diagram to set the angle from straight down. */
  onAngleChange?: (angleDeg: number) => void
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)
  const size = litGroundSize(angleDeg)
  const { rays, left, right } = beam(angleDeg)
  const width = Math.max(right - left, 1)
  const first = rays[0]!
  const last = rays[1]!
  const mid = (left + right) / 2
  const theta = (angleDeg * Math.PI) / 180
  const normalLen = floating ? 110 : 96
  const arcR = floating ? 58 : compact ? 42 : 52
  const half = theta / 2
  const angleFont = floating ? 36 : compact ? 16 : 48
  const angleGap = floating ? 28 : compact ? 14 : 42
  /** Beam leans left of straight-up, so the arc and label sit on that side. */
  const arcLabelX = HIT_X - Math.sin(half) * (arcR + angleGap)
  const arcLabelY = GROUND_Y - Math.cos(half) * (arcR + angleGap)
  const beamTipX = HIT_X - Math.sin(theta) * normalLen
  const beamTipY = GROUND_Y - Math.cos(theta) * normalLen
  const arcEndX = HIT_X - Math.sin(theta) * arcR
  const arcEndY = GROUND_Y - Math.cos(theta) * arcR
  const showArc = angleDeg >= 1
  const angleLabel = `${Math.round(angleDeg)}°`
  const canDrag = Boolean(onAngleChange)

  const angleFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return null
    const ctm = svg.getScreenCTM()
    if (!ctm) return null
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      ctm.inverse()
    )
    return sunlightAngleFromOffset(HIT_X - local.x, GROUND_Y - local.y)
  }

  const startDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (!onAngleChange || event.button !== 0) return
    event.preventDefault()
    dragging.current = true
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      /* already captured or unsupported */
    }
    const next = angleFromPointer(event)
    if (next != null) onAngleChange(next)
  }

  const moveDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (!onAngleChange || !dragging.current) return
    const next = angleFromPointer(event)
    if (next != null) onAngleChange(next)
  }

  const endDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (!dragging.current) return
    dragging.current = false
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    } catch {
      /* not captured */
    }
  }

  const stroke = floating ? 8 : 3
  return (
    <svg
      ref={svgRef}
      viewBox={floating ? "100 24 400 336" : "0 0 640 360"}
      className={
        floating
          ? "h-full w-full in-data-[layout=bottom]:h-16"
          : fillStage
            ? canDrag
              ? "h-full min-h-0 w-full flex-1 cursor-grab touch-none select-none active:cursor-grabbing"
              : "h-full min-h-0 w-full flex-1"
            : compact
              ? "h-36 w-full"
              : canDrag
                ? "h-72 w-full cursor-grab touch-none select-none active:cursor-grabbing"
                : "h-72 w-full"
      }
      role="img"
      tabIndex={canDrag ? 0 : undefined}
      aria-label={
        canDrag
          ? `Drag the light to change the angle. Lit ground ${size}. The light is ${angleDeg} degrees from straight down.`
          : `Lit ground ${size}. The light is ${angleDeg} degrees from straight down.`
      }
      onPointerDown={canDrag ? startDrag : undefined}
      onPointerMove={canDrag ? moveDrag : undefined}
      onPointerUp={canDrag ? endDrag : undefined}
      onPointerCancel={canDrag ? endDrag : undefined}
    >
      <line
        x1="28"
        y1={GROUND_Y}
        x2="612"
        y2={GROUND_Y}
        stroke="currentColor"
        strokeWidth={stroke}
        className="text-foreground/70"
      />
      <polygon
        points={`${first.x1},${first.y1} ${last.x1},${last.y1} ${last.x2},${last.y2} ${first.x2},${first.y2}`}
        className="fill-amber-400/35"
      />
      {rays.map((ray) => (
        <line
          key={`${ray.x1}-${ray.y1}`}
          x1={ray.x1}
          y1={ray.y1}
          x2={ray.x2}
          y2={ray.y2}
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-amber-500"
        />
      ))}
      <line
        x1={HIT_X}
        y1={GROUND_Y}
        x2={HIT_X}
        y2={GROUND_Y - normalLen}
        stroke="currentColor"
        strokeWidth={floating ? 3 : 1.5}
        strokeDasharray={floating ? "10 8" : "6 5"}
        className="text-foreground/55"
      />
      {showArc ? (
        <path
          d={`M ${HIT_X} ${GROUND_Y - arcR} A ${arcR} ${arcR} 0 0 0 ${arcEndX} ${arcEndY}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={floating ? 4 : 2}
          className="text-sky-500"
        />
      ) : null}
      <line
        x1={HIT_X}
        y1={GROUND_Y}
        x2={beamTipX}
        y2={beamTipY}
        stroke="currentColor"
        strokeWidth={floating ? 3 : 1.5}
        className="text-foreground/40"
      />
      <text
        x={
          showArc
            ? arcLabelX
            : HIT_X - (floating ? 36 : HALF_BUNDLE + angleFont * 0.7)
        }
        y={showArc ? arcLabelY : GROUND_Y - normalLen * 0.55}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={angleFont}
        fontWeight="700"
        fill="currentColor"
        className="text-sky-600 in-data-[layout=bottom]:hidden dark:text-sky-400"
      >
        {angleLabel}
      </text>
      <rect
        x={left}
        y={GROUND_Y}
        width={width}
        height={floating ? 22 : 16}
        className="fill-amber-500"
      />
      <line
        x1={left}
        y1={GROUND_Y + (floating ? 22 : 16)}
        x2={left}
        y2={GROUND_Y + (floating ? 52 : 40)}
        stroke="currentColor"
        strokeWidth={floating ? 4 : 2}
      />
      <line
        x1={right}
        y1={GROUND_Y + (floating ? 22 : 16)}
        x2={right}
        y2={GROUND_Y + (floating ? 52 : 40)}
        stroke="currentColor"
        strokeWidth={floating ? 4 : 2}
      />
      <line
        x1={left}
        y1={GROUND_Y + (floating ? 42 : 32)}
        x2={right}
        y2={GROUND_Y + (floating ? 42 : 32)}
        stroke="currentColor"
        strokeWidth={floating ? 4 : 2}
      />
      <text
        x={mid}
        y={GROUND_Y + (floating ? 88 : 72)}
        textAnchor="middle"
        fontSize={floating ? 48 : compact ? 22 : 40}
        fontWeight="700"
        fill="currentColor"
        className={
          pulseSize
            ? "seasons-lit-ground-pulse in-data-[layout=bottom]:hidden"
            : "in-data-[layout=bottom]:hidden"
        }
      >
        {size}
      </text>
    </svg>
  )
}

function CardDetail({
  detail,
  compact = false,
  floating = false,
}: {
  detail: string
  compact?: boolean
  floating?: boolean
}) {
  return (
    <p
      className={
        floating
          ? "text-sm leading-snug text-white/75 in-data-[layout=bottom]:hidden"
          : compact
            ? "text-sm leading-snug text-muted-foreground"
            : "text-base leading-snug text-muted-foreground"
      }
    >
      {detail}
    </p>
  )
}

/** Step 4. Direct and indirect, side by side, with the lit-ground size called out. */
export function SunlightCompare({
  compact = false,
  floating = false,
  pulseSizes = false,
  fillStage = false,
  transparentBackground = false,
}: {
  compact?: boolean
  /** Step 6–7. Small cards over the seasons canvas. */
  floating?: boolean
  /** Step 4. Pulse 100 and 174 after Show the answer. */
  pulseSizes?: boolean
  /** Export stage. Stretch the cards and beam figures across the frame. */
  fillStage?: boolean
  transparentBackground?: boolean
}) {
  const heading = floating
    ? "font-heading text-lg font-semibold tracking-tight in-data-[layout=bottom]:text-[11px] in-data-[layout=bottom]:leading-tight"
    : compact
      ? "font-heading text-xl font-semibold tracking-tight"
      : "font-heading text-4xl font-semibold tracking-tight"
  const exportCard = transparentBackground
    ? "flex min-h-0 flex-col gap-3 bg-transparent p-4 text-card-foreground"
    : fillStage
      ? compact
        ? "flex min-h-0 flex-col gap-2 rounded-xl border bg-card p-3 text-card-foreground"
        : "flex min-h-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground"
      : compact
        ? "flex flex-col gap-2 rounded-xl border bg-card p-3 text-card-foreground"
        : "flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground"
  const section = floating
    ? "flex min-h-0 flex-col gap-1 overflow-hidden rounded-xl border border-white/15 bg-[#0f172a]/90 p-3 text-white shadow-lg backdrop-blur-sm in-data-[layout=bottom]:min-w-0 in-data-[layout=bottom]:gap-0.5 in-data-[layout=bottom]:p-1.5"
    : exportCard

  return (
    <div
      className={
        floating
          ? "grid h-full min-h-0 grid-rows-2 gap-2 in-data-[layout=bottom]:h-auto in-data-[layout=bottom]:grid-cols-2 in-data-[layout=bottom]:grid-rows-1 in-data-[layout=bottom]:gap-1.5"
          : fillStage
            ? "grid h-full min-h-0 w-full grid-cols-2 gap-4"
            : compact
              ? "grid grid-cols-2 gap-2"
              : "grid gap-4 md:grid-cols-2"
      }
    >
      <section className={section}>
        <div className={floating || fillStage ? "min-w-0" : "min-w-0 flex-1"}>
          <h2 className={heading}>Direct sunlight</h2>
          <CardDetail
            compact={compact}
            floating={floating}
            detail="Direct sunlight hits a smaller area."
          />
        </div>
        <div
          className={
            floating
              ? "min-h-0 flex-1 in-data-[layout=bottom]:flex-none"
              : fillStage
                ? "flex min-h-0 flex-1"
                : undefined
          }
        >
          <SunlightBeamFigure
            compact={compact}
            floating={floating}
            fillStage={fillStage}
            pulseSize={pulseSizes}
            angleDeg={DIRECT_SUN_DEG}
          />
        </div>
      </section>
      <section className={section}>
        <div className={floating || fillStage ? "min-w-0" : "min-w-0 flex-1"}>
          <h2 className={heading}>Indirect sunlight</h2>
          <CardDetail
            compact={compact}
            floating={floating}
            detail="Indirect sunlight hits a larger area. The larger the angle, the larger the area."
          />
        </div>
        <div
          className={
            floating
              ? "min-h-0 flex-1 in-data-[layout=bottom]:flex-none"
              : fillStage
                ? "flex min-h-0 flex-1"
                : undefined
          }
        >
          <SunlightBeamFigure
            compact={compact}
            floating={floating}
            fillStage={fillStage}
            pulseSize={pulseSizes}
            angleDeg={INDIRECT_SUN_DEG}
          />
        </div>
      </section>
    </div>
  )
}

/** Step 5. Drag the angle and watch the lit-ground number grow. */
export function SunlightAngleVisual({
  angleDeg: angleDegProp,
  onAngleChange,
  showChrome = true,
  fillStage = false,
  transparentBackground = false,
}: {
  angleDeg?: number
  onAngleChange?: (angleDeg: number) => void
  showChrome?: boolean
  /** Export stage. Stretch the figure across the frame. */
  fillStage?: boolean
  transparentBackground?: boolean
} = {}) {
  const [internalAngleDeg, setInternalAngleDeg] = useState(DIRECT_SUN_DEG)
  const angleDeg = angleDegProp ?? internalAngleDeg
  const setAngleDeg = (next: number) => {
    if (angleDegProp == null) setInternalAngleDeg(next)
    onAngleChange?.(next)
  }
  const size = litGroundSize(angleDeg)
  const direct = litGroundSize(DIRECT_SUN_DEG)
  const indirectActive = angleDeg >= INDIRECT_SUNLIGHT_FROM_DEG

  return (
    <div
      className={
        fillStage
          ? "flex h-full min-h-0 w-full flex-col gap-4"
          : "flex flex-col gap-4"
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Lit ground right now</p>
          <p className="font-heading text-6xl font-semibold text-amber-500 tabular-nums">
            {size}
          </p>
        </div>
        <p className="max-w-sm text-sm leading-snug text-muted-foreground">
          Direct is {direct}. Tilt the light and this number gets bigger. The
          light stays the same.
        </p>
      </div>
      {showChrome ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={indirectActive ? "outline" : "default"}
            aria-pressed={!indirectActive}
            onClick={() => setAngleDeg(DIRECT_SUN_DEG)}
          >
            Direct
          </Button>
          <Button
            type="button"
            size="sm"
            variant={indirectActive ? "default" : "outline"}
            aria-pressed={indirectActive}
            onClick={() => setAngleDeg(INDIRECT_SUN_DEG)}
          >
            Indirect
          </Button>
          <div className="min-w-40 flex-1">
            <Slider
              aria-label="Angle of the sunlight from straight down"
              min={0}
              max={SUNLIGHT_ANGLE_MAX_DEG}
              step={1}
              value={[angleDeg]}
              onValueChange={(value) => {
                const next = value[0]
                if (next == null) return
                setAngleDeg(next)
              }}
            />
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">
            {angleDeg}° from straight down
          </p>
        </div>
      ) : null}
      <div
        className={
          transparentBackground
            ? "flex min-h-0 flex-1 overflow-hidden bg-transparent text-card-foreground"
            : fillStage
              ? "flex min-h-0 flex-1 overflow-hidden rounded-xl border bg-card text-card-foreground"
              : "overflow-hidden rounded-xl border bg-card text-card-foreground"
        }
      >
        <SunlightBeamFigure
          angleDeg={angleDeg}
          fillStage={fillStage}
          onAngleChange={showChrome ? setAngleDeg : undefined}
        />
      </div>
    </div>
  )
}
