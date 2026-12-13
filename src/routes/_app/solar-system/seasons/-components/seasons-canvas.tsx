import { useLayoutEffect, useRef, useState, type PointerEvent } from "react"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  PERIHELION_DAY,
  SEPTEMBER_EQUINOX_DAY,
  TILT_YEAR_DAYS,
  dayFromOrbitPointer,
  orbitPoint,
  seasonState,
  type SeasonState,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { Pause, Play } from "lucide-react"

import { TiltBodyGraphic } from "../../tilt/-components/tilt-body-graphic"

const QUARTERS = [
  { day: MARCH_EQUINOX_DAY, label: "March" },
  { day: JUNE_SOLSTICE_DAY, label: "June" },
  { day: SEPTEMBER_EQUINOX_DAY, label: "September" },
  { day: DECEMBER_SOLSTICE_DAY, label: "December" },
] as const

function seasonCaption(state: SeasonState): string {
  if (!state.northSeason || !state.southSeason) return "No seasons from tilt"
  return `North: ${state.northSeason}. South: ${state.southSeason}.`
}

function poleCaption(state: SeasonState): string {
  if (state.poleTowardSun === "north") return "North leans toward the Sun."
  if (state.poleTowardSun === "south") return "South leans toward the Sun."
  return "Neither pole leans toward the Sun."
}

/** Dark half faces away from the Sun. 0° in CSS points up. */
function nightShade(sunX: number, sunY: number, bodyX: number, bodyY: number) {
  const cssDeg = (Math.atan2(bodyX - sunX, -(bodyY - sunY)) * 180) / Math.PI
  return `linear-gradient(${cssDeg}deg, transparent 46%, rgba(2,6,23,0.72) 54%)`
}

export function SeasonsCanvas({
  body,
  shownTiltDeg,
  day,
  playing,
  onDayChange,
  onPlayingChange,
}: {
  body: TiltBody
  shownTiltDeg: number
  day: number
  playing: boolean
  onDayChange: (day: number) => void
  onPlayingChange: (playing: boolean) => void
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })
  const dragging = useRef(false)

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

  const state = seasonState({ dayOfYear: day, obliquityDeg: shownTiltDeg })
  const cx = box.width / 2
  const cy = box.height / 2
  const rx = Math.max(0, box.width * 0.34)
  const ry = Math.max(0, box.height * 0.28)
  const geom = { cx, cy, rx, ry }
  const geomRef = useRef(geom)
  geomRef.current = geom

  const seek = (event: PointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current
    const current = geomRef.current
    if (!frame || current.rx === 0) return
    const rect = frame.getBoundingClientRect()
    onDayChange(
      dayFromOrbitPointer(
        event.clientX - rect.left,
        event.clientY - rect.top,
        current.cx,
        current.cy,
        current.rx,
        current.ry
      )
    )
  }

  const main = orbitPoint(day, cx, cy, rx, ry)
  const peri = orbitPoint(PERIHELION_DAY, cx, cy, rx, ry)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="sm"
          onClick={() => onPlayingChange(!playing)}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : "Play"}
        </Button>
        <div className="min-w-40 flex-1">
          <Slider
            aria-label="Day of year"
            min={1}
            max={TILT_YEAR_DAYS}
            step={1}
            value={[Math.round(day)]}
            onValueChange={(value) => {
              const next = value[0]
              if (next == null) return
              onPlayingChange(false)
              onDayChange(next)
            }}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {seasonCaption(state)} {poleCaption(state)}
        </p>
      </div>
      <div
        ref={frameRef}
        className="relative h-[min(68vh,620px)] w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white"
        onPointerDown={(event) => {
          if (event.button !== 0) return
          dragging.current = true
          event.currentTarget.setPointerCapture(event.pointerId)
          onPlayingChange(false)
          seek(event)
        }}
        onPointerMove={(event) => {
          if (!dragging.current) return
          seek(event)
        }}
        onPointerUp={() => {
          dragging.current = false
        }}
      >
        {box.width > 0 ? (
          <>
            <svg className="absolute inset-0 h-full w-full" aria-hidden>
              <ellipse
                cx={cx}
                cy={cy}
                rx={rx}
                ry={ry}
                fill="none"
                stroke="rgba(255,255,255,0.35)"
                strokeWidth="2"
              />
              <circle cx={cx} cy={cy} r="22" fill="#fbbf24" />
              {[-10, 0, 10].map((offset) => {
                const dx = main.x - cx
                const dy = main.y - cy
                const len = Math.hypot(dx, dy) || 1
                const px = -dy / len
                const py = dx / len
                const start = 28
                const end = Math.max(start + 8, len - 36)
                return (
                  <line
                    key={offset}
                    x1={cx + (dx / len) * start + px * offset}
                    y1={cy + (dy / len) * start + py * offset}
                    x2={cx + (dx / len) * end + px * offset}
                    y2={cy + (dy / len) * end + py * offset}
                    stroke="rgba(251,191,36,0.85)"
                    strokeWidth="2"
                  />
                )
              })}
              <circle cx={peri.x} cy={peri.y} r="5" fill="#fb7185" />
            </svg>
            {QUARTERS.map((quarter) => {
              const gap = Math.abs(day - quarter.day)
              const apart = Math.min(gap, TILT_YEAR_DAYS - gap)
              if (apart < 10) return null
              const point = orbitPoint(quarter.day, cx, cy, rx, ry)
              return (
                <div
                  key={quarter.label}
                  className="pointer-events-none absolute opacity-45"
                  style={{
                    left: point.x,
                    top: point.y,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <TiltBodyGraphic
                    body={body}
                    shownTiltDeg={shownTiltDeg}
                    sizePx={72}
                    tone="dark"
                  />
                  <span className="absolute top-full left-1/2 -translate-x-1/2 text-[11px] whitespace-nowrap text-white/80">
                    {quarter.label}
                  </span>
                </div>
              )
            })}
            <div
              className="pointer-events-none absolute"
              style={{
                left: main.x,
                top: main.y,
                transform: "translate(-50%, -50%)",
              }}
            >
              <TiltBodyGraphic
                body={body}
                shownTiltDeg={shownTiltDeg}
                sizePx={112}
                tone="dark"
                showUpright
                nightCss={nightShade(cx, cy, main.x, main.y)}
              />
              <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-xs font-medium whitespace-nowrap">
                {body.name}
              </span>
            </div>
            <p className="absolute top-3 left-3 max-w-sm text-xs text-white/75">
              Gold is north. Blue is south. The dashed line is straight up. The
              pink dot is early January, when Earth is closest to the Sun.
            </p>
            <p className="absolute right-3 bottom-3 text-xs text-white/60">
              Orbit size is not to scale.
            </p>
          </>
        ) : null}
      </div>
    </div>
  )
}
