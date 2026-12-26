import { useId } from "react"

import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import {
  SPACE_VIEW_SUN_LEFT_ANGLE_DEG,
  earthShadowBitePath,
  moonShadowPath,
  type MoonHemisphere,
} from "@/lib/solar-system/moon/moon-phase-model"
import { cn } from "@/lib/utils"

export type MoonDiskLighting = "earth-view" | "space" | "shadow-bite" | "full"

export function MoonDisk({
  sizePx,
  phaseAngleDeg = 0,
  lighting = "earth-view",
  hemisphere = "north",
  className,
  title,
  dragDisk = false,
}: {
  sizePx: number
  phaseAngleDeg?: number
  lighting?: MoonDiskLighting
  hemisphere?: MoonHemisphere
  className?: string
  title?: string
  dragDisk?: boolean
}) {
  const reactId = useId().replace(/:/g, "")
  const clipId = `moon-disk-clip-${reactId}`
  const radius = sizePx / 2
  const shadowAngle =
    lighting === "space" ? SPACE_VIEW_SUN_LEFT_ANGLE_DEG : phaseAngleDeg
  const rotateSouthern = hemisphere === "south" && lighting !== "space"
  const shadowPath =
    lighting === "full"
      ? ""
      : lighting === "shadow-bite"
        ? earthShadowBitePath(radius, radius, radius)
        : moonShadowPath(radius, radius, radius, shadowAngle, "north")

  return (
    <div
      className={cn("relative shrink-0", className)}
      data-moon-drag-disk={dragDisk ? "" : undefined}
      style={{
        width: sizePx,
        height: sizePx,
        transform: rotateSouthern ? "rotate(180deg)" : undefined,
      }}
      title={title}
    >
      <img
        src={bodyDiskSrc("Moon", "moon")}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full rounded-full"
      />
      {shadowPath ? (
        <svg
          viewBox={`0 0 ${sizePx} ${sizePx}`}
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden
        >
          <defs>
            <clipPath id={clipId}>
              <circle cx={radius} cy={radius} r={radius} />
            </clipPath>
          </defs>
          <path
            d={shadowPath}
            fill="rgba(2, 6, 23, 0.88)"
            clipPath={`url(#${clipId})`}
          />
        </svg>
      ) : null}
      <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/25" />
    </div>
  )
}
