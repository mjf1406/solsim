import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import {
  focusSunLayout,
  focusWideRay,
  visibleWideRayHit,
  type FocusBeam,
  type FocusBeamId,
} from "@/lib/solar-system/tilt/focus-sun-beams"
import {
  orbitSunBeams,
  sandboxRayColor,
} from "@/lib/solar-system/tilt/orbit-sun-beams"
import {
  juneRayLetter,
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
  focusNightShade,
  orbitAngleFromMarchEquinoxDeg,
  orbitPoint,
  seasonState,
  TILT_SLIDER_MAX,
  type SeasonState,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { Pause, Play } from "lucide-react"

import {
  TILT_AXIS_SCALE,
  TILT_DISK_SCALE,
  TiltBodyGraphic,
  tiltDiagramLabelPx,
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
 * Labels name the Northern and Southern Hemispheres.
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
  const labelSize = tiltDiagramLabelPx(disk)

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
            aria-label="Northern Hemisphere"
            className="pointer-events-auto absolute inset-x-0 top-0 flex h-1/2 cursor-pointer items-center justify-center hover:bg-white/15 focus-visible:bg-white/20 focus-visible:outline-none"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              if (event.detail === 0) {
                onPickPart("upper")
                return
              }
              pickFromPointer(event)
            }}
          >
            <span
              className="pointer-events-none max-w-[78%] px-2 text-center leading-tight font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              style={{ fontSize: labelSize }}
            >
              Northern Hemisphere
            </span>
          </button>
          <button
            type="button"
            aria-label="Southern Hemisphere"
            className="pointer-events-auto absolute inset-x-0 bottom-0 flex h-1/2 cursor-pointer items-center justify-center hover:bg-white/15 focus-visible:bg-white/20 focus-visible:outline-none"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              if (event.detail === 0) {
                onPickPart("lower")
                return
              }
              pickFromPointer(event)
            }}
          >
            <span
              className="pointer-events-none max-w-[78%] px-2 text-center leading-tight font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              style={{ fontSize: labelSize }}
            >
              Southern Hemisphere
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

const ORBIT_SUN_RADIUS = 26

/** Short amber arc on the sun-facing rim. Longer means the light covers more ground. */
function focusBeamArcPath(
  beam: FocusBeam,
  earthX: number,
  earthY: number
): string {
  const sx = beam.arcStartX - earthX
  const sy = beam.arcStartY - earthY
  const ex = beam.arcEndX - earthX
  const ey = beam.arcEndY - earthY
  const clockwise = sx * ey - sy * ex > 0
  return `M ${beam.arcStartX} ${beam.arcStartY} A ${beam.arcRadius} ${beam.arcRadius} 0 0 ${clockwise ? 1 : 0} ${beam.arcEndX} ${beam.arcEndY}`
}

function WideRayHit({
  left,
  top,
  width,
  height,
  onPick,
}: {
  left: number
  top: number
  width: number
  height: number
  onPick: (offset: number) => void
}) {
  return (
    <button
      type="button"
      aria-label="Sunlight colors"
      className="absolute z-[32] cursor-pointer"
      style={{ left, top, width, height }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        if (event.detail === 0) return
        const rect = event.currentTarget.getBoundingClientRect()
        if (rect.height <= 0) return
        onPick((event.clientY - rect.top) / rect.height)
      }}
    />
  )
}

function JuneRayMarks({
  beams,
  earthX,
  earthY,
  earthRadius,
  sunOnRight,
  onPickRay,
}: {
  beams: FocusBeam[]
  earthX: number
  earthY: number
  earthRadius: number
  sunOnRight: boolean
  onPickRay?: (id: FocusBeamId) => void
}) {
  const limbX = sunOnRight ? earthX + earthRadius : earthX - earthRadius
  return (
    <>
      <svg
        className="pointer-events-none absolute inset-0 z-[31] h-full w-full"
        aria-hidden
      >
        {beams.map((beam) => (
          <path
            key={beam.id}
            d={focusBeamArcPath(beam, earthX, earthY)}
            fill="none"
            stroke="#fbbf24"
            strokeLinecap="round"
            strokeWidth={Math.max(10, beam.width * 0.7)}
          />
        ))}
      </svg>
      {beams.map((beam) => {
        const letter = juneRayLetter(beam.id)
        const left = Math.min(beam.x1, limbX)
        const width = Math.max(48, Math.abs(beam.x1 - limbX))
        const band = Math.max(48, beam.width * 1.6)
        return (
          <button
            key={beam.id}
            type="button"
            aria-label={`Ray ${letter}`}
            className={`absolute z-[32] ${onPickRay ? "cursor-pointer" : "cursor-default"}`}
            style={{
              left,
              width,
              top: beam.y1 - band / 2,
              height: band,
            }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onPickRay?.(beam.id)}
          >
            <span className="pointer-events-none absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#0f172a] text-lg font-bold text-white shadow-lg">
              {letter}
            </span>
          </button>
        )
      })}
    </>
  )
}

