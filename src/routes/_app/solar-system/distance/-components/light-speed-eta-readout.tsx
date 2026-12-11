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
import type { TravelAutoPauseStop } from "@/lib/solar-system/distance/travel-auto-pause"

import type { DistanceBody } from "../-data"

type EtaTarget = {
  canvasId: string
  name: string
  distanceFromSunKm: number
}

export function LightSpeedEtaReadout({
  distanceBodies,
  bodyDisplayFilter,
  pxPerKmSize,
  centerKmFromSun,
  presetId,
  onSelectBody,
  autoPauseStops = [],
}: {
  distanceBodies: DistanceBody[]
  bodyDisplayFilter: SizeBodyDisplayFilter
  pxPerKmSize: number
  centerKmFromSun: number | null
  presetId: string
  /** Selects the ETA target body so the left sidebar shows its details. */
  onSelectBody: (canvasId: string) => void
  /** When set, the countdown uses the next auto-pause stop instead of the next visible body. */
  autoPauseStops?: readonly TravelAutoPauseStop[]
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

  const next = useMemo((): EtaTarget | null => {
    if (centerKmFromSun == null) return null
    if (autoPauseStops.length > 0) {
      const stop = autoPauseStops.find(
        (item) => item.worldKm > centerKmFromSun + 1
      )
      return stop
        ? {
            canvasId: stop.canvasId,
            name: stop.name,
            distanceFromSunKm: stop.worldKm,
          }
        : null
    }
    const body =
      targets.find(
        (target) => target.distanceFromSunKm > centerKmFromSun + 1
      ) ?? null
    if (!body) return null
    return {
      canvasId: body.canvasId,
      name: body.row.name,
      distanceFromSunKm: body.distanceFromSunKm,
    }
  }, [autoPauseStops, targets, centerKmFromSun])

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
          aria-label={`Select ${next.name} in the sidebar`}
        >
          until {next.name}
        </button>
      </div>
    </div>
  )
}
