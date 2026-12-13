import {
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { focusSunLayout } from "@/lib/solar-system/tilt/focus-sun-beams"
import { orbitSunBeams } from "@/lib/solar-system/tilt/orbit-sun-beams"
import {
  sunlightPartFromDiskOffset,
  type SeasonSunlightPart,
} from "@/lib/solar-system/tilt/seasons-wizard"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  PERIHELION_DAY,
  SEPTEMBER_EQUINOX_DAY,
  TILT_YEAR_DAYS,
  dayFromOrbitPointer,
  earthFacingNightShade,
  orbitAngleFromMarchEquinoxDeg,
  orbitPoint,
  seasonState,
  type SeasonState,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { Pause, Play } from "lucide-react"

import {
  TILT_AXIS_SCALE,
  TILT_DISK_SCALE,
  TiltBodyGraphic,
} from "../../tilt/-components/tilt-body-graphic"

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

/**
 * Two clickable halves split by the globe's equator.
 * The equator line is drawn on the globe. It has no name on screen.
 */
function EquatorPartSplit({
  tiltDeg,
  diskPx,
  onPickPart,
}: {
  tiltDeg: number
  diskPx: number
  onPickPart: (part: SeasonSunlightPart) => void
}) {
  const disk = diskPx

  const pickFromPointer = (event: MouseEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget
      .closest("[data-equator-disk]")
      ?.getBoundingClientRect()
    if (!bounds) return
    onPickPart(
      sunlightPartFromDiskOffset(
        event.clientX - (bounds.left + bounds.width / 2),
        event.clientY - (bounds.top + bounds.height / 2),
        tiltDeg
      )
    )
  }

  return (
    <div
      data-equator-disk
      className="absolute top-1/2 left-1/2"
      style={{
        width: disk,
        height: disk,
        transform: "translate(-50%, -50%)",
      }}
    >
      <div className="absolute inset-0" style={{ clipPath: "circle(50%)" }}>
        <div
          className="absolute inset-0"
          style={{ transform: `rotate(${tiltDeg}deg)` }}
        >
          <button
            type="button"
            aria-label="Upper part"
            className="pointer-events-auto absolute inset-x-0 top-0 h-1/2 cursor-pointer hover:bg-white/15 focus-visible:bg-white/20 focus-visible:outline-none"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              if (event.detail === 0) {
                onPickPart("upper")
                return
              }
              pickFromPointer(event)
            }}
          />
          <button
            type="button"
            aria-label="Lower part"
            className="pointer-events-auto absolute inset-x-0 bottom-0 h-1/2 cursor-pointer hover:bg-white/15 focus-visible:bg-white/20 focus-visible:outline-none"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              if (event.detail === 0) {
                onPickPart("lower")
                return
              }
              pickFromPointer(event)
            }}
          />
        </div>
      </div>
    </div>
  )
}

const ORBIT_SUN_RADIUS = 26

