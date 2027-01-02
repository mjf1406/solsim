import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  dayLengthScene,
  type DayLengthPreset,
  type DayLengthScene,
  type HemisphereDaylight,
} from "@/lib/solar-system/tilt/day-length"

const PRESETS: { id: DayLengthPreset; label: string }[] = [
  { id: "june", label: "June" },
  { id: "december", label: "December" },
  { id: "flat", label: "No tilt (0°)" },
]

const DEG = Math.PI / 180

type ChordSegments = {
  dayX1: number
  dayY1: number
  dayX2: number
  dayY2: number
  nightX1: number
  nightY1: number
  nightX2: number
  nightY2: number
  labelX: number
  labelY: number
}

function latitudeChord(
  cx: number,
  cy: number,
  radius: number,
  tiltDeg: number,
  latitudeDeg: number,
  sunOnRight: boolean
): ChordSegments {
  const tilt = tiltDeg * DEG
  const lat = latitudeDeg * DEG
  const northX = Math.sin(tilt)
  const northY = -Math.cos(tilt)
  const eqX = Math.cos(tilt)
  const eqY = Math.sin(tilt)

  const midX = cx + radius * Math.sin(lat) * northX
  const midY = cy + radius * Math.sin(lat) * northY
  const half = radius * Math.cos(lat)

  // Two endpoints of the latitude circle projected onto the 2D globe.
  const leftX = midX - half * eqX
  const leftY = midY - half * eqY
  const rightX = midX + half * eqX
  const rightY = midY + half * eqY

  // Vertical terminator sits at x = cx.
  const denom = rightX - leftX
  const tRaw = Math.abs(denom) > 1e-6 ? (cx - leftX) / denom : 0.5
  const t = Math.min(1, Math.max(0, tRaw))
  const splitX = leftX + (rightX - leftX) * t
  const splitY = leftY + (rightY - leftY) * t

  if (sunOnRight) {
    return {
      nightX1: leftX,
      nightY1: leftY,
      nightX2: splitX,
      nightY2: splitY,
      dayX1: splitX,
      dayY1: splitY,
      dayX2: rightX,
      dayY2: rightY,
      labelX: rightX + 12,
      labelY: rightY,
    }
  }
  return {
    dayX1: leftX,
    dayY1: leftY,
    dayX2: splitX,
    dayY2: splitY,
    nightX1: splitX,
    nightY1: splitY,
    nightX2: rightX,
    nightY2: rightY,
    labelX: leftX - 12,
    labelY: leftY,
  }
}

