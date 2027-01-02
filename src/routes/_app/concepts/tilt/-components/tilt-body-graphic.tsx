import {
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react"

import { getCanvasLocalCssPoint } from "@/lib/pointer/canvas-client-xy"
import { BodyDisk } from "@/components/solar-system/body-disk"
import { gasGiantRingsForSrc } from "@/lib/solar-system/gas-giant-rings"
import { diskSrcKeepsRoundClip } from "@/lib/solar-system/placeholders"
import {
  diskRotationDeg,
  tiltDegFromPointer,
  type TiltBody,
} from "@/lib/solar-system/tilt/tilt-model"
import { cn } from "@/lib/utils"

/** Axis length compared with the disk box. Gold and the dashed line share this reach. */
export const TILT_AXIS_SCALE = 1.35

/** Disk width compared with the box. The picture sits in the middle of the axis. */
export const TILT_DISK_SCALE = 0.62

/** Hemisphere, axis, equator, and tilt captions. Scales with the disk. */
export function tiltDiagramLabelPx(diskPx: number): number {
  return Math.round(Math.min(36, Math.max(20, diskPx * 0.08)))
}

/** Gold is north. Blue is south. The dashed line is straight up from the orbit. */
export function TiltBodyGraphic({
  body,
  shownTiltDeg,
  sizePx,
  tone,
  showUpright,
  showEquator,
  showTiltLabels,
  nightCss,
  onAxisTilt,
  axisTiltMax = 180,
  axisDragName,
  lean = "clockwise",
  customDisk,
  showTiltValue = true,
}: {
  body: TiltBody
  shownTiltDeg: number
  sizePx: number
  tone: "dark" | "light"
  showUpright?: boolean
  /** White line through the middle, turned with the axis. */
  showEquator?: boolean
  /** Labels for equator, axis, hemispheres, and the tilt arc. */
  showTiltLabels?: boolean
  nightCss?: string
  /** Drag the gold/blue poles (or axis) to set tilt in degrees. */
  onAxisTilt?: (degrees: number) => void
  /** Highest tilt the pole drag can set. */
  axisTiltMax?: number
  /** Month name, so two diagrams on one page have distinct slider names. */
  axisDragName?: string
  /**
   * Clockwise leans north to the right, matching a close-up with the Sun on the right.
   * Counterclockwise leans north to the left, matching the seasons orbit with June on the right.
   */
  lean?: "clockwise" | "counterclockwise"
  /** Optional globe or custom disk drawn in place of the body art. */
  customDisk?: ReactNode
  /** Hide the degree label until the student has answered. */
  showTiltValue?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const leanSign = lean === "counterclockwise" ? -1 : 1
  const drawnTiltDeg = shownTiltDeg * leanSign
  const rotation = diskRotationDeg(drawnTiltDeg, body.artTiltDeg)
  const axis = sizePx * TILT_AXIS_SCALE
  const disk = sizePx * TILT_DISK_SCALE
  const radius = axis / 2
  const theta = (drawnTiltDeg * Math.PI) / 180
  const arcEndX = radius + radius * Math.sin(theta)
  const arcEndY = radius - radius * Math.cos(theta)
  const showArc = Boolean(showUpright) && shownTiltDeg >= 1
  const axisWidth = Math.max(2, sizePx * 0.016)
  const northPole = Math.max(10, sizePx * 0.08)
  const southPole = northPole * 0.8
  const halfTilt = (drawnTiltDeg * Math.PI) / 360
  const arcLabelR = radius * 0.72
  const arcLabelX = radius + arcLabelR * Math.sin(halfTilt)
  const arcLabelY = radius - arcLabelR * Math.cos(halfTilt)
  const arcSweep = leanSign > 0 ? 1 : 0
  const tiltLabel = `${(Math.round(shownTiltDeg * 10) / 10).toFixed(1)}°`
  const labelPx = tiltDiagramLabelPx(disk)
  const canDragAxis = Boolean(onAxisTilt)
  const rings = gasGiantRingsForSrc(body.diskSrc)
  const roundClip = !rings && diskSrcKeepsRoundClip(body.diskSrc)
  const poleHit = Math.max(northPole, 28)
  const poleDragLabel = (pole: "North" | "South") => {
    const name = axisDragName ? `${axisDragName} ${pole.toLowerCase()}` : pole
    return `${name} pole, drag to change axial tilt`
  }

  const readTilt = (event: ReactPointerEvent<HTMLElement>) => {
    const root = rootRef.current
    if (!root) return shownTiltDeg
    const point = getCanvasLocalCssPoint(root, event.clientX, event.clientY)
    const next = tiltDegFromPointer(
      point.x - root.clientWidth / 2,
      point.y - root.clientHeight / 2
    )
    return Math.max(0, Math.min(axisTiltMax, next))
  }

  const startAxisDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (!onAxisTilt || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    dragging.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    onAxisTilt(readTilt(event))
  }

  const moveAxisDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (!onAxisTilt || !dragging.current) return
    onAxisTilt(readTilt(event))
  }

  const endAxisDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (!dragging.current) return
    dragging.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return (
    <div
      ref={rootRef}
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
              d={`M ${radius} 0 A ${radius} ${radius} 0 ${shownTiltDeg > 180 ? 1 : 0} ${arcSweep} ${arcEndX} ${arcEndY}`}
              fill="none"
              stroke="currentColor"
              className="text-amber-400"
              strokeWidth={axisWidth}
              strokeLinecap="round"
            />
          ) : null}
          {showTiltLabels && showArc && showTiltValue ? (
            <text
              x={arcLabelX}
              y={arcLabelY}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-amber-300 font-semibold"
              style={{ fontSize: labelPx }}
            >
              {tiltLabel}
            </text>
          ) : null}
        </svg>
      ) : null}
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: axisWidth,
          height: axis,
          transform: `translate(-50%, -50%) rotate(${drawnTiltDeg}deg)`,
        }}
      >
        <div
          className={cn(
            "absolute inset-0",
            tone === "dark" ? "bg-white" : "bg-foreground",
            canDragAxis &&
              "pointer-events-auto cursor-grab active:cursor-grabbing"
          )}
          onPointerDown={canDragAxis ? startAxisDrag : undefined}
          onPointerMove={canDragAxis ? moveAxisDrag : undefined}
          onPointerUp={canDragAxis ? endAxisDrag : undefined}
          onPointerCancel={canDragAxis ? endAxisDrag : undefined}
        />
        <div
          role={canDragAxis ? "slider" : undefined}
          aria-label={canDragAxis ? poleDragLabel("North") : undefined}
          aria-valuemin={canDragAxis ? 0 : undefined}
          aria-valuemax={canDragAxis ? axisTiltMax : undefined}
          aria-valuenow={
            canDragAxis ? Math.round(shownTiltDeg * 10) / 10 : undefined
          }
          className={cn(
            "absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400",
            canDragAxis &&
              "pointer-events-auto cursor-grab touch-none ring-2 ring-amber-200/80 active:cursor-grabbing"
          )}
          style={{
            width: canDragAxis ? poleHit : northPole,
            height: canDragAxis ? poleHit : northPole,
          }}
          onPointerDown={canDragAxis ? startAxisDrag : undefined}
          onPointerMove={canDragAxis ? moveAxisDrag : undefined}
          onPointerUp={canDragAxis ? endAxisDrag : undefined}
          onPointerCancel={canDragAxis ? endAxisDrag : undefined}
        />
        <div
          role={canDragAxis ? "slider" : undefined}
          aria-label={canDragAxis ? poleDragLabel("South") : undefined}
          aria-valuemin={canDragAxis ? 0 : undefined}
          aria-valuemax={canDragAxis ? axisTiltMax : undefined}
          aria-valuenow={
            canDragAxis ? Math.round(shownTiltDeg * 10) / 10 : undefined
          }
          className={cn(
            "absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rounded-full bg-sky-400",
            canDragAxis &&
              "pointer-events-auto cursor-grab touch-none ring-2 ring-sky-200/80 active:cursor-grabbing"
          )}
          style={{
            width: canDragAxis
              ? Math.max(southPole, poleHit * 0.85)
              : southPole,
            height: canDragAxis
              ? Math.max(southPole, poleHit * 0.85)
              : southPole,
          }}
          onPointerDown={canDragAxis ? startAxisDrag : undefined}
          onPointerMove={canDragAxis ? moveAxisDrag : undefined}
          onPointerUp={canDragAxis ? endAxisDrag : undefined}
          onPointerCancel={canDragAxis ? endAxisDrag : undefined}
        />
        {showTiltLabels ? (
          <span
            className={cn(
              "absolute top-[8%] left-full ml-2 font-medium whitespace-nowrap",
              tone === "dark" ? "text-white" : "text-foreground"
            )}
            style={{ fontSize: labelPx }}
          >
            Axis
          </span>
        ) : null}
      </div>
      <div
        className={cn(
          "absolute top-1/2 left-1/2",
          rings ? "overflow-visible" : "overflow-hidden",
          roundClip ? "rounded-full" : null
        )}
        style={{
          width: disk,
          height: disk,
          transform: "translate(-50%, -50%)",
        }}
      >
        {customDisk ? (
          <div
            className="size-full"
            style={{ transform: `rotate(${drawnTiltDeg}deg)` }}
          >
            {customDisk}
          </div>
        ) : (
          <BodyDisk
            src={body.diskSrc}
            className={cn(
              "size-full",
              roundClip ? "object-cover" : "object-contain"
            )}
            imgClassName={cn(
              "size-full",
              roundClip ? "object-cover" : "object-contain"
            )}
            style={{ transform: `rotate(${rotation}deg)` }}
          />
        )}
        {nightCss ? (
          <div
            className="absolute inset-0"
            style={{
              background: nightCss,
              ...(roundClip
                ? {}
                : {
                    maskImage: `url(${body.diskSrc})`,
                    maskSize: "contain",
                    maskRepeat: "no-repeat",
                    maskPosition: "center",
                    WebkitMaskImage: `url(${body.diskSrc})`,
                    WebkitMaskSize: "contain",
                    WebkitMaskRepeat: "no-repeat",
                    WebkitMaskPosition: "center",
                  }),
            }}
          />
        ) : null}
        {showEquator ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ transform: `rotate(${drawnTiltDeg}deg)` }}
          >
            <div className="absolute top-1/2 left-0 h-0.5 w-full -translate-y-1/2 bg-white/90" />
          </div>
        ) : null}
      </div>
      {showTiltLabels && showEquator ? (
        <div
          className="pointer-events-none absolute top-1/2 left-1/2"
          style={{
            width: disk,
            height: disk,
            transform: `translate(-50%, -50%) rotate(${drawnTiltDeg}deg)`,
          }}
        >
          <span
            className={cn(
              "absolute top-[18%] left-1/2 max-w-[78%] -translate-x-1/2 text-center leading-tight font-medium",
              tone === "dark"
                ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                : "text-foreground"
            )}
            style={{ fontSize: labelPx }}
          >
            Northern Hemisphere
          </span>
          <span
            className={cn(
              "absolute top-1/2 left-0 -translate-x-[110%] -translate-y-1/2 font-medium whitespace-nowrap",
              tone === "dark" ? "text-white" : "text-foreground"
            )}
            style={{ fontSize: labelPx }}
          >
            Equator
          </span>
          <span
            className={cn(
              "absolute bottom-[18%] left-1/2 max-w-[78%] -translate-x-1/2 text-center leading-tight font-medium",
              tone === "dark"
                ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                : "text-foreground"
            )}
            style={{ fontSize: labelPx }}
          >
            Southern Hemisphere
          </span>
        </div>
      ) : null}
    </div>
  )
}
