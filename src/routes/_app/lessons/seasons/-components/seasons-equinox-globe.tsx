import { useId, useLayoutEffect, useRef, useState } from "react"

import {
  EQUINOX_ART_ROLL_COMPENSATION_DEG,
  equinoxGlobeGeometry,
  type EquinoxAxisRod,
} from "@/lib/solar-system/tilt/equinox-globe-geometry"
import {
  focusSunLayout,
  focusWideRay,
} from "@/lib/solar-system/tilt/focus-sun-beams"
import { sandboxRayColor } from "@/lib/solar-system/tilt/orbit-sun-beams"
import { focusNightShade } from "@/lib/solar-system/tilt/tilt-model"
import { exportFigureStyle } from "@/lib/export/export-appearance"
import { useExportStageAppearance } from "@/hooks/use-export-stage-appearance"
import { getLayoutCssSize } from "@/lib/pointer/canvas-client-xy"

import {
  TILT_AXIS_SCALE,
  TILT_DISK_SCALE,
  tiltDiagramLabelPx,
} from "../../../concepts/tilt/-components/tilt-body-graphic"

export const EARTH_NORTH_TOWARD_SRC = "/assets/misc/Earth-north-toward.svg"
export const EARTH_NORTH_AWAY_SRC = "/assets/misc/Earth-north-away.svg"

function poleFill(pole: "north" | "south"): string {
  return pole === "north" ? "#fbbf24" : "#38bdf8"
}

function AxisRod({
  rod,
  showCollar,
}: {
  rod: EquinoxAxisRod
  showCollar: boolean
}) {
  return (
    <g opacity={rod.opacity}>
      <polygon points={rod.points} fill="white" />
      {showCollar && rod.collarRadius > 0 ? (
        <circle
          cx={rod.startX}
          cy={rod.startY}
          r={rod.collarRadius}
          fill="none"
          stroke="white"
          strokeWidth={Math.max(1.5, rod.widthAtStart * 0.45)}
        />
      ) : null}
      <circle
        cx={rod.tipX}
        cy={rod.tipY}
        r={rod.poleDotRadius}
        fill={poleFill(rod.pole)}
      />
    </g>
  )
}

/**
 * March or September close-up.
 * The SVG already has the 3D tip painted in. A 9° clockwise turn undoes the
 * painting's roll so the axis stands vertical and neither pole leans at the Sun.
 */
