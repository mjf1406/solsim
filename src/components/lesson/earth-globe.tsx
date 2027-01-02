import { useEffect, useId, useRef, useState, type PointerEvent } from "react"

import {
  equatorPath,
  fetchLand,
  globeProjection,
  landIsIce,
  landPath,
  pinPoint,
  spherePath,
  wrapSpinDeg,
  type GlobeView,
  type LandPolygon,
} from "@/lib/lessons/earth-globe"
import { focusNightShade } from "@/lib/solar-system/tilt/tilt-model"

const OCEAN = "#1d4ed8"
const LAND = "#22c55e"
const ICE = "#f8fafc"
const NIGHT_SHADE = focusNightShade(false)

export function EarthGlobe({
  rotationDeg,
  view = "side",
  sizePx = 280,
  showLabels = true,
  showPin = false,
  showNight = true,
  showAxis = false,
  spinning = false,
  draggable = false,
  nightClick = false,
  hemisphereClick = false,
  onRotation,
  onNightClick,
  onHemisphereClick,
  onWrongClick,
}: {
  rotationDeg: number
  view?: GlobeView
  sizePx?: number
  showLabels?: boolean
  showPin?: boolean
  showNight?: boolean
  showAxis?: boolean
  spinning?: boolean
  draggable?: boolean
  nightClick?: boolean
  hemisphereClick?: boolean
  onRotation?: (deg: number) => void
  onNightClick?: () => void
  onHemisphereClick?: (hemisphere: "north" | "south") => void
  onWrongClick?: () => void
}) {
  const clipId = useId().replace(/:/g, "")
  const dragging = useRef(false)
  const lastX = useRef(0)
  const [land, setLand] = useState<LandPolygon[] | null>(null)
  const [spinDeg, setSpinDeg] = useState(rotationDeg)
  const angle = spinning ? spinDeg : rotationDeg

  useEffect(() => {
    let cancelled = false
    fetchLand()
      .then((next) => {
        if (!cancelled) setLand(next)
      })
      .catch(() => {
        if (!cancelled) setLand([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!spinning) {
      setSpinDeg(rotationDeg)
      return
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSpinDeg(rotationDeg)
      return
    }
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setSpinDeg((current) => wrapSpinDeg(current + dt * 40))
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [rotationDeg, spinning])

  const projection = globeProjection({
    view,
    rotationDeg: angle,
    size: sizePx,
  })
  const pin = showPin ? pinPoint(view, angle, sizePx) : null
  const oceanPath = spherePath(projection)
  const equator = equatorPath(projection)

  const readDrag = (event: PointerEvent<SVGSVGElement>) => {
    const dx = event.clientX - lastX.current
    lastX.current = event.clientX
    const next = wrapSpinDeg(angle + dx * 0.6)
    onRotation?.(next)
  }

  return (
    <div className="relative" style={{ width: sizePx, height: sizePx }}>
      <svg
        viewBox={`0 0 ${sizePx} ${sizePx}`}
        width={sizePx}
        height={sizePx}
        className={
          draggable
            ? "cursor-grab touch-none overflow-visible active:cursor-grabbing"
            : "overflow-visible"
        }
        onPointerDown={
          draggable
            ? (event) => {
                dragging.current = true
                lastX.current = event.clientX
                event.currentTarget.setPointerCapture(event.pointerId)
              }
            : undefined
        }
        onPointerMove={
          draggable
            ? (event) => {
                if (!dragging.current) return
                readDrag(event)
              }
            : undefined
        }
        onPointerUp={() => {
          dragging.current = false
        }}
        onPointerCancel={() => {
          dragging.current = false
        }}
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx={sizePx / 2} cy={sizePx / 2} r={sizePx / 2 - 2} />
          </clipPath>
        </defs>
        {showAxis ? (
          <line
            x1={sizePx / 2}
            y1={4}
            x2={sizePx / 2}
            y2={sizePx - 4}
            stroke="#f8fafc"
            strokeWidth={3}
          />
        ) : null}
        <g clipPath={`url(#${clipId})`}>
          <path d={oceanPath} fill={OCEAN} />
          {land?.map((polygon, index) => (
            <path
              key={index}
              d={landPath(polygon, projection)}
              fill={landIsIce(polygon) ? ICE : LAND}
              stroke={landIsIce(polygon) ? ICE : "#166534"}
              strokeWidth={0.4}
            />
          ))}
          <path d={equator} fill="none" stroke="#f8fafc" strokeWidth={2} />
          {showNight && view === "side" ? (
            <rect
              x={sizePx / 2}
              y={0}
              width={sizePx / 2}
              height={sizePx}
              fill="rgba(2,6,23,0.72)"
            />
          ) : null}
        </g>
        <circle
          cx={sizePx / 2}
          cy={sizePx / 2}
          r={sizePx / 2 - 2}
          fill="none"
          stroke="#93c5fd"
          strokeWidth={2}
        />
        {pin ? (
          <g
            transform={`translate(${pin.x} ${pin.y})`}
            filter="drop-shadow(0 1px 2px rgba(0,0,0,0.45))"
            aria-hidden
          >
            <svg
              x={-14}
              y={-40}
              width={28}
              height={40}
              viewBox="-12 -36 24 36"
              overflow="visible"
            >
              <path d="M0 0L-10.4-18A12 12 0 1 1 10.4-18Z" fill="#f2644b" />
              <circle cy={-24} r={4.5} fill="#fff" />
            </svg>
          </g>
        ) : null}
      </svg>
      {showNight && view === "side" ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ background: NIGHT_SHADE, opacity: 0 }}
        />
      ) : null}
      {showLabels ? (
        <>
          <p className="pointer-events-none absolute top-[18%] left-1/2 max-w-[80%] -translate-x-1/2 text-center text-xs font-medium text-white drop-shadow md:text-sm">
            Northern Hemisphere
          </p>
          <p className="pointer-events-none absolute top-1/2 left-0 -translate-x-[108%] -translate-y-1/2 text-xs font-medium whitespace-nowrap text-white md:text-sm">
            Equator
          </p>
          {view === "side" ? (
            <p className="pointer-events-none absolute bottom-[18%] left-1/2 max-w-[80%] -translate-x-1/2 text-center text-xs font-medium text-white drop-shadow md:text-sm">
              Southern Hemisphere
            </p>
          ) : null}
        </>
      ) : null}
      {nightClick ? (
        <>
          <button
            type="button"
            aria-label="Day side"
            className="absolute inset-y-0 left-0 w-1/2"
            onClick={() => onWrongClick?.()}
          />
          <button
            type="button"
            aria-label="Night side"
            className="absolute inset-y-0 right-0 w-1/2"
            onClick={() => onNightClick?.()}
          />
        </>
      ) : null}
      {hemisphereClick ? (
        <>
          <button
            type="button"
            aria-label="Northern Hemisphere"
            className="absolute inset-x-0 top-0 h-1/2"
            onClick={() => onHemisphereClick?.("north")}
          />
          <button
            type="button"
            aria-label="Southern Hemisphere"
            className="absolute inset-x-0 bottom-0 h-1/2"
            onClick={() => onHemisphereClick?.("south")}
          />
        </>
      ) : null}
    </div>
  )
}

export function EarthGlobePair({
  rotationDeg,
  spinning = false,
  showPin = false,
  sizePx = 220,
}: {
  rotationDeg: number
  spinning?: boolean
  showPin?: boolean
  sizePx?: number
}) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-4 p-3 md:flex-row md:gap-8">
      <div className="flex flex-col items-center gap-2">
        <EarthGlobe
          rotationDeg={rotationDeg}
          view="side"
          sizePx={sizePx}
          spinning={spinning}
          showPin={showPin}
          showLabels
          showNight
        />
        <p className="text-sm text-white/80">Side view</p>
      </div>
      <div className="flex flex-col items-center gap-2">
        <EarthGlobe
          rotationDeg={rotationDeg}
          view="north-pole"
          sizePx={sizePx}
          spinning={spinning}
          showPin={showPin}
          showLabels
          showNight={false}
        />
        <p className="text-sm text-white/80">From above the North Pole</p>
      </div>
    </div>
  )
}
