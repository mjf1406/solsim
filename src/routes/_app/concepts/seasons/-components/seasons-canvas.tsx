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
  exportFigureStyle,
  exportFrameRadiusClass,
} from "@/lib/export/export-appearance"
import { useExportStageAppearance } from "@/hooks/use-export-stage-appearance"
import {
  getCanvasLocalCssPoint,
  getLayoutCssSize,
} from "@/lib/pointer/canvas-client-xy"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import {
  focusSunLayout,
  focusWideRay,
  visibleWideRayHit,
  type FocusBeam,
  type FocusBeamId,
} from "@/lib/solar-system/tilt/focus-sun-beams"
import { sandboxRayColor } from "@/lib/solar-system/tilt/orbit-sun-beams"
import {
  computeSeasonsOrbitLayout,
  seasonsMonthPlacements,
  seasonsOrbitHudBoxes,
  seasonsQuarterCardPlacements,
  type SeasonsOrbitLayout,
} from "@/lib/solar-system/tilt/seasons-orbit-layout"
import {
  hemisphereSeasonLines,
  juneRayLetter,
  orbitHemisphereSeasonLines,
  sunlightPartFromDiskOffset,
  type HemisphereSeasonLines,
  type SeasonSunlightPart,
} from "@/lib/solar-system/tilt/seasons-display-helpers"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  PERIHELION_DAY,
  SEASON_ORBIT_BANDS,
  SEPTEMBER_EQUINOX_DAY,
  TILT_YEAR_DAYS,
  dayFromOrbitPointer,
  earthFacingNightShade,
  focusNightShade,
  northSeasonFromDay,
  oppositeSeason,
  orbitAngleFromMarchEquinoxDeg,
  orbitArcPoints,
  orbitPoint,
  seasonBandCenterDay,
  seasonBandEndDay,
  seasonBandStartDay,
  seasonState,
  TILT_SLIDER_MAX,
  type SeasonName,
  type SeasonState,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { Leaf, Pause, Play, Snowflake, Sprout, Sun } from "lucide-react"

import {
  TILT_AXIS_SCALE,
  TILT_DISK_SCALE,
  TiltBodyGraphic,
  tiltDiagramLabelPx,
} from "../../tilt/-components/tilt-body-graphic"

