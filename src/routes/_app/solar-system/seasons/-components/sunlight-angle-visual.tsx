import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import {
  DIRECT_SUN_DEG,
  INDIRECT_SUN_DEG,
  litGroundSize,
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
}: {
  angleDeg: number
  compact?: boolean
  floating?: boolean
}) {
  const size = litGroundSize(angleDeg)
  const { rays, left, right } = beam(angleDeg)
  const width = Math.max(right - left, 1)
  const first = rays[0]!
  const last = rays[1]!
  const mid = (left + right) / 2

  const stroke = floating ? 8 : 3
  return (
    <svg
      viewBox={floating ? "100 24 400 336" : "0 0 640 360"}
      className={
        floating
          ? "h-full w-full in-data-[layout=bottom]:h-16"
          : compact
            ? "h-36 w-full"
            : "h-72 w-full"
      }
      role="img"
      aria-label={`Lit ground ${size}. The light is ${angleDeg} degrees from straight down.`}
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
        className="in-data-[layout=bottom]:hidden"
      >
        {size}
      </text>
    </svg>
  )
}

function SizeCallout({
  size,
  detail,
  compact = false,
  floating = false,
}: {
  size: number
  detail: string
  compact?: boolean
  floating?: boolean
}) {
  return (
    <p
      className={
        floating
          ? "text-sm leading-snug text-white/75 in-data-[layout=bottom]:text-[10px] in-data-[layout=bottom]:leading-tight"
          : compact
            ? "text-sm leading-snug text-muted-foreground"
            : "text-base leading-snug text-muted-foreground"
      }
    >
      Lit ground{" "}
      <span
        className={
          floating
            ? "font-heading text-2xl font-semibold text-amber-400 tabular-nums in-data-[layout=bottom]:text-[13px] in-data-[layout=bottom]:leading-none"
            : compact
              ? "font-heading text-2xl font-semibold text-amber-500 tabular-nums"
              : "font-heading text-4xl font-semibold text-amber-500 tabular-nums"
        }
      >
        {size}
      </span>
      . {detail}
    </p>
  )
}

/** Step 2. Direct and indirect, side by side, with the lit-ground size called out. */
export function SunlightCompare({
  compact = false,
  floating = false,
}: {
  compact?: boolean
  /** Step 4. Small cards over the seasons canvas. */
  floating?: boolean
}) {
  const direct = litGroundSize(DIRECT_SUN_DEG)
  const indirect = litGroundSize(INDIRECT_SUN_DEG)
  const heading = floating
    ? "font-heading text-lg font-semibold tracking-tight in-data-[layout=bottom]:text-[11px] in-data-[layout=bottom]:leading-tight"
    : compact
      ? "font-heading text-xl font-semibold tracking-tight"
      : "font-heading text-4xl font-semibold tracking-tight"
  const section = floating
    ? "flex min-h-0 flex-col gap-1 overflow-hidden rounded-xl border border-white/15 bg-[#0f172a]/90 p-3 text-white shadow-lg backdrop-blur-sm in-data-[layout=bottom]:min-w-0 in-data-[layout=bottom]:gap-0.5 in-data-[layout=bottom]:p-1.5"
    : compact
      ? "flex flex-col gap-2 rounded-xl border bg-card p-3 text-card-foreground"
      : "flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground"

  return (
    <div
      className={
        floating
          ? "grid h-full min-h-0 grid-rows-2 gap-2 in-data-[layout=bottom]:h-auto in-data-[layout=bottom]:grid-cols-2 in-data-[layout=bottom]:grid-rows-1 in-data-[layout=bottom]:gap-1.5"
          : compact
            ? "grid grid-cols-2 gap-2"
            : "grid gap-4 lg:grid-cols-2"
      }
    >
      <section className={section}>
        <div className={floating ? "min-w-0" : "min-w-0 flex-1"}>
          <h2 className={heading}>Direct</h2>
          <SizeCallout
            compact={compact}
            floating={floating}
            size={direct}
            detail="The patch is small, so this light stays bright."
          />
        </div>
        <div
          className={
            floating
              ? "min-h-0 flex-1 in-data-[layout=bottom]:flex-none"
              : undefined
          }
        >
          <SunlightBeamFigure
            compact={compact}
            floating={floating}
            angleDeg={DIRECT_SUN_DEG}
          />
        </div>
      </section>
      <section className={section}>
        <div className={floating ? "min-w-0" : "min-w-0 flex-1"}>
          <h2 className={heading}>Indirect</h2>
          <SizeCallout
            compact={compact}
            floating={floating}
            size={indirect}
            detail="Same light, bigger patch, so each spot gets less."
          />
        </div>
        <div
          className={
            floating
              ? "min-h-0 flex-1 in-data-[layout=bottom]:flex-none"
              : undefined
          }
        >
          <SunlightBeamFigure
            compact={compact}
            floating={floating}
            angleDeg={INDIRECT_SUN_DEG}
          />
        </div>
      </section>
    </div>
  )
}

/** Step 3. Drag the angle and watch the lit-ground number grow. */
export function SunlightAngleVisual() {
  const [angleDeg, setAngleDeg] = useState(DIRECT_SUN_DEG)
  const size = litGroundSize(angleDeg)
  const direct = litGroundSize(DIRECT_SUN_DEG)

  return (
    <div className="flex flex-col gap-4">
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
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={angleDeg === DIRECT_SUN_DEG ? "default" : "outline"}
          aria-pressed={angleDeg === DIRECT_SUN_DEG}
          onClick={() => setAngleDeg(DIRECT_SUN_DEG)}
        >
          Direct
        </Button>
        <Button
          type="button"
          size="sm"
          variant={angleDeg === INDIRECT_SUN_DEG ? "default" : "outline"}
          aria-pressed={angleDeg === INDIRECT_SUN_DEG}
          onClick={() => setAngleDeg(INDIRECT_SUN_DEG)}
        >
          Indirect
        </Button>
        <div className="min-w-40 flex-1">
          <Slider
            aria-label="Angle of the sunlight from straight down"
            min={0}
            max={60}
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
      <div className="overflow-hidden rounded-xl border bg-card text-card-foreground">
        <SunlightBeamFigure angleDeg={angleDeg} />
      </div>
    </div>
  )
}
