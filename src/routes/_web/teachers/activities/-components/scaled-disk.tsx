import { BodyDisk } from "@/components/solar-system/body-disk"
import { gasGiantRingsForBody } from "@/lib/solar-system/gas-giant-rings"
import {
  bodyDiskSrc,
  diskSrcKeepsRoundClip,
} from "@/lib/solar-system/placeholders"
import type { SizeBodyKind } from "@/routes/_app/concepts/size/-data"
import { cn } from "@/lib/utils"

import type { PrintArtMode, TileCoverage, TileNeighbors } from "../-print-types"

const INSIDE_GREY = "#9ca3af"

export type ScaledDiskProps = {
  name: string
  kind: SizeBodyKind
  diameterMm: number
  artMode: PrintArtMode
  className?: string
}

export function ScaledDisk({
  name,
  kind,
  diameterMm,
  artMode,
  className,
}: ScaledDiskProps) {
  if (!(diameterMm > 0)) return null

  if (artMode === "outline") {
    return (
      <div
        className={cn(
          "box-border rounded-full border-black bg-transparent",
          className
        )}
        style={{
          width: `${diameterMm}mm`,
          height: `${diameterMm}mm`,
          borderWidth: "0.4mm",
        }}
        aria-hidden
      />
    )
  }

  const src = bodyDiskSrc(name, kind)
  const rings = gasGiantRingsForBody(name, src)
  const roundClip = !rings && diskSrcKeepsRoundClip(src)
  return (
    <div
      className={cn(
        rings ? "overflow-visible" : roundClip ? "overflow-hidden" : null,
        className
      )}
      style={{
        width: `${diameterMm}mm`,
        height: `${diameterMm}mm`,
        borderRadius: roundClip ? "50%" : undefined,
      }}
      aria-hidden
    >
      <BodyDisk
        name={name}
        src={src}
        className={
          roundClip
            ? "h-full w-full object-cover"
            : "h-full w-full object-contain"
        }
        imgClassName={
          roundClip
            ? "h-full w-full object-cover"
            : "h-full w-full object-contain"
        }
      />
    </div>
  )
}

export type ClippedScaledDiskProps = ScaledDiskProps & {
  centerXMm: number
  centerYMm: number
  clipLeftMm: number
  clipTopMm: number
  clipWidthMm: number
  clipHeightMm: number
}

export type ClippedScaledDiskSvgProps = ClippedScaledDiskProps & {
  sheetWidthMm: number
  sheetHeightMm: number
  clipId: string
  tileCoverage?: TileCoverage
  tileRow?: number
  tileCol?: number
  tileOverlapMm?: number
  tileNeighbors?: TileNeighbors
}

function insideMarkerPoint(
  centerXMm: number,
  centerYMm: number,
  radius: number,
  clipLeftMm: number,
  clipTopMm: number,
  clipWidthMm: number,
  clipHeightMm: number
): { x: number; y: number } | null {
  const minX = clipLeftMm + 12
  const maxX = clipLeftMm + clipWidthMm - 12
  const minY = clipTopMm + 8
  const maxY = clipTopMm + clipHeightMm - 8
  if (minX > maxX || minY > maxY) return null
  const x = Math.min(Math.max(centerXMm, minX), maxX)
  const y = Math.min(Math.max(centerYMm, minY), maxY)
  const dist = Math.hypot(x - centerXMm, y - centerYMm)
  if (dist + 4 > radius) return null
  return { x, y }
}

