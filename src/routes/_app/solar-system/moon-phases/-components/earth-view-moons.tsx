import type { MoonSkyView } from "@/lib/solar-system/moon/moon-phase-model"
import {
  hemispheresForSkyView,
  moonHemisphereCaption,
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
  labelPx,
  shortLabels = false,
  markDragDisks = false,
}: {
  sizePx: number
  phaseAngleDeg: number
  skyView: MoonSkyView
  showLabel?: boolean
  layout?: "row" | "column"
  title?: string
  labelPx?: number
  shortLabels?: boolean
  markDragDisks?: boolean
}) {
  const hemispheres = hemispheresForSkyView(skyView)
  const pair = hemispheres.length > 1
  const labelSize =
    labelPx ?? Math.max(11, Math.min(16, Math.round(sizePx * 0.22)))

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
            sizePx={sizePx}
            phaseAngleDeg={phaseAngleDeg}
            lighting="earth-view"
            hemisphere={hemisphere}
            dragDisk={markDragDisks}
            title={
              title
                ? `${title}, ${moonHemisphereLongLabel(hemisphere)}`
                : moonHemisphereLongLabel(hemisphere)
            }
          />
          {showLabel ? (
            <span
              className="text-center leading-tight font-medium text-white/75"
              style={{
                fontSize: labelSize,
                maxWidth: shortLabels ? undefined : sizePx + 8,
              }}
            >
              {moonHemisphereCaption(hemisphere, shortLabels)}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  )
}