export function SeasonsCanvas({
  body,
  shownTiltDeg,
  day,
  playing,
  showToolbar = true,
  allowSeek = true,
  spreadRays = false,
  colorizeRays = false,
  floating,
  onPickPart,
  onDayChange,
  onPlayingChange,
}: {
  body: TiltBody
  shownTiltDeg: number
  day: number
  playing: boolean
  showToolbar?: boolean
  allowSeek?: boolean
  /** June or December close-up: large Earth, three equal beams, no orbit. */
  spreadRays?: boolean
  /** Sandbox only: color each sunlight ray from direct (orange) to indirect (blue). */
  colorizeRays?: boolean
  /** Drawn over the bottom of the close-up. Does not change Earth's size. */
  floating?: ReactNode
  onPickPart?: (part: SeasonSunlightPart) => void
  onDayChange: (day: number) => void
  onPlayingChange: (playing: boolean) => void
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const floatingRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })
  const [cardBand, setCardBand] = useState(0)
  const dragging = useRef(false)
  const narrowCards = Boolean(floating) && box.width > 0 && box.width < 768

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

  useLayoutEffect(() => {
    const el = floatingRef.current
    const frame = frameRef.current
    if (!el || !frame || !narrowCards) {
      setCardBand(0)
      return
    }
    const update = () => {
      const fromBottom =
        frame.getBoundingClientRect().bottom - el.getBoundingClientRect().top
      const next = Math.max(0, Math.ceil(fromBottom))
      setCardBand((prev) => (prev === next ? prev : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [narrowCards, floating])

  const state = seasonState({ dayOfYear: day, obliquityDeg: shownTiltDeg })
  const cx = box.width / 2
  const cy = box.height / 2
  const orbitEarthSizePx =
    box.width > 0 && box.height > 0
      ? Math.round(
          Math.min(
            176,
            Math.max(128, Math.min(box.width * 0.24, box.height * 0.3))
          )
        )
      : 160
  const orbitHalfAxis = (orbitEarthSizePx * TILT_AXIS_SCALE) / 2
  const orbitEdgePad = 20
  const rx = Math.max(
    0,
    Math.min(box.width * 0.34, Math.max(0, cx - orbitHalfAxis - orbitEdgePad))
  )
  const ry = Math.max(
    0,
    Math.min(box.height * 0.27, Math.max(0, cy - orbitHalfAxis - orbitEdgePad))
  )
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
  const focus =
    spreadRays && box.width > 0 && box.height > 0
      ? focusSunLayout({
          frameWidth: box.width,
          frameHeight: box.height,
          tiltDeg: shownTiltDeg,
          graphicHalfPerRadius: TILT_AXIS_SCALE / TILT_DISK_SCALE,
          sunOnRight: state.poleTowardSun !== "south",
          bottomInset: narrowCards ? cardBand + 18 : 0,
        })
      : null
  const bodyX = focus ? focus.earthX : main.x
  const bodyY = focus ? focus.earthY : main.y
  const earthSizePx = focus
    ? (focus.earthRadius * 2) / TILT_DISK_SCALE
    : orbitEarthSizePx
  const orbitEarthRadius = (orbitEarthSizePx * TILT_DISK_SCALE) / 2
  const orbitBeams =
    !focus && box.width > 0 && box.height > 0
      ? orbitSunBeams({
          sunX: cx,
          sunY: cy,
          sunRadius: ORBIT_SUN_RADIUS,
          earthX: main.x,
          earthY: main.y,
          earthRadius: orbitEarthRadius,
          tiltDeg: shownTiltDeg,
          lambdaDeg: state.lambdaDeg,
          colorizeRays,
        })
      : []
  const diskPx = focus ? focus.earthRadius * 2 : 0

  return (
    <div className="flex flex-col gap-3">
      {showToolbar ? (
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
      ) : null}
      <div
        ref={frameRef}
        className={
          spreadRays
            ? "relative h-[calc(100svh-var(--app-header-h)-3rem-3.75rem)] w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white md:h-[calc(100svh-var(--app-header-h)-3rem)]"
            : "relative h-[min(68vh,620px)] w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white"
        }
        onPointerDown={(event) => {
          if (!allowSeek || event.button !== 0) return
          if ((event.target as HTMLElement).closest("button")) return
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
              {focus ? (
                <>
                  {focus.beams.map((beam) => (
                    <line
                      key={beam.id}
                      x1={beam.x1}
                      y1={beam.y1}
                      x2={beam.x2}
                      y2={beam.y2}
                      stroke="rgba(251,191,36,0.92)"
                      strokeWidth={beam.width}
                      strokeLinecap="butt"
                    />
                  ))}
                  <circle
                    cx={focus.sunX}
                    cy={focus.sunY}
                    r={focus.sunRadius}
                    fill="#fbbf24"
                  />
                </>
              ) : (
                <>
                  <ellipse
                    cx={cx}
                    cy={cy}
                    rx={rx}
                    ry={ry}
                    fill="none"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="2"
                  />
                  {orbitBeams.map((beam) => (
                    <line
                      key={beam.id}
                      x1={beam.x1}
                      y1={beam.y1}
                      x2={beam.x2}
                      y2={beam.y2}
                      stroke={beam.color}
                      strokeWidth={beam.width}
                      strokeLinecap="butt"
                    />
                  ))}
                  <circle cx={cx} cy={cy} r={ORBIT_SUN_RADIUS} fill="#fbbf24" />
                  <circle cx={peri.x} cy={peri.y} r="5" fill="#fb7185" />
                </>
              )}
            </svg>
            {spreadRays
              ? null
              : QUARTERS.map((quarter) => {
                  const gap = Math.abs(day - quarter.day)
                  const apart = Math.min(gap, TILT_YEAR_DAYS - gap)
                  if (apart < 20) return null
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
                        showEquator
                        nightCss={earthFacingNightShade(
                          orbitAngleFromMarchEquinoxDeg(quarter.day)
                        )}
                      />
                      <span className="absolute top-full left-1/2 -translate-x-1/2 text-[11px] whitespace-nowrap text-white/80">
                        {quarter.label}
                      </span>
                    </div>
                  )
                })}
            <div
              className="pointer-events-none absolute z-30"
              style={{
                left: bodyX,
                top: bodyY,
                transform: "translate(-50%, -50%)",
              }}
            >
              <TiltBodyGraphic
                body={body}
                shownTiltDeg={shownTiltDeg}
                sizePx={earthSizePx}
                tone="dark"
                showUpright
                showEquator
                nightCss={earthFacingNightShade(state.lambdaDeg)}
              />
              {onPickPart && diskPx > 0 ? (
                <EquatorPartSplit
                  tiltDeg={shownTiltDeg}
                  diskPx={diskPx}
                  onPickPart={onPickPart}
                />
              ) : null}
              <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-xs font-medium whitespace-nowrap">
                {body.name}
              </span>
            </div>
            {spreadRays ? null : (
              <p className="absolute top-3 left-3 max-w-sm text-xs text-white/75">
                Gold is north. Blue is south. The dashed line is straight up.
                The pink dot is early January, when Earth is closest to the Sun.
              </p>
            )}
            {!spreadRays && colorizeRays ? (
              <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-[#0f172a]/85 px-3 py-1 text-xs text-white/85 backdrop-blur-sm">
                <span className="font-medium text-orange-400">Direct</span>
                <span
                  aria-hidden
                  className="h-2 w-16 rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg, #f97316 0%, #fbbf24 45%, #38bdf8 100%)",
                  }}
                />
                <span className="font-medium text-sky-400">Indirect</span>
              </div>
            ) : null}
            <p
              className={
                floating
                  ? "absolute top-3 right-3 text-xs text-white/60"
                  : "absolute right-3 bottom-3 text-xs text-white/60"
              }
            >
              {spreadRays
                ? "Sizes are not to scale."
                : "Orbit size is not to scale."}
            </p>
          </>
        ) : null}
        {floating ? (
          <div
            ref={floatingRef}
            data-layout={narrowCards ? "bottom" : "side"}
            className={
              narrowCards
                ? "absolute inset-x-2 bottom-2 z-20"
                : "absolute top-3 bottom-3 left-3 z-20 w-[min(18rem,34%)]"
            }
          >
            {floating}
          </div>
        ) : null}
      </div>
    </div>
  )
}
