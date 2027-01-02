import { bodyDiskSrc } from "@/lib/solar-system/placeholders"

import { ScaledDisk } from "./scaled-disk"
import { LOCATOR_RING_MM } from "../-walk-layout"
import {
  MIN_DISK_MM,
  MIN_DOT_MM,
  type WalkArtMode,
  type WalkStop,
} from "../-walk-math"

export function SolarWalkFigure({
  stop,
  art,
  kind,
  sizeMm,
}: {
  stop: WalkStop
  art: WalkArtMode
  kind: "disk" | "dot" | "tiny" | "edge"
  sizeMm: number
}) {
  if (kind === "edge") {
    return <WalkEdgeFigure stop={stop} art={art} sizeMm={sizeMm} />
  }
  if (kind === "disk") {
    return (
      <ScaledDisk
        name={stop.name}
        kind={stop.kind}
        diameterMm={sizeMm}
        artMode={art}
      />
    )
  }
  return <WalkDotFigure stop={stop} art={art} kind={kind} sizeMm={sizeMm} />
}

function WalkDotFigure({
  stop,
  art,
  kind,
  sizeMm,
}: {
  stop: WalkStop
  art: WalkArtMode
  kind: "dot" | "tiny"
  sizeMm: number
}) {
  const box = LOCATOR_RING_MM
  const cx = box / 2
  const cy = box / 2
  const trueR = Math.max(sizeMm / 2, 0.05)
  const src = bodyDiskSrc(stop.name, stop.kind)

  return (
    <svg
      width={`${box}mm`}
      height={`${box}mm`}
      viewBox={`0 0 ${box} ${box}`}
      aria-hidden
    >
      <circle
        cx={cx}
        cy={cy}
        r={box / 2 - 0.3}
        fill="none"
        stroke="#111"
        strokeWidth={0.25}
        strokeDasharray="1.2 0.8"
      />
      {kind === "dot" ? (
        art === "full" && sizeMm >= MIN_DOT_MM ? (
          <image
            href={src}
            x={cx - trueR}
            y={cy - trueR}
            width={sizeMm}
            height={sizeMm}
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          <circle cx={cx} cy={cy} r={trueR} fill="#111" />
        )
      ) : null}
    </svg>
  )
}

function WalkEdgeFigure({
  stop,
  art,
  sizeMm,
}: {
  stop: WalkStop
  art: WalkArtMode
  sizeMm: number
}) {
  const widthMm = 80
  const heightMm = 22
  const radius = sizeMm / 2
  const cx = widthMm / 2
  const cy = heightMm + radius - 4
  const clipId = `walk-edge-${stop.name.replace(/\s+/g, "-")}`
  const src = bodyDiskSrc(stop.name, stop.kind)

  return (
    <svg
      width={`${widthMm}mm`}
      height={`${heightMm}mm`}
      viewBox={`0 0 ${widthMm} ${heightMm}`}
      aria-hidden
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={widthMm} height={heightMm} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {art === "outline" ? (
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#111"
            strokeWidth={0.4}
          />
        ) : (
          <image
            href={src}
            x={cx - radius}
            y={cy - radius}
            width={sizeMm}
            height={sizeMm}
            preserveAspectRatio="xMidYMid slice"
          />
        )}
      </g>
    </svg>
  )
}

export function walkFigureKind(
  sizeMm: number,
  maxDiskMm: number
): "disk" | "dot" | "tiny" | "edge" {
  if (sizeMm > maxDiskMm) return "edge"
  if (sizeMm >= MIN_DISK_MM) return "disk"
  if (sizeMm >= MIN_DOT_MM) return "dot"
  return "tiny"
}

/** Default soccer-field stop row used by the teacher diagram export. */
export function SolarWalkStopsFigure({
  stops,
  art,
  widthMm,
  heightMm,
}: {
  stops: readonly WalkStop[]
  art: WalkArtMode
  widthMm: number
  heightMm: number
}) {
  const maxDisk = 40
  return (
    <div
      className="flex h-full w-full flex-wrap items-end justify-center gap-3 bg-white p-4 text-black"
      style={{ width: `${widthMm}mm`, height: `${heightMm}mm` }}
    >
      {stops.map((stop) => (
        <div key={stop.name} className="flex flex-col items-center gap-1">
          <SolarWalkFigure
            stop={stop}
            art={art}
            kind={walkFigureKind(stop.sizeMm, maxDisk)}
            sizeMm={stop.sizeMm}
          />
          <span className="text-[10px]">{stop.name}</span>
        </div>
      ))}
    </div>
  )
}