const QUARTERS = [
  {
    day: MARCH_EQUINOX_DAY,
    label: "March",
  },
  {
    day: JUNE_SOLSTICE_DAY,
    label: "June",
  },
  {
    day: SEPTEMBER_EQUINOX_DAY,
    label: "September",
  },
  {
    day: DECEMBER_SOLSTICE_DAY,
    label: "December",
  },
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
    const disk = event.currentTarget.closest("[data-equator-disk]")
    if (!(disk instanceof HTMLElement)) return
    const point = getCanvasLocalCssPoint(disk, event.clientX, event.clientY)
    onPickPart(
      sunlightPartFromDiskOffset(
        point.x - disk.clientWidth / 2,
        point.y - disk.clientHeight / 2,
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

const ORBIT_SUN_SIZE = 72

const SEASON_BAND_LOOK: Record<
  SeasonName,
  { color: string; Icon: typeof Sprout; name: string }
> = {
  spring: { color: "#4ade80", Icon: Sprout, name: "Spring" },
  summer: { color: "#fbbf24", Icon: Sun, name: "Summer" },
  autumn: { color: "#f87171", Icon: Leaf, name: "Fall" },
  winter: { color: "#38bdf8", Icon: Snowflake, name: "Winter" },
}

function seasonLookFromLabel(season: string) {
  return (
    Object.values(SEASON_BAND_LOOK).find((look) => look.name === season) ??
    SEASON_BAND_LOOK.spring
  )
}

function HemisphereSeasonStack({
  lines,
  compact = false,
  dense = false,
}: {
  lines: HemisphereSeasonLines
  compact?: boolean
  dense?: boolean
}) {
  const look = seasonLookFromLabel(lines.season)
  const Icon = look.Icon
  return (
    <div
      className={
        dense
          ? "flex w-max flex-col items-center rounded-md border border-white/15 bg-[#0f172a]/85 px-1.5 py-0.5 text-center text-[9px] leading-tight whitespace-nowrap text-white/90"
          : compact
            ? "flex w-max flex-col items-center rounded-md border border-white/15 bg-[#0f172a]/85 px-2 py-1 text-center text-[10px] leading-snug whitespace-nowrap text-white/90"
            : "flex w-max flex-col items-center rounded-md border border-white/15 bg-[#0f172a]/85 px-2.5 py-1.5 text-center text-xs leading-snug whitespace-nowrap text-white/90 md:text-sm"
      }
    >
      <Icon
        className={
          dense
            ? "mb-0.5 size-3"
            : compact
              ? "mb-0.5 size-3.5"
              : "mb-0.5 size-4"
        }
        style={{ color: look.color }}
        aria-hidden
      />
      <p>{lines.hemisphere}</p>
      <p>{lines.sunlight}</p>
      <p className="font-medium">{lines.season}</p>
    </div>
  )
}

function HemisphereSeasonLabels({
  day,
  tiltDeg,
  sizePx,
  compact = false,
  dense = false,
  orbitLocked = false,
  stacked = false,
}: {
  day: number
  tiltDeg: number
  sizePx: number
  compact?: boolean
  dense?: boolean
  orbitLocked?: boolean
  stacked?: boolean
}) {
  const north = orbitLocked
    ? orbitHemisphereSeasonLines(day, tiltDeg, "north")
    : hemisphereSeasonLines(day, tiltDeg, "north")
  const south = orbitLocked
    ? orbitHemisphereSeasonLines(day, tiltDeg, "south")
    : hemisphereSeasonLines(day, tiltDeg, "south")
  if (!north || !south) {
    return (
      <p className="absolute top-full left-1/2 mt-2 -translate-x-1/2 text-center text-[11px] text-white/80">
        No seasons from tilt
      </p>
    )
  }
  if (stacked) {
    return (
      <div className="absolute top-full left-1/2 mt-1 flex -translate-x-1/2 flex-col items-center gap-1">
        <HemisphereSeasonStack lines={north} compact={compact} dense={dense} />
        <HemisphereSeasonStack lines={south} compact={compact} dense={dense} />
      </div>
    )
  }
  const theta = (tiltDeg * Math.PI) / 180
  const poleReach = (sizePx * TILT_AXIS_SCALE) / 2
  const gap = compact ? 8 : 12
  const side = compact ? 58 : 82
  const along = poleReach + gap
  const northX = Math.sin(theta) * along + Math.cos(theta) * side
  const northY = -Math.cos(theta) * along + Math.sin(theta) * side
  const southX = -Math.sin(theta) * along - Math.cos(theta) * side
  const southY = Math.cos(theta) * along - Math.sin(theta) * side
  return (
    <>
      <div
        className="absolute"
        style={{
          left: `calc(50% + ${northX}px)`,
          top: `calc(50% + ${northY}px)`,
          transform: "translate(-50%, -100%)",
        }}
      >
        <HemisphereSeasonStack lines={north} compact={compact} />
      </div>
      <div
        className="absolute"
        style={{
          left: `calc(50% + ${southX}px)`,
          top: `calc(50% + ${southY}px)`,
          transform: "translate(-50%, 0)",
        }}
      >
        <HemisphereSeasonStack lines={south} compact={compact} />
      </div>
    </>
  )
}

const SEASON_BAND_RING_OFFSET = 11
const SEASON_BAND_ICON_SHIFT_DAYS = 16

function orbitOffsetPoint(
  day: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  radialOffset: number
): { x: number; y: number } {
  const point = orbitPoint(day, cx, cy, rx, ry)
  const dx = point.x - cx
  const dy = point.y - cy
  const length = Math.hypot(dx, dy) || 1
  return {
    x: point.x + (dx / length) * radialOffset,
    y: point.y + (dy / length) * radialOffset,
  }
}

function SeasonOrbitBands({
  cx,
  cy,
  rx,
  ry,
  activeNorth,
}: {
  cx: number
  cy: number
  rx: number
  ry: number
  activeNorth: SeasonName | null
}) {
  const activeSouth = activeNorth ? oppositeSeason(activeNorth) : null
  const rings = [
    {
      hemisphere: "north",
      rx: rx + SEASON_BAND_RING_OFFSET,
      ry: ry + SEASON_BAND_RING_OFFSET,
      seasonFor: (band: SeasonName) => band,
      active: activeNorth,
    },
    {
      hemisphere: "south",
      rx: Math.max(8, rx - SEASON_BAND_RING_OFFSET),
      ry: Math.max(8, ry - SEASON_BAND_RING_OFFSET),
      seasonFor: (band: SeasonName) => oppositeSeason(band),
      active: activeSouth,
    },
  ] as const
  return (
    <>
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke="var(--export-line-color, rgba(255,255,255,0.18))"
        strokeWidth="2"
      />
      {rings.map((ring) =>
        SEASON_ORBIT_BANDS.map((band) => {
          const season = ring.seasonFor(band)
          const points = orbitArcPoints(
            seasonBandStartDay(band),
            seasonBandEndDay(band),
            cx,
            cy,
            ring.rx,
            ring.ry
          )
          const active = ring.active === season
          return (
            <polyline
              key={`${ring.hemisphere}-${band}`}
              points={points.map((point) => `${point.x},${point.y}`).join(" ")}
              fill="none"
              stroke={SEASON_BAND_LOOK[season].color}
              strokeLinecap="round"
              strokeWidth={active ? 8 : 5}
              opacity={ring.active == null || active ? 0.95 : 0.42}
            />
          )
        })
      )}
    </>
  )
}

function SeasonOrbitBandIcons({
  cx,
  cy,
  rx,
  ry,
  activeNorth,
  compact = false,
  northOutward = SEASON_BAND_RING_OFFSET + 22,
  southOutward = -(SEASON_BAND_RING_OFFSET + 22),
}: {
  cx: number
  cy: number
  rx: number
  ry: number
  activeNorth: SeasonName | null
  compact?: boolean
  northOutward?: number
  southOutward?: number
}) {
  const activeSouth = activeNorth ? oppositeSeason(activeNorth) : null
  return (
    <>
      {SEASON_ORBIT_BANDS.map((band) => {
        const northLook = SEASON_BAND_LOOK[band]
        const southSeason = oppositeSeason(band)
        const southLook = SEASON_BAND_LOOK[southSeason]
        const NorthIcon = northLook.Icon
        const SouthIcon = southLook.Icon
        const northActive = activeNorth === band
        const southActive = activeSouth === southSeason
        const northPoint = orbitOffsetPoint(
          seasonBandCenterDay(band) + SEASON_BAND_ICON_SHIFT_DAYS,
          cx,
          cy,
          rx,
          ry,
          northOutward
        )
        const southPoint = orbitOffsetPoint(
          seasonBandCenterDay(band) - SEASON_BAND_ICON_SHIFT_DAYS,
          cx,
          cy,
          rx,
          ry,
          southOutward
        )
        const iconBox = compact ? "size-6" : "size-7"
        const iconGlyph = compact ? "size-3" : "size-3.5"
        return (
          <div key={band}>
            <div
              className={`pointer-events-none absolute z-20 flex ${iconBox} -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0f172a]/90`}
              style={{
                left: northPoint.x,
                top: northPoint.y,
                color: northLook.color,
                opacity: activeNorth == null || northActive ? 1 : 0.55,
                boxShadow: northActive
                  ? `0 0 0 2px ${northLook.color}`
                  : undefined,
              }}
              title={`Northern Hemisphere ${northLook.name}`}
            >
              <NorthIcon className={iconGlyph} aria-hidden />
              <span className="sr-only">
                Northern Hemisphere {northLook.name}
              </span>
            </div>
            <div
              className={`pointer-events-none absolute z-20 flex ${iconBox} -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0f172a]/90`}
              style={{
                left: southPoint.x,
                top: southPoint.y,
                color: southLook.color,
                opacity: activeSouth == null || southActive ? 1 : 0.55,
                boxShadow: southActive
                  ? `0 0 0 2px ${southLook.color}`
                  : undefined,
              }}
              title={`Southern Hemisphere ${southLook.name}`}
            >
              <SouthIcon className={iconGlyph} aria-hidden />
              <span className="sr-only">
                Southern Hemisphere {southLook.name}
              </span>
            </div>
          </div>
        )
      })}
    </>
  )
}

function SeasonOrbitMonthClock({ layout }: { layout: SeasonsOrbitLayout }) {
  return (
    <>
      {seasonsMonthPlacements(layout).map((month) => (
        <span
          key={month.name}
          title={month.name}
          className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 font-medium whitespace-nowrap text-white ${
            layout.compact ? "text-[10px]" : "text-xs"
          }`}
          style={{ left: month.x, top: month.y }}
        >
          {month.label}
        </span>
      ))}
    </>
  )
}

function SeasonOrbitHemisphereCaptions({ compact }: { compact: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute bottom-2 left-2 z-20 leading-snug text-white/70 ${
        compact ? "text-[9px]" : "text-[10px]"
      }`}
    >
      <p>Outer ring: Northern Hemisphere</p>
      <p>Inner ring: Southern Hemisphere</p>
    </div>
  )
}

function PlacedSeasonCard({
  box,
  lines,
  compact,
}: {
  box: { left: number; top: number; right: number; bottom: number }
  lines: HemisphereSeasonLines
  compact: boolean
}) {
  return (
    <div
      className="pointer-events-none absolute z-30 flex items-center justify-center"
      style={{
        left: box.left,
        top: box.top,
        width: box.right - box.left,
        height: box.bottom - box.top,
      }}
    >
      <HemisphereSeasonStack lines={lines} compact={compact} />
    </div>
  )
}

function QuarterSeasonCards({
  layout,
  tiltDeg,
}: {
  layout: SeasonsOrbitLayout
  tiltDeg: number
}) {
  return (
    <>
      {seasonsQuarterCardPlacements(layout).map((cards) => {
        const north = hemisphereSeasonLines(cards.day, tiltDeg, "north")
        const south = hemisphereSeasonLines(cards.day, tiltDeg, "south")
        if (!north || !south) return null
        return (
          <div key={cards.day}>
            <PlacedSeasonCard
              box={cards.north}
              lines={north}
              compact={layout.compact}
            />
            <PlacedSeasonCard
              box={cards.south}
              lines={south}
              compact={layout.compact}
            />
          </div>
        )
      })}
    </>
  )
}

function OrbitSeasonHud({
  layout,
  width,
  height,
  day,
  tiltDeg,
}: {
  layout: SeasonsOrbitLayout
  width: number
  height: number
  day: number
  tiltDeg: number
}) {
  const boxes = seasonsOrbitHudBoxes(layout, width, height)
  const north = orbitHemisphereSeasonLines(day, tiltDeg, "north")
  const south = orbitHemisphereSeasonLines(day, tiltDeg, "south")
  if (!boxes || !north || !south) return null
  return (
    <>
      <PlacedSeasonCard
        box={boxes.north}
        lines={north}
        compact={layout.compact}
      />
      <PlacedSeasonCard
        box={boxes.south}
        lines={south}
        compact={layout.compact}
      />
    </>
  )
}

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
  colorizeFocusBeams = false,
  omitBeamLegend = false,
  bottomInset = 0,
  fillFrame = false,
  fillParent = false,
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
  stationaryQuarters = false,
  showSeasonLabels = false,
  onDayChange,
  onPlayingChange,
  transparentBackground = false,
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
  /** Color the close-up beams with the same direct-to-indirect scale. */
  colorizeFocusBeams?: boolean
  /** Hide the direct-to-indirect key. The ray colors still show. */
  omitBeamLegend?: boolean
  /** Keeps Earth above a bottom lesson card. */
  bottomInset?: number
  /** Use the full viewport height under the header (wizard with no sidebars). */
  fillFrame?: boolean
  /** Fill the parent cell, used when a toolbar sits above the orbit. */
  fillParent?: boolean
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
  /** Four large Earths at the season quarters. Earth does not orbit. */
  stationaryQuarters?: boolean
  /** Season name and direct/indirect sunlight for each hemisphere. */
  showSeasonLabels?: boolean
  onDayChange: (day: number) => void
  onPlayingChange: (playing: boolean) => void
  transparentBackground?: boolean
}) {
  const reactId = useId().replace(/:/g, "")
  const wideRayGradientId = `seasons-wide-ray-${reactId}`
  const frameRef = useRef<HTMLDivElement>(null)
  useExportStageAppearance(frameRef)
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
      setBox(getLayoutCssSize(el))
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
      const scaleX = frameBox.width > 0 ? frame.clientWidth / frameBox.width : 1
      const next = cardsOnRight
        ? Math.max(0, Math.ceil((frameBox.right - cardBox.left) * scaleX + 12))
        : Math.max(0, Math.ceil((cardBox.right - frameBox.left) * scaleX + 12))
      setSideBand((prev) => (prev === next ? prev : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [sideCards, floating, cardsOnRight])

  const state = seasonState({ dayOfYear: day, obliquityDeg: shownTiltDeg })
  const usableHeight = Math.max(1, box.height - Math.max(0, bottomInset))
  const labeledLayout =
    showSeasonLabels && box.width > 0 && box.height > 0
      ? computeSeasonsOrbitLayout({
          width: box.width,
          height: usableHeight,
          stationaryQuarters,
          showSeasonLabels,
        })
      : null
  const cx = labeledLayout?.cx ?? box.width / 2
  const cy = labeledLayout?.cy ?? usableHeight / 2
  const narrowStationary = labeledLayout?.mode === "grid"
  const orbitEarthSizePx =
    labeledLayout?.earthSizePx ??
    (box.width > 0 && box.height > 0
      ? Math.round(
          Math.min(
            stationaryQuarters ? 168 : 176,
            Math.max(
              box.width < 520 ? 88 : 132,
              Math.min(
                box.width * (stationaryQuarters ? 0.2 : 0.22),
                usableHeight * (stationaryQuarters ? 0.26 : 0.28)
              )
            )
          )
        )
      : 160)
  const orbitHalfAxis = (orbitEarthSizePx * TILT_AXIS_SCALE) / 2
  const orbitEdgePadX = 20
  const orbitEdgePadY = 20
  const activeSeasonBand =
    showSeasonLabels && !stationaryQuarters ? northSeasonFromDay(day) : null
  const rx =
    labeledLayout?.rx ??
    Math.max(
      0,
      Math.min(
        box.width * 0.36,
        Math.max(0, cx - orbitHalfAxis - orbitEdgePadX)
      )
    )
  const ry =
    labeledLayout?.ry ??
    Math.max(
      0,
      Math.min(
        usableHeight * (stationaryQuarters ? 0.46 : 0.34),
        Math.max(0, cy - orbitHalfAxis - orbitEdgePadY)
      )
    )
  const geom = { cx, cy, rx, ry }
  const geomRef = useRef(geom)
  geomRef.current = geom

  const seek = (event: PointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current
    const current = geomRef.current
    if (!frame || current.rx === 0) return
    const point = getCanvasLocalCssPoint(frame, event.clientX, event.clientY)
    onDayChange(
      dayFromOrbitPointer(
        point.x,
        point.y,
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
  const frameFill = transparentBackground ? "bg-transparent" : "bg-[#020617]"
  const radius = exportFrameRadiusClass("rounded-xl", frameRef.current)
  const frameClass =
    pair || fillParent
      ? `relative h-full min-h-0 w-full touch-none overflow-hidden ${radius} ${frameFill} text-white`
      : fillFrame
        ? `relative h-[calc(100svh-var(--app-header-h)-2rem)] w-full touch-none overflow-hidden ${radius} ${frameFill} text-white`
        : spreadRays
          ? `relative h-[calc(100svh-var(--app-header-h)-3rem-3.75rem)] w-full touch-none overflow-hidden ${radius} ${frameFill} text-white md:h-[calc(100svh-var(--app-header-h)-3rem)]`
          : `relative h-[min(68vh,620px)] w-full touch-none overflow-hidden ${radius} ${frameFill} text-white`

  return (
    <div
      className={
        pair || fillParent
          ? "flex h-full min-h-0 flex-col"
          : "flex flex-col gap-3"
      }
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
        style={exportFigureStyle(transparentBackground, frameRef.current)}
        data-export-transparent={transparentBackground ? "true" : undefined}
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
            {narrowStationary ? (
              <div
                className={
                  labeledLayout?.gridArrangement === "row"
                    ? "absolute inset-0 z-20 grid grid-cols-4 gap-1 px-2 pt-2 pb-7"
                    : "absolute inset-0 z-20 grid grid-cols-2 grid-rows-[auto_1fr_1fr] gap-1 px-2 pt-2 pb-7"
                }
              >
                {labeledLayout?.gridArrangement === "row" ? null : (
                  <div className="col-span-2 flex justify-center">
                    <img
                      src={bodyDiskSrc("Sun", "star")}
                      alt=""
                      className="max-w-none"
                      style={{
                        width: labeledLayout?.gridSunSizePx ?? 64,
                        height: labeledLayout?.gridSunSizePx ?? 64,
                      }}
                    />
                  </div>
                )}
                {QUARTERS.map((quarter) => {
                  const gridEarth = labeledLayout?.gridEarthSizePx ?? 88
                  const dense = (labeledLayout?.cardHeightPx ?? 68) <= 52
                  const axisPad =
                    Math.ceil((gridEarth * (TILT_AXIS_SCALE - 1)) / 2) + 2
                  const stackRoom = showSeasonLabels
                    ? (labeledLayout?.cardHeightPx ?? 68) * 2 + 12
                    : 0
                  return (
                    <div
                      key={quarter.label}
                      className="flex min-h-0 flex-col items-center justify-center gap-1"
                    >
                      <span className="text-xs font-medium text-white">
                        {quarter.label}
                      </span>
                      <div
                        className="relative"
                        style={{
                          marginBottom: stackRoom,
                          paddingTop: axisPad,
                          paddingBottom: axisPad,
                        }}
                      >
                        <TiltBodyGraphic
                          body={body}
                          shownTiltDeg={shownTiltDeg}
                          sizePx={gridEarth}
                          tone="dark"
                          showEquator
                          lean="counterclockwise"
                          nightCss={earthFacingNightShade(
                            orbitAngleFromMarchEquinoxDeg(quarter.day)
                          )}
                        />
                        {showSeasonLabels ? (
                          <HemisphereSeasonLabels
                            day={quarter.day}
                            tiltDeg={shownTiltDeg}
                            sizePx={gridEarth}
                            compact
                            dense={dense}
                            stacked
                          />
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : null}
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
              ) : narrowStationary ? null : (
                <>
                  {showSeasonLabels ? (
                    <SeasonOrbitBands
                      cx={cx}
                      cy={cy}
                      rx={rx}
                      ry={ry}
                      activeNorth={activeSeasonBand}
                    />
                  ) : (
                    <ellipse
                      cx={cx}
                      cy={cy}
                      rx={rx}
                      ry={ry}
                      fill="none"
                      stroke="var(--export-line-color, rgba(255,255,255,0.35))"
                      strokeWidth="2"
                    />
                  )}
                  <circle cx={peri.x} cy={peri.y} r="5" fill="#fb7185" />
                </>
              )}
            </svg>
            {!focus && !narrowStationary && !omitSun ? (
              <img
                src={bodyDiskSrc("Sun", "star")}
                alt=""
                className="pointer-events-none absolute z-20 max-w-none"
                style={{
                  left: cx,
                  top: cy,
                  width: labeledLayout?.sunSizePx ?? ORBIT_SUN_SIZE,
                  height: labeledLayout?.sunSizePx ?? ORBIT_SUN_SIZE,
                  transform: "translate(-50%, -50%)",
                }}
              />
            ) : null}
            {showSeasonLabels &&
            !focus &&
            !narrowStationary &&
            labeledLayout ? (
              <>
                <SeasonOrbitBandIcons
                  cx={cx}
                  cy={cy}
                  rx={rx}
                  ry={ry}
                  activeNorth={activeSeasonBand}
                  compact={labeledLayout.compact}
                  northOutward={labeledLayout.northIconOutwardPx}
                  southOutward={labeledLayout.southIconOutwardPx}
                />
                <SeasonOrbitMonthClock layout={labeledLayout} />
                <SeasonOrbitHemisphereCaptions
                  compact={labeledLayout.compact}
                />
                {stationaryQuarters ? (
                  <QuarterSeasonCards
                    layout={labeledLayout}
                    tiltDeg={shownTiltDeg}
                  />
                ) : (
                  <OrbitSeasonHud
                    layout={labeledLayout}
                    width={box.width}
                    height={usableHeight}
                    day={day}
                    tiltDeg={shownTiltDeg}
                  />
                )}
              </>
            ) : null}
            {spreadRays || !stationaryQuarters || narrowStationary
              ? null
              : QUARTERS.map((quarter) => {
                  const point = orbitPoint(quarter.day, cx, cy, rx, ry)
                  return (
                    <div
                      key={quarter.label}
                      className="pointer-events-none absolute z-30"
                      style={{
                        left: point.x,
                        top: point.y,
                        transform: "translate(-50%, -50%)",
                      }}
                    >
                      <TiltBodyGraphic
                        body={body}
                        shownTiltDeg={shownTiltDeg}
                        sizePx={orbitEarthSizePx}
                        tone="dark"
                        showEquator
                        lean="counterclockwise"
                        nightCss={earthFacingNightShade(
                          orbitAngleFromMarchEquinoxDeg(quarter.day)
                        )}
                      />
                      {showSeasonLabels ? null : (
                        <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-sm font-medium whitespace-nowrap text-white">
                          {quarter.label}
                        </span>
                      )}
                    </div>
                  )
                })}
            {stationaryQuarters && !focus ? null : (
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
                  lean={focus ? "clockwise" : "counterclockwise"}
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
                {showSeasonLabels && !focus ? null : omitSun ||
                  caption ||
                  pair ? null : (
                  <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-xs font-medium whitespace-nowrap">
                    {body.name}
                  </span>
                )}
              </div>
            )}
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
            {spreadRays ||
            narrowStationary ||
            (labeledLayout != null && usableHeight < 360) ? null : (
              <p
                className={`absolute left-3 max-w-sm text-white/75 ${
                  labeledLayout?.compact ? "top-2 text-[10px]" : "top-3 text-xs"
                }`}
              >
                {labeledLayout?.compact
                  ? "Gold is north. Blue is south. The pink dot is early January."
                  : "Gold is north. Blue is south. The dashed line is straight up. The pink dot is early January, when Earth is closest to the Sun."}
              </p>
            )}
            {colorizeFocusBeams && !omitBeamLegend ? (
              <div
                className={
                  colorizeFocusBeams
                    ? "pointer-events-none absolute z-30 flex max-w-full items-center rounded-full border border-white/15 bg-[#0f172a]/85 text-white/90 backdrop-blur-sm in-data-[export-transparent=true]:border-transparent in-data-[export-transparent=true]:bg-transparent"
                    : bottomInset > 0
                      ? "pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-[#0f172a]/85 px-3 py-1 text-xs text-white/85 backdrop-blur-sm in-data-[export-transparent=true]:border-transparent in-data-[export-transparent=true]:bg-transparent"
                      : "pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-[#0f172a]/85 px-3 py-1 text-xs text-white/85 backdrop-blur-sm in-data-[export-transparent=true]:border-transparent in-data-[export-transparent=true]:bg-transparent"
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
                  floating
                    ? cardsOnRight
                      ? "absolute top-3 left-3 text-xs text-white/60"
                      : "absolute top-3 right-3 text-xs text-white/60"
                    : "absolute right-3 text-xs text-white/60"
                }
                style={
                  floating
                    ? undefined
                    : {
                        bottom: Math.max(0, bottomInset) + 8,
                        right: 12,
                      }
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