/** SVG-based tile clip for print — reliable in Chrome PDF vs nested overflow divs. */
export function ClippedScaledDiskSvg({
  name,
  kind,
  diameterMm,
  artMode,
  centerXMm,
  centerYMm,
  clipLeftMm,
  clipTopMm,
  clipWidthMm,
  clipHeightMm,
  sheetWidthMm,
  sheetHeightMm,
  clipId,
  tileCoverage,
  tileRow,
  tileCol,
  tileOverlapMm = 0,
  tileNeighbors,
}: ClippedScaledDiskSvgProps) {
  const radius = diameterMm / 2
  const viewportClipId = `${clipId}-viewport`
  const circleClipId = `${clipId}-circle`
  const showInsideMarks = artMode === "outline" && tileCoverage !== "full"
  const showFullLabel = artMode === "outline" && tileCoverage === "full"
  const insidePoint = showInsideMarks
    ? insideMarkerPoint(
        centerXMm,
        centerYMm,
        radius,
        clipLeftMm,
        clipTopMm,
        clipWidthMm,
        clipHeightMm
      )
    : null
  const clipRight = clipLeftMm + clipWidthMm
  const clipBottom = clipTopMm + clipHeightMm
  const overlap = Math.max(0, tileOverlapMm)
  const midX = clipLeftMm + clipWidthMm / 2
  const midY = clipTopMm + clipHeightMm / 2

  return (
    <svg
      className="pointer-events-none absolute inset-0"
      width={`${sheetWidthMm}mm`}
      height={`${sheetHeightMm}mm`}
      viewBox={`0 0 ${sheetWidthMm} ${sheetHeightMm}`}
      aria-hidden
    >
      <defs>
        <clipPath id={viewportClipId}>
          <rect
            x={clipLeftMm}
            y={clipTopMm}
            width={clipWidthMm}
            height={clipHeightMm}
          />
        </clipPath>
        {artMode === "full" &&
        !gasGiantRingsForBody(name, bodyDiskSrc(name, kind)) ? (
          <clipPath id={circleClipId}>
            <circle cx={centerXMm} cy={centerYMm} r={radius} />
          </clipPath>
        ) : null}
      </defs>
      <g clipPath={`url(#${viewportClipId})`}>
        {artMode === "outline" ? (
          <circle
            cx={centerXMm}
            cy={centerYMm}
            r={radius}
            fill="none"
            stroke="black"
            strokeWidth={0.4}
          />
        ) : (
          (() => {
            const src = bodyDiskSrc(name, kind)
            const rings = gasGiantRingsForBody(name, src)
            const globe = (
              <image
                href={src}
                x={centerXMm - radius}
                y={centerYMm - radius}
                width={diameterMm}
                height={diameterMm}
                preserveAspectRatio="xMidYMid slice"
              />
            )
            if (!rings) {
              return <g clipPath={`url(#${circleClipId})`}>{globe}</g>
            }
            const ringD = diameterMm * rings.k
            const ringR = ringD / 2
            return (
              <g>
                {rings.backSrc ? (
                  <image
                    href={rings.backSrc}
                    x={centerXMm - ringR}
                    y={centerYMm - ringR}
                    width={ringD}
                    height={ringD}
                  />
                ) : null}
                {globe}
                {rings.frontSrc ? (
                  <image
                    href={rings.frontSrc}
                    x={centerXMm - ringR}
                    y={centerYMm - ringR}
                    width={ringD}
                    height={ringD}
                  />
                ) : null}
              </g>
            )
          })()
        )}
        {showInsideMarks && radius > 6 ? (
          <circle
            cx={centerXMm}
            cy={centerYMm}
            r={radius - 3}
            fill="none"
            stroke={INSIDE_GREY}
            strokeWidth={0.3}
            strokeDasharray="2 2"
          />
        ) : null}
        {insidePoint ? (
          <text
            x={insidePoint.x}
            y={insidePoint.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={INSIDE_GREY}
            fontSize="3.5"
            fontFamily="sans-serif"
          >
            {`Inside ${name}`}
          </text>
        ) : null}
        {showFullLabel ? (
          <text
            x={midX}
            y={midY}
            textAnchor="middle"
            fill={INSIDE_GREY}
            fontSize="4.5"
            fontFamily="sans-serif"
          >
            <tspan x={midX} dy="-3">
              {name}
            </tspan>
            <tspan x={midX} dy="6">
              {tileRow != null && tileCol != null
                ? `Row ${tileRow + 1}, Col ${tileCol + 1} — Color entire area`
                : "Color entire area"}
            </tspan>
          </text>
        ) : null}
        {overlap > 0 && tileNeighbors?.left ? (
          <line
            x1={clipLeftMm + overlap}
            y1={clipTopMm}
            x2={clipLeftMm + overlap}
            y2={clipBottom}
            stroke={INSIDE_GREY}
            strokeWidth={0.25}
            strokeDasharray="2 2"
          />
        ) : null}
        {overlap > 0 && tileNeighbors?.right ? (
          <line
            x1={clipRight - overlap}
            y1={clipTopMm}
            x2={clipRight - overlap}
            y2={clipBottom}
            stroke={INSIDE_GREY}
            strokeWidth={0.25}
            strokeDasharray="2 2"
          />
        ) : null}
        {overlap > 0 && tileNeighbors?.top ? (
          <line
            x1={clipLeftMm}
            y1={clipTopMm + overlap}
            x2={clipRight}
            y2={clipTopMm + overlap}
            stroke={INSIDE_GREY}
            strokeWidth={0.25}
            strokeDasharray="2 2"
          />
        ) : null}
        {overlap > 0 && tileNeighbors?.bottom ? (
          <line
            x1={clipLeftMm}
            y1={clipBottom - overlap}
            x2={clipRight}
            y2={clipBottom - overlap}
            stroke={INSIDE_GREY}
            strokeWidth={0.25}
            strokeDasharray="2 2"
          />
        ) : null}
        {tileNeighbors?.top ? (
          <text
            x={midX}
            y={clipTopMm + 4}
            textAnchor="middle"
            fill={INSIDE_GREY}
            fontSize="2.4"
            fontFamily="sans-serif"
          >
            {`↑ ${tileNeighbors.top}`}
          </text>
        ) : null}
        {tileNeighbors?.bottom ? (
          <text
            x={midX}
            y={clipBottom - 2}
            textAnchor="middle"
            fill={INSIDE_GREY}
            fontSize="2.4"
            fontFamily="sans-serif"
          >
            {`↓ ${tileNeighbors.bottom}`}
          </text>
        ) : null}
        {tileNeighbors?.left ? (
          <text
            x={clipLeftMm + 2}
            y={midY}
            textAnchor="start"
            dominantBaseline="middle"
            fill={INSIDE_GREY}
            fontSize="2.4"
            fontFamily="sans-serif"
          >
            {`← ${tileNeighbors.left}`}
          </text>
        ) : null}
        {tileNeighbors?.right ? (
          <text
            x={clipRight - 2}
            y={midY}
            textAnchor="end"
            dominantBaseline="middle"
            fill={INSIDE_GREY}
            fontSize="2.4"
            fontFamily="sans-serif"
          >
            {`→ ${tileNeighbors.right}`}
          </text>
        ) : null}
      </g>
    </svg>
  )
}