function DayLengthGlobe({
  scene,
  fill = false,
}: {
  scene: DayLengthScene
  fill?: boolean
}) {
  const width = 640
  const height = 340
  const cx = width / 2
  const cy = height / 2
  const radius = 112
  const axisHalf = 148
  const tilt = scene.tiltDeg * DEG
  const northX = Math.sin(tilt)
  const northY = -Math.cos(tilt)
  const eqX = Math.cos(tilt)
  const eqY = Math.sin(tilt)

  const northChord = latitudeChord(
    cx,
    cy,
    radius,
    scene.tiltDeg,
    scene.north.latitudeDeg,
    scene.sunOnRight
  )
  const southChord = latitudeChord(
    cx,
    cy,
    radius,
    scene.tiltDeg,
    scene.south.latitudeDeg,
    scene.sunOnRight
  )

  const sunRayOffsets = [-76, 0, 76]
  const sunSliverWidth = 36
  const rayStartX = scene.sunOnRight ? width - sunSliverWidth : sunSliverWidth
  const rayEndX = scene.sunOnRight ? cx + radius + 24 : cx - radius - 24
  const arrowDir = scene.sunOnRight ? -1 : 1
  const clipId = `day-length-globe-${scene.preset}`
  const sunClipId = `day-length-sun-${scene.preset}`

  return (
    <div
      className={
        fill
          ? "flex h-full min-h-0 items-center overflow-hidden rounded-xl bg-[#020617] text-white"
          : "overflow-hidden rounded-xl bg-[#020617] text-white"
      }
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={fill ? "h-full w-full" : "h-64 w-full sm:h-72"}
        role="img"
        aria-label={`Earth in ${scene.preset === "flat" ? "no tilt" : scene.preset}. North gets ${scene.north.daylightHours.toFixed(1)} hours of daylight. South gets ${scene.south.daylightHours.toFixed(1)} hours of daylight.`}
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx={cx} cy={cy} r={radius} />
          </clipPath>
          <clipPath id={sunClipId}>
            <rect
              x={scene.sunOnRight ? width - sunSliverWidth : 0}
              y={0}
              width={sunSliverWidth}
              height={height}
            />
          </clipPath>
        </defs>

        {/* Sun sliver on the lit edge */}
        <g clipPath={`url(#${sunClipId})`}>
          <circle
            cx={scene.sunOnRight ? width + 220 : -220}
            cy={cy}
            r={256}
            fill="#fbbf24"
          />
        </g>

        {/* Incoming sunlight arrows */}
        {sunRayOffsets.map((offset) => {
          const y = cy + offset
          return (
            <g key={offset}>
              <line
                x1={rayStartX}
                y1={y}
                x2={rayEndX}
                y2={y}
                stroke="rgba(251,191,36,0.85)"
                strokeWidth={5}
                strokeLinecap="round"
              />
              <polygon
                points={`${rayEndX + arrowDir * 10},${y} ${rayEndX - arrowDir * 4},${y - 7} ${rayEndX - arrowDir * 4},${y + 7}`}
                fill="rgba(251,191,36,0.95)"
              />
            </g>
          )
        })}

        {/* Sunlit and night halves of the globe */}
        <g clipPath={`url(#${clipId})`}>
          <rect
            x={cx - radius}
            y={cy - radius}
            width={radius * 2}
            height={radius * 2}
            fill="#1e3a5f"
          />
          <rect
            x={scene.sunOnRight ? cx : cx - radius}
            y={cy - radius}
            width={radius}
            height={radius * 2}
            fill="#38bdf8"
            fillOpacity={0.28}
          />
          <rect
            x={scene.sunOnRight ? cx - radius : cx}
            y={cy - radius}
            width={radius}
            height={radius * 2}
            fill="#020617"
            fillOpacity={0.72}
          />
          {/* Equator */}
          <line
            x1={cx - radius * eqX}
            y1={cy - radius * eqY}
            x2={cx + radius * eqX}
            y2={cy + radius * eqY}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth={1.5}
            strokeDasharray="5 5"
          />
          {/* Vertical day / night dividing line */}
          <line
            x1={cx}
            y1={cy - radius}
            x2={cx}
            y2={cy + radius}
            stroke="rgba(255,255,255,0.65)"
            strokeWidth={1.5}
          />
          {/* North 45° latitude path: night + daylight */}
          <line
            x1={northChord.nightX1}
            y1={northChord.nightY1}
            x2={northChord.nightX2}
            y2={northChord.nightY2}
            stroke="rgba(148,163,184,0.45)"
            strokeWidth={8}
            strokeLinecap="butt"
          />
          <line
            x1={northChord.dayX1}
            y1={northChord.dayY1}
            x2={northChord.dayX2}
            y2={northChord.dayY2}
            stroke="#fbbf24"
            strokeWidth={8}
            strokeLinecap="butt"
          />
          {/* South 45° latitude path: night + daylight */}
          <line
            x1={southChord.nightX1}
            y1={southChord.nightY1}
            x2={southChord.nightX2}
            y2={southChord.nightY2}
            stroke="rgba(148,163,184,0.45)"
            strokeWidth={8}
            strokeLinecap="butt"
          />
          <line
            x1={southChord.dayX1}
            y1={southChord.dayY1}
            x2={southChord.dayX2}
            y2={southChord.dayY2}
            stroke="#fbbf24"
            strokeWidth={8}
            strokeLinecap="butt"
          />
        </g>

        {/* Globe rim */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth={2}
        />

        {/* Spin axis */}
        <line
          x1={cx - axisHalf * northX}
          y1={cy - axisHalf * northY}
          x2={cx + axisHalf * northX}
          y2={cy + axisHalf * northY}
          stroke="#ffffff"
          strokeWidth={2.5}
        />
        <circle
          cx={cx + axisHalf * northX}
          cy={cy + axisHalf * northY}
          r={6}
          fill="#fbbf24"
        />
        <circle
          cx={cx - axisHalf * northX}
          cy={cy - axisHalf * northY}
          r={5}
          fill="#38bdf8"
        />

        {/* Day / Night labels */}
        <text
          x={scene.sunOnRight ? cx + radius * 0.92 : cx - radius * 0.92}
          y={24}
          textAnchor="middle"
          fontSize={13}
          fontWeight={600}
          fill="#fbbf24"
        >
          Daylight
        </text>
        <text
          x={scene.sunOnRight ? cx - radius * 0.92 : cx + radius * 0.92}
          y={24}
          textAnchor="middle"
          fontSize={13}
          fontWeight={600}
          fill="rgba(226,232,240,0.7)"
        >
          Night
        </text>

        {/* Latitude callouts */}
        <text
          x={northChord.labelX}
          y={northChord.labelY + 4}
          textAnchor={scene.sunOnRight ? "start" : "end"}
          fontSize={12}
          fontWeight={600}
          fill="#ffffff"
        >
          45° N · {scene.north.daylightHours.toFixed(1)}h
        </text>
        <text
          x={southChord.labelX}
          y={southChord.labelY + 4}
          textAnchor={scene.sunOnRight ? "start" : "end"}
          fontSize={12}
          fontWeight={600}
          fill="#ffffff"
        >
          45° S · {scene.south.daylightHours.toFixed(1)}h
        </text>
      </svg>
    </div>
  )
}

function HemisphereCard({ data }: { data: HemisphereDaylight }) {
  const dayPct = (data.daylightHours / 24) * 100
  const isSummer = data.seasonLabel === "Summer"
  const isWinter = data.seasonLabel === "Winter"
  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-heading text-xl font-semibold tracking-tight">
          {data.label}
        </h2>
        <span
          className={
            isSummer
              ? "rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400"
              : isWinter
                ? "rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-600 dark:text-sky-400"
                : "rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
          }
        >
          {data.seasonLabel}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Daylight in 24 hours</span>
          <span className="font-heading text-2xl font-semibold text-amber-500 tabular-nums">
            {data.daylightHours.toFixed(1)} hrs
          </span>
        </div>
        <div
          className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800"
          role="img"
          aria-label={`${data.daylightHours.toFixed(1)} hours of daylight and ${data.nightHours.toFixed(1)} hours of night`}
        >
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${dayPct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>Day: {data.daylightHours.toFixed(1)}h</span>
          <span>Night: {data.nightHours.toFixed(1)}h</span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 border-t pt-3">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted-foreground">
            Heat absorbed ({data.sunlightLabel.toLowerCase()} sunlight)
          </span>
          <span className="font-semibold tabular-nums">
            {data.heatAbsorbed}%
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={
              isSummer
                ? "h-full rounded-full bg-orange-500 transition-all duration-300"
                : isWinter
                  ? "h-full rounded-full bg-sky-500 transition-all duration-300"
                  : "h-full rounded-full bg-amber-500 transition-all duration-300"
            }
            style={{ width: `${data.heatAbsorbed}%` }}
          />
        </div>
        <p className="text-xs leading-snug text-muted-foreground">
          {isSummer
            ? "More direct sunlight plus a longer day gives the ground much more time to absorb heat."
            : isWinter
              ? "More slanted sunlight plus a shorter day gives the ground less time to absorb heat."
              : "Every place gets 12 hours of daylight all year, so days never grow longer or shorter."}
        </p>
      </div>
    </section>
  )
}

/** Compare daylight hours and heat absorbed between June, December, and 0° tilt. */
export function DayLengthVisual({
  preset: controlledPreset,
  onPresetChange,
  hideControls = false,
  fillStage = false,
}: {
  preset?: DayLengthPreset
  onPresetChange?: (preset: DayLengthPreset) => void
  hideControls?: boolean
  fillStage?: boolean
} = {}) {
  const [internalPreset, setInternalPreset] = useState<DayLengthPreset>("june")
  const preset = controlledPreset ?? internalPreset
  const scene = dayLengthScene(preset)

  const setPreset = (next: DayLengthPreset) => {
    if (controlledPreset == null) setInternalPreset(next)
    onPresetChange?.(next)
  }

  return (
    <div
      className={
        fillStage
          ? "grid h-full w-full grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-3"
          : "flex flex-col gap-4"
      }
    >
      {hideControls ? null : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((item) => (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant={preset === item.id ? "default" : "outline"}
                aria-pressed={preset === item.id}
                onClick={() => setPreset(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Gold bars on Earth show how much of each 24-hour spin stays in the
            Sun.
          </p>
        </div>
      )}

      <DayLengthGlobe scene={scene} fill={fillStage} />

      <div
        className={
          fillStage
            ? "grid min-h-0 grid-rows-2 gap-3"
            : "grid gap-4 lg:grid-cols-2"
        }
      >
        <HemisphereCard data={scene.north} />
        <HemisphereCard data={scene.south} />
      </div>
    </div>
  )
}
