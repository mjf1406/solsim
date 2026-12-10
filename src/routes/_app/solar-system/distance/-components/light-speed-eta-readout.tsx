import { useMemo } from "react"

import { useSidebarHorizontalInsetPx } from "@/hooks/use-sidebar-horizontal-inset-px"
import {
  filterSizeCanvasBodiesForDisplay,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import {
  formatDurationSeconds,
  formatLightTimeFromKm,
} from "@/lib/solar-system/distance/distance-units"
import { findTravelSpeedPreset } from "@/lib/solar-system/distance/light-speed"

import type { DistanceBody } from "../-data"

export function LightSpeedEtaReadout({
  distanceBodies,
  bodyDisplayFilter,
  pxPerKmSize,
  centerKmFromSun,
  presetId,
  onSelectBody,
}: {
  distanceBodies: DistanceBody[]
  bodyDisplayFilter: SizeBodyDisplayFilter
  pxPerKmSize: number
  centerKmFromSun: number | null
  presetId: string
  /** Selects the ETA target body so the left sidebar shows its details. */
  onSelectBody: (canvasId: string) => void
}) {
  const insets = useSidebarHorizontalInsetPx()
  const preset = findTravelSpeedPreset(presetId)
  const targets = useMemo(() => {
    const filtered = filterSizeCanvasBodiesForDisplay(
      distanceBodies,
      bodyDisplayFilter,
      Math.max(pxPerKmSize, Number.EPSILON),
      0
    ) as DistanceBody[]
    return filtered
      .filter(
        (body) =>
          body.kind !== "star" &&
          body.kind !== "moon" &&
          Number.isFinite(body.distanceFromSunKm)
      )
      .sort((a, b) => a.distanceFromSunKm - b.distanceFromSunKm)
  }, [distanceBodies, bodyDisplayFilter, pxPerKmSize])

  const next = useMemo(() => {
    if (centerKmFromSun == null) return null
    return (
      targets.find(
        (target) => target.distanceFromSunKm > centerKmFromSun + 1
      ) ?? null
    )
  }, [targets, centerKmFromSun])

  if (next == null) return null

  const remainingKm = next.distanceFromSunKm - (centerKmFromSun ?? 0)
  if (!(remainingKm > 0)) return null

  const kmFromSun = Math.max(0, centerKmFromSun ?? 0)
  const totalLightFromSun = formatLightTimeFromKm(kmFromSun)
  const lightTravelTime = formatLightTimeFromKm(remainingKm)
  const kmPerSecond = Math.max(preset.kmPerSecond, Number.EPSILON)
  const realTimeEta = formatDurationSeconds(remainingKm / kmPerSecond)
  const atLight = preset.id === "c1"

  return (
    <div
      className="pointer-events-none fixed top-1/2 z-[24] -translate-y-1/2 pr-3"
      style={{ right: insets.right }}
      aria-live="polite"
    >
      <div className="pointer-events-auto rounded-2xl border border-border/60 bg-background/80 px-3 py-2 text-right shadow-lg backdrop-blur-md">
        <p className="font-jetbrains-mono text-base leading-tight text-foreground tabular-nums sm:text-lg">
          {totalLightFromSun}
        </p>
        <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
          total light travel from Sun
        </p>
        <div className="my-2 border-b border-border/50" aria-hidden />

        {atLight ? (
          <>
            <p className="font-jetbrains-mono text-base leading-tight text-foreground tabular-nums sm:text-lg">
              {lightTravelTime}
            </p>
            <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
              light travel & real time
            </p>
          </>
        ) : (
          <>
            <p className="font-jetbrains-mono text-base leading-tight text-foreground tabular-nums sm:text-lg">
              {lightTravelTime}
            </p>
            <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
              light travel left
            </p>
            <p className="mt-2 font-jetbrains-mono text-base leading-tight text-foreground tabular-nums sm:text-lg">
              {realTimeEta}
            </p>
            <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
              real time{" "}
              <span className="normal-case">({preset.shortLabel})</span>
            </p>
          </>
        )}
        <button
          type="button"
          className="mt-2 w-full rounded-md text-end text-[11px] tracking-wide text-muted-foreground uppercase transition-colors hover:text-sky-400 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={() => onSelectBody(next.canvasId)}
          aria-label={`Select ${next.row.name} in the sidebar`}
        >
          until {next.row.name}
        </button>
      </div>
    </div>
  )
}