export function SeasonsEquinoxGlobe({
  tip,
  sunOnRight,
  hideSunDisk = false,
  showLabels = true,
  transparentBackground = false,
}: {
  tip: "toward" | "away"
  sunOnRight: boolean
  hideSunDisk?: boolean
  showLabels?: boolean
  transparentBackground?: boolean
}) {
  const reactId = useId().replace(/:/g, "")
  const wideRayGradientId = `seasons-equinox-ray-${reactId}`
  const frameRef = useRef<HTMLDivElement>(null)
  useExportStageAppearance(frameRef)
  const [box, setBox] = useState({ width: 0, height: 0 })
  const artSrc =
    tip === "toward" ? EARTH_NORTH_TOWARD_SRC : EARTH_NORTH_AWAY_SRC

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

  const focus =
    box.width > 0 && box.height > 0
      ? focusSunLayout({
          frameWidth: box.width,
          frameHeight: box.height,
          tiltDeg: 0,
          graphicHalfPerRadius: TILT_AXIS_SCALE / TILT_DISK_SCALE,
          sunOnRight,
          omitSun: false,
        })
      : null
  const wideRay =
    focus != null
      ? focusWideRay({
          earthX: focus.earthX,
          earthY: focus.earthY,
          earthRadius: focus.earthRadius,
          sunX: focus.sunX,
        })
      : null
  const geom =
    focus != null
      ? equinoxGlobeGeometry({
          tip,
          earthRadius: focus.earthRadius,
          axisHalfPerRadius: TILT_AXIS_SCALE / TILT_DISK_SCALE,
        })
      : null
  const disk = focus ? focus.earthRadius * 2 : 0
  const labelPx = tiltDiagramLabelPx(disk)
  const maxDot = geom
    ? Math.max(geom.nearAxis.poleDotRadius, geom.farAxis.poleDotRadius)
    : 0
  const reach = geom ? geom.axisHalfPx + maxDot + 4 : 0
  const wrap = reach * 2
  const wrapLeft = focus ? focus.earthX - reach : 0
  const wrapTop = focus ? focus.earthY - reach : 0
  const northTipY =
    geom && focus
      ? focus.earthY +
        (geom.northPole.front ? geom.nearAxis.tipY : geom.farAxis.tipY)
      : 0
  const northDot = geom
    ? geom.northPole.front
      ? geom.nearAxis.poleDotRadius
      : geom.farAxis.poleDotRadius
    : 0
  const axisLabelY =
    geom && focus
      ? focus.earthY +
        ((geom.northPole.front ? geom.nearAxis.tipY : geom.farAxis.tipY) -
          focus.earthRadius) /
          2
      : 0
  const outerEquatorX =
    focus != null
      ? sunOnRight
        ? focus.earthX - focus.earthRadius
        : focus.earthX + focus.earthRadius
      : 0

  return (
    <div
      ref={frameRef}
      className={
        transparentBackground
          ? "relative h-full min-h-0 w-full overflow-hidden bg-transparent text-white"
          : "relative h-full min-h-0 w-full overflow-hidden bg-[#020617] text-white"
      }
      style={exportFigureStyle(transparentBackground, frameRef.current)}
    >
      {focus && wideRay && geom && disk > 0 ? (
        <>
          <svg className="absolute inset-0 h-full w-full" aria-hidden>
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
            {!hideSunDisk && focus.sunRadius > 0 ? (
              <circle
                cx={focus.sunX}
                cy={focus.sunY}
                r={focus.sunRadius}
                fill="#fbbf24"
              />
            ) : null}
          </svg>
          <div
            className="absolute overflow-visible"
            style={{
              left: wrapLeft,
              top: wrapTop,
              width: wrap,
              height: wrap,
            }}
          >
            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-visible"
              viewBox={`${-reach} ${-reach} ${wrap} ${wrap}`}
            >
              <AxisRod rod={geom.farAxis} showCollar={false} />
            </svg>
            <div
              className="absolute overflow-hidden rounded-full"
              style={{
                left: reach - focus.earthRadius,
                top: reach - focus.earthRadius,
                width: disk,
                height: disk,
              }}
            >
              <img
                src={artSrc}
                alt=""
                draggable={false}
                className="size-full object-cover"
                style={{
                  transform: `rotate(${EQUINOX_ART_ROLL_COMPENSATION_DEG}deg)`,
                }}
              />
              <div
                className="absolute inset-0"
                style={{ background: focusNightShade(sunOnRight) }}
              />
              <svg
                aria-hidden
                className="pointer-events-none absolute inset-0"
                viewBox={`${-focus.earthRadius} ${-focus.earthRadius} ${disk} ${disk}`}
              >
                <path
                  d={geom.equator.path}
                  fill="none"
                  stroke="var(--export-font-color, rgba(255,255,255,0.9))"
                  strokeWidth={Math.max(2, disk * 0.008)}
                />
              </svg>
            </div>
            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-visible"
              viewBox={`${-reach} ${-reach} ${wrap} ${wrap}`}
            >
              <AxisRod rod={geom.nearAxis} showCollar />
            </svg>
          </div>
          {showLabels ? (
            <>
              <span
                className="pointer-events-none absolute -translate-x-1/2 font-medium whitespace-nowrap text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                style={{
                  fontSize: labelPx,
                  left: focus.earthX,
                  top: Math.max(4, northTipY - northDot - labelPx - 4),
                }}
              >
                North
              </span>
              <span
                className="pointer-events-none absolute font-medium whitespace-nowrap text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                style={{
                  fontSize: Math.max(14, labelPx * 0.75),
                  left: focus.earthX + 12,
                  top: axisLabelY,
                  transform: "translateY(-50%)",
                }}
              >
                Axis
              </span>
              <span
                className="pointer-events-none absolute font-medium whitespace-nowrap text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                style={{
                  fontSize: Math.max(14, labelPx * 0.75),
                  left: outerEquatorX,
                  top: focus.earthY,
                  transform: sunOnRight
                    ? "translate(calc(-100% - 8px), -50%)"
                    : "translate(8px, -50%)",
                }}
              >
                Equator
              </span>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
