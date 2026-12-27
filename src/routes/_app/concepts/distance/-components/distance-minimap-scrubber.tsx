import { useState, useRef, type PointerEvent as ReactPointerEvent } from "react"

import {
  DISTANCE_REGIONS,
  OORT_CLOUD_REGION,
} from "@/lib/solar-system/distance-regions"
import {
  kmFromMinimapT,
  minimapTFromKm,
} from "@/lib/solar-system/distance/distance-camera"
import {
  useDistanceCameraKm,
  type DistanceCameraKmStore,
} from "@/lib/solar-system/distance/distance-camera-km"
import { KM_PER_AU } from "@/lib/solar-system/distance/distance-units"
import { cn } from "@/lib/utils"

const MAX_KM = OORT_CLOUD_REGION.outerKm

/** Names that get a word on the track. The rest stay dots. */
const LABELED_MINIMAP_NAMES = new Set([
  "Sun",
  "Earth",
  "Jupiter",
  "Saturn",
  "Neptune",
  "Oort Cloud",
])

export type DistanceMinimapMarker = {
  canvasId: string
  name: string
  shortLabel: string
  km: number
}

function percent(km: number): string {
  return `${minimapTFromKm(km, MAX_KM, KM_PER_AU) * 100}%`
}

/**
 * Milestone words that fit on the log track.
 * A label is dropped when it would sit on the one before it.
 */
export function selectMinimapLabels(
  markers: readonly DistanceMinimapMarker[],
  minGapT = 0.04
): DistanceMinimapMarker[] {
  const placed: DistanceMinimapMarker[] = []
  const candidates = markers
    .filter((marker) => LABELED_MINIMAP_NAMES.has(marker.name))
    .slice()
    .sort((a, b) => a.km - b.km)
  for (const marker of candidates) {
    const t = minimapTFromKm(marker.km, MAX_KM, KM_PER_AU)
    const crowded = placed.some(
      (other) =>
        Math.abs(minimapTFromKm(other.km, MAX_KM, KM_PER_AU) - t) < minGapT
    )
    if (crowded) continue
    placed.push(marker)
  }
  return placed
}

/** Marker closest to `km` on the log track, not in raw kilometers. */
export function nearestMinimapMarker(
  markers: readonly DistanceMinimapMarker[],
  km: number
): DistanceMinimapMarker | null {
  if (markers.length === 0 || !Number.isFinite(km)) return null
  const t = minimapTFromKm(km, MAX_KM, KM_PER_AU)
  let best: DistanceMinimapMarker | null = null
  let bestDist = Infinity
  for (const marker of markers) {
    const dist = Math.abs(minimapTFromKm(marker.km, MAX_KM, KM_PER_AU) - t)
    if (dist < bestDist) {
      bestDist = dist
      best = marker
    }
  }
  return best
}

export function DistanceMinimapScrubber({
  cameraKmStore,
  markers,
  onSeek,
}: {
  cameraKmStore: DistanceCameraKmStore
  markers: DistanceMinimapMarker[]
  onSeek: (km: number) => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const centerKm = useDistanceCameraKm(cameraKmStore)
  const [hoverKm, setHoverKm] = useState<number | null>(null)

  const seekFromClientX = (clientX: number) => {
    const track = trackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    if (!(rect.width > 0)) return
    const t = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    onSeek(kmFromMinimapT(t, MAX_KM, KM_PER_AU))
  }

  const kmFromClientX = (clientX: number): number | null => {
    const track = trackRef.current
    if (!track) return null
    const rect = track.getBoundingClientRect()
    if (!(rect.width > 0)) return null
    const t = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    return kmFromMinimapT(t, MAX_KM, KM_PER_AU)
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    seekFromClientX(event.clientX)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const km = kmFromClientX(event.clientX)
    if (km != null) setHoverKm(km)
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    seekFromClientX(event.clientX)
  }

  const thumbKm = centerKm == null ? 0 : centerKm
  const thumbT = minimapTFromKm(thumbKm, MAX_KM, KM_PER_AU)
  const labels = selectMinimapLabels(markers)
  const indicatorKm = hoverKm ?? thumbKm
  const indicator = nearestMinimapMarker(markers, indicatorKm)

  const stepMarker = (direction: 1 | -1) => {
    const sorted = markers.slice().sort((a, b) => a.km - b.km)
    const next =
      direction > 0
        ? sorted.find((marker) => marker.km > thumbKm + 1)
        : sorted
            .slice()
            .reverse()
            .find((marker) => marker.km < thumbKm - 1)
    if (next) onSeek(next.km)
  }

  return (
    <div className="pointer-events-auto w-full max-w-lg rounded-2xl border border-border/60 bg-background/90 px-3 py-2 shadow-lg backdrop-blur-md sm:max-w-xl">
      <p className="mb-1 truncate text-center text-[10px] font-medium text-muted-foreground">
        {indicator ? indicator.name : "From the Sun"}
      </p>
      <div className="relative mb-3 h-3">
        {labels.map((marker) => (
          <span
            key={marker.canvasId}
            className="absolute top-0 -translate-x-1/2 text-[9px] whitespace-nowrap text-foreground/80"
            style={{ left: percent(marker.km) }}
          >
            {marker.shortLabel}
          </span>
        ))}
      </div>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Map position from the Sun to the Oort Cloud"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(thumbT * 100)}
        aria-valuetext={
          indicator
            ? `${indicator.name}, ${Math.round(thumbT * 100)} percent of the way to the Oort Cloud`
            : `${Math.round(thumbT * 100)} percent of the way to the Oort Cloud`
        }
        className="relative h-4 cursor-pointer"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHoverKm(null)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
          event.preventDefault()
          event.stopPropagation()
          stepMarker(event.key === "ArrowRight" ? 1 : -1)
        }}
      >
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/15" />
        {DISTANCE_REGIONS.map((region) => (
          <div
            key={region.canvasId}
            className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-sky-300/30"
            style={{
              left: percent(region.innerKm),
              width: `max(2px, calc(${percent(region.outerKm)} - ${percent(region.innerKm)}))`,
            }}
          />
        ))}
        {markers.map((marker) => (
          <span
            key={`${marker.canvasId}-dot`}
            className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80"
            style={{ left: percent(marker.km) }}
          />
        ))}
        <span
          className={cn(
            "absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
            "border border-sky-200 bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.8)]"
          )}
          style={{ left: `${thumbT * 100}%` }}
        />
      </div>
    </div>
  )
}