export function SeasonsCanvas({
  body,
  shownTiltDeg,
  day,
  playing,
  showToolbar = true,
  allowSeek = true,
  spreadRays = false,
  omitSun = false,
  showTiltLabels = false,
  hideNight = false,
  colorizeRays = false,
  colorizeFocusBeams = false,
  omitBeamLegend = false,
  bottomInset = 0,
  fillFrame = false,
  floating,
  floatingSide = "left",
  onAxisTilt,
  axisTiltMax = TILT_SLIDER_MAX,
  pinSunOnRight,
  caption,
  axisDragName,
  hideSunDisk = false,
  pair = false,
  onPickPart,
  labelRays = false,
  onPickRay,
  onPickWideRay,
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
  /** Centered Earth with no Sun (zero-tilt puzzle and axial-tilt intro). */
  omitSun?: boolean
  /** Labels for equator, axis, hemispheres, and the tilt arc. */
  showTiltLabels?: boolean
  /** Skip the night shade on the globe. */
  hideNight?: boolean
  /** Sandbox only: color each sunlight ray from direct (orange) to indirect (blue). */
  colorizeRays?: boolean
  /** Color the close-up beams with the same direct-to-indirect scale. */
  colorizeFocusBeams?: boolean
  /** Hide the direct-to-indirect key. The ray colors still show. */
  omitBeamLegend?: boolean
  /** Keeps Earth above a bottom lesson card. */
  bottomInset?: number
  /** Use the full viewport height under the header (wizard with no sidebars). */
  fillFrame?: boolean
  /** Drawn over the bottom of the close-up. Does not change Earth's size. */
  floating?: ReactNode
  /** Which side the floating compare cards sit on (step 6 left, step 7 right). */
  floatingSide?: "left" | "right"
  /** Drag the gold/blue poles to change axial tilt. */
  onAxisTilt?: (degrees: number) => void
  /** Highest tilt pole drag can set. */
  axisTiltMax?: number
  /**
   * Keep the Sun on this side even when the tilt is too small to pick a pole.
   * June is the right. January is the left.
   */
  pinSunOnRight?: boolean
  /** Month name drawn above the globe. Replaces the body name. */
  caption?: string
  /** Names the pole sliders when the month title sits outside the diagram. */
  axisDragName?: string
  /** Skip the sun circle. Steps 9 and 10 draw one sun between the two months. */
  hideSunDisk?: boolean
  /** Fill the parent cell (June and January side by side) instead of the viewport. */
  pair?: boolean
  onPickPart?: (part: SeasonSunlightPart) => void
  /** Step 6. Letters A–C on the three June rays, plus the lit patch on Earth. */
  labelRays?: boolean
  /** Step 6. Absent after the indirect ray is chosen, so the letters stay but clicks stop. */
  onPickRay?: (id: FocusBeamId) => void
  /** Step 8. Offset is 0 at the top of the colored ray and 1 at the bottom. */
  onPickWideRay?: (offset: number) => void
  onDayChange: (day: number) => void
  onPlayingChange: (playing: boolean) => void
}) {
  const reactId = useId().replace(/:/g, "")
  const wideRayGradientId = `seasons-wide-ray-${reactId}`
  const frameRef = useRef<HTMLDivElement>(null)
  const floatingRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })
  const [sideBand, setSideBand] = useState(0)
  const dragging = useRef(false)
  /** Wide layout: compare cards sit beside Earth. Narrow cards live in the page overlay. */
  const sideCards = Boolean(floating) && box.width >= 768
  const cardsOnRight = floatingSide === "right"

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
    if (!el || !frame || !sideCards) {
      setSideBand(0)
      return
    }
    const update = () => {
      const frameBox = frame.getBoundingClientRect()
      const cardBox = el.getBoundingClientRect()
      const next = cardsOnRight
        ? Math.max(0, Math.ceil(frameBox.right - cardBox.left + 12))
        : Math.max(0, Math.ceil(cardBox.right - frameBox.left + 12))
      setSideBand((prev) => (prev === next ? prev : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [sideCards, floating, cardsOnRight])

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
  const sunOnRight = pinSunOnRight ?? state.poleTowardSun !== "south"
  const focus =
    spreadRays && box.width > 0 && box.height > 0
      ? focusSunLayout({
          frameWidth: box.width,
          frameHeight: box.height,
          tiltDeg: shownTiltDeg,
          graphicHalfPerRadius: TILT_AXIS_SCALE / TILT_DISK_SCALE,
          sunOnRight,
          bottomInset: Math.max(0, bottomInset),
          leftInset: sideCards && !cardsOnRight ? sideBand : 0,
          rightInset: sideCards && cardsOnRight ? sideBand : 0,
          omitSun,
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
  const wideRay =
    focus && colorizeFocusBeams && !omitSun
      ? focusWideRay({
          earthX: focus.earthX,
          earthY: focus.earthY,
          earthRadius: focus.earthRadius,
          sunX: focus.sunX,
        })
      : null
  const wideRayHit =
    wideRay && focus && onPickWideRay
      ? visibleWideRayHit({
          earthX: focus.earthX,
          earthRadius: focus.earthRadius,
          sunClipX: focus.sunClipX,
          sunClipWidth: focus.sunClipWidth,
          sunOnRight: focus.sunX > focus.earthX,
          rayY: wideRay.y,
          rayHeight: wideRay.height,
        })
      : null
  const legendRoom = Math.max(0, box.width - bodyX - 28)
  const nightCss =
    hideNight || omitSun
      ? undefined
      : spreadRays
        ? focusNightShade(sunOnRight)
        : earthFacingNightShade(state.lambdaDeg)
  const frameClass = pair
    ? "relative h-full min-h-0 w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white"
    : fillFrame
      ? "relative h-[calc(100svh-var(--app-header-h)-2rem)] w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white"
      : spreadRays
        ? "relative h-[calc(100svh-var(--app-header-h)-3rem-3.75rem)] w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white md:h-[calc(100svh-var(--app-header-h)-3rem)]"
        : "relative h-[min(68vh,620px)] w-full touch-none overflow-hidden rounded-xl bg-[#020617] text-white"

  return (
    <div
      className={pair ? "flex h-full min-h-0 flex-col" : "flex flex-col gap-3"}
    >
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
        className={frameClass}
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
                  {wideRay ? (
                    <>
                      <defs>
                        <linearGradient
                          id={wideRayGradientId}
                          gradientUnits="userSpaceOnUse"
                          x1={wideRay.x}
                          y1={wideRay.y}
                          x2={wideRay.x}
                          y2={wideRay.y + wideRay.height}
                        >
                          {wideRay.stops.map((stop) => (
                            <stop
                              key={stop.offset}
                              offset={stop.offset}
                              stopColor={sandboxRayColor(stop.incidenceDeg)}
                            />
                          ))}
                        </linearGradient>
                      </defs>
                      <rect
                        x={wideRay.x}
                        y={wideRay.y}
                        width={wideRay.width}
                        height={wideRay.height}
                        fill={`url(#${wideRayGradientId})`}
                      />
                    </>
                  ) : (
                    focus.beams.map((beam) => (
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
                    ))
                  )}
                  {!omitSun && !hideSunDisk && focus.sunRadius > 0 ? (
                    <circle
                      cx={focus.sunX}
                      cy={focus.sunY}
                      r={focus.sunRadius}
                      fill="#fbbf24"
                    />
                  ) : null}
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
                showTiltLabels={showTiltLabels}
                nightCss={nightCss}
                onAxisTilt={onAxisTilt}
                axisTiltMax={axisTiltMax}
                axisDragName={axisDragName ?? caption}
              />
              {onPickPart && diskPx > 0 ? (
                <EquatorPartSplit
                  tiltDeg={shownTiltDeg}
                  diskPx={diskPx}
                  onPickPart={onPickPart}
                />
              ) : null}
              {omitSun || caption || pair ? null : (
                <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-xs font-medium whitespace-nowrap">
                  {body.name}
                </span>
              )}
            </div>
            {wideRayHit && onPickWideRay ? (
              <WideRayHit
                left={wideRayHit.left}
                top={wideRayHit.top}
                width={wideRayHit.width}
                height={wideRayHit.height}
                onPick={onPickWideRay}
              />
            ) : null}
            {labelRays && focus ? (
              <JuneRayMarks
                beams={focus.beams}
                earthX={focus.earthX}
                earthY={focus.earthY}
                earthRadius={focus.earthRadius}
                sunOnRight={focus.sunX > focus.earthX}
                onPickRay={onPickRay}
              />
            ) : null}
            {caption ? (
              <p className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 text-sm font-medium text-white">
                {caption}
              </p>
            ) : null}
            {spreadRays ? null : (
              <p className="absolute top-3 left-3 max-w-sm text-xs text-white/75">
                Gold is north. Blue is south. The dashed line is straight up.
                The pink dot is early January, when Earth is closest to the Sun.
              </p>
            )}
            {((colorizeRays && !spreadRays) || colorizeFocusBeams) &&
            !omitBeamLegend ? (
              <div
                className={
                  colorizeFocusBeams
                    ? "pointer-events-none absolute z-30 flex max-w-full items-center rounded-full border border-white/15 bg-[#0f172a]/85 text-white/90 backdrop-blur-sm"
                    : bottomInset > 0
                      ? "pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-[#0f172a]/85 px-3 py-1 text-xs text-white/85 backdrop-blur-sm"
                      : "pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-[#0f172a]/85 px-3 py-1 text-xs text-white/85 backdrop-blur-sm"
                }
                style={
                  colorizeFocusBeams
                    ? {
                        left: bodyX + 16,
                        bottom: Math.max(0, bottomInset) + 12,
                        maxWidth: legendRoom,
                        gap: legendRoom > 420 ? 16 : 8,
                        padding:
                          legendRoom > 420
                            ? "12px 24px"
                            : legendRoom > 240
                              ? "8px 16px"
                              : "6px 10px",
                        fontSize:
                          legendRoom > 420 ? 30 : legendRoom > 240 ? 20 : 15,
                      }
                    : undefined
                }
              >
                <span className="font-medium text-orange-400">Direct</span>
                <span
                  aria-hidden
                  className="shrink-0 rounded-full"
                  style={{
                    height: colorizeFocusBeams
                      ? legendRoom > 420
                        ? 20
                        : legendRoom > 240
                          ? 14
                          : 10
                      : 8,
                    width: colorizeFocusBeams
                      ? Math.min(160, Math.max(40, legendRoom * 0.28))
                      : 64,
                    background:
                      "linear-gradient(90deg, #f97316 0%, #fbbf24 45%, #38bdf8 100%)",
                  }}
                />
                <span className="font-medium text-sky-400">Indirect</span>
              </div>
            ) : null}
            {pair ? null : (
              <p
                className={
                  floating || bottomInset > 0
                    ? cardsOnRight
                      ? "absolute top-3 left-3 text-xs text-white/60"
                      : "absolute top-3 right-3 text-xs text-white/60"
                    : "absolute right-3 bottom-3 text-xs text-white/60"
                }
              >
                {spreadRays
                  ? "Sizes are not to scale."
                  : "Orbit size is not to scale."}
              </p>
            )}
          </>
        ) : null}
        {sideCards ? (
          <div
            ref={floatingRef}
            data-layout="side"
            className={
              cardsOnRight
                ? "absolute top-3 right-3 z-40 flex w-[min(18rem,34%)] flex-col overflow-y-auto"
                : "absolute top-3 left-3 z-40 flex w-[min(18rem,34%)] flex-col overflow-y-auto"
            }
            style={{
              maxHeight: `calc(100% - ${Math.max(0, bottomInset) + 12}px)`,
            }}
          >
            {floating}
          </div>
        ) : null}
      </div>
    </div>
  )
}
