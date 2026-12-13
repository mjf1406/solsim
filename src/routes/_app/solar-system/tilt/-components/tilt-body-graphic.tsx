import {
  diskRotationDeg,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { cn } from "@/lib/utils"

/** Axis length compared with the disk box. Gold and the dashed line share this reach. */
export const TILT_AXIS_SCALE = 1.35

/** Disk width compared with the box. The picture sits in the middle of the axis. */
export const TILT_DISK_SCALE = 0.62

/** Gold is north. Blue is south. The dashed line is straight up from the orbit. */
export function TiltBodyGraphic({
  body,
  shownTiltDeg,
  sizePx,
  tone,
  showUpright,
  showEquator,
  nightCss,
}: {
  body: TiltBody
  shownTiltDeg: number
  sizePx: number
  tone: "dark" | "light"
  showUpright?: boolean
  /** White line through the middle, turned with the axis. */
  showEquator?: boolean
  nightCss?: string
}) {
  const rotation = diskRotationDeg(shownTiltDeg, body.artTiltDeg)
  const axis = sizePx * TILT_AXIS_SCALE
  const disk = sizePx * TILT_DISK_SCALE
  const radius = axis / 2
  const theta = (shownTiltDeg * Math.PI) / 180
  const arcEndX = radius + radius * Math.sin(theta)
  const arcEndY = radius - radius * Math.cos(theta)
  const showArc = Boolean(showUpright) && shownTiltDeg >= 1
  const axisWidth = Math.max(2, sizePx * 0.016)
  const northPole = Math.max(10, sizePx * 0.08)
  const southPole = northPole * 0.8

  return (
    <div
      className="relative"
      style={{ width: sizePx, height: sizePx }}
      data-shown-tilt={shownTiltDeg}
      data-disk-rotation={rotation}
    >
      {showUpright ? (
        <svg
          aria-hidden
          className="pointer-events-none absolute overflow-visible"
          style={{
            left: sizePx / 2 - radius,
            top: sizePx / 2 - radius,
            width: axis,
            height: axis,
          }}
          viewBox={`0 0 ${axis} ${axis}`}
        >
          <line
            x1={radius}
            y1={0}
            x2={radius}
            y2={axis}
            stroke="currentColor"
            className={tone === "dark" ? "text-white/45" : "text-foreground/35"}
            strokeWidth={axisWidth}
            strokeDasharray={`${axisWidth * 3} ${axisWidth * 2.5}`}
          />
          {showArc ? (
            <path
              d={`M ${radius} 0 A ${radius} ${radius} 0 ${shownTiltDeg > 180 ? 1 : 0} 1 ${arcEndX} ${arcEndY}`}
              fill="none"
              stroke="currentColor"
              className="text-amber-400"
              strokeWidth={axisWidth}
              strokeLinecap="round"
            />
          ) : null}
        </svg>
      ) : null}
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: axisWidth,
          height: axis,
          transform: `translate(-50%, -50%) rotate(${shownTiltDeg}deg)`,
        }}
      >
        <div
          className={cn(
            "absolute inset-0",
            tone === "dark" ? "bg-white" : "bg-foreground"
          )}
        />
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400"
          style={{ width: northPole, height: northPole }}
        />
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rounded-full bg-sky-400"
          style={{ width: southPole, height: southPole }}
        />
      </div>
      <div
        className="absolute top-1/2 left-1/2 overflow-hidden rounded-full"
        style={{
          width: disk,
          height: disk,
          transform: "translate(-50%, -50%)",
        }}
      >
        <img
          src={body.diskSrc}
          alt=""
          draggable={false}
          className="size-full object-cover"
          style={{ transform: `rotate(${rotation}deg)` }}
        />
        {nightCss ? (
          <div className="absolute inset-0" style={{ background: nightCss }} />
        ) : null}
        {showEquator ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ transform: `rotate(${shownTiltDeg}deg)` }}
          >
            <div className="absolute top-1/2 left-0 h-0.5 w-full -translate-y-1/2 bg-white/90" />
          </div>
        ) : null}
      </div>
    </div>
  )
}
