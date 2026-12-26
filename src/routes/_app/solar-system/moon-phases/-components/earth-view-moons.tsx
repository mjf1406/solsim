import type { MoonSkyView } from "@/lib/solar-system/moon/moon-phase-model"
import {
  hemispheresForSkyView,
  moonHemisphereLongLabel,
} from "@/lib/solar-system/moon/moon-sky-view"

import { MoonDisk } from "./moon-disk"

export function EarthViewMoons({
  sizePx,
  phaseAngleDeg,
  skyView,
  showLabel = true,
  layout = "row",
  title,
}: {
  sizePx: number
  phaseAngleDeg: number
  skyView: MoonSkyView
  showLabel?: boolean
  layout?: "row" | "column"
  title?: string
}) {
  const hemispheres = hemispheresForSkyView(skyView)
  const pair = hemispheres.length > 1
  const diskSize = pair ? Math.max(16, Math.round(sizePx * 0.72)) : sizePx
  const compactLabel = diskSize < 40

  return (
    <div
      className={
        pair && layout === "column"
          ? "flex flex-col items-center gap-1.5"
          : pair
            ? "flex items-start justify-center gap-1.5"
            : "flex flex-col items-center gap-0.5"
      }
    >
      {hemispheres.map((hemisphere) => (
        <div key={hemisphere} className="flex flex-col items-center gap-0.5">
          <MoonDisk
            sizePx={diskSize}
            phaseAngleDeg={phaseAngleDeg}
            lighting="earth-view"
            hemisphere={hemisphere}
            title={
              title
                ? `${title}, ${moonHemisphereLongLabel(hemisphere)}`
                : moonHemisphereLongLabel(hemisphere)
            }
          />
          {showLabel ? (
            <span
              className={
                compactLabel
                  ? "text-center text-[8px] leading-tight font-medium whitespace-nowrap text-white/75"
                  : "text-center text-[10px] leading-tight font-medium whitespace-nowrap text-white/75"
              }
            >
              {moonHemisphereLongLabel(hemisphere)}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  )
}
