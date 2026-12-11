import { useRef, type PointerEvent as ReactPointerEvent } from "react"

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

function percent(km: number): string {
  return `${minimapTFromKm(km, MAX_KM, KM_PER_AU) * 100}%`
}

export function DistanceMinimapScrubber({
  cameraKmStore,
  markerKm,
  onSeek,
}: {
  cameraKmStore: DistanceCameraKmStore
  /** Distances to mark, in km from the Sun. */
  markerKm: number[]
  onSeek: (km: number) => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const centerKm = useDistanceCameraKm(cameraKmStore)

  const seekFromClientX = (clientX: number) => {
    const track = trackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    if (!(rect.width > 0)) return
    const t = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    onSeek(kmFromMinimapT(t, MAX_KM, KM_PER_AU))
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    seekFromClientX(event.clientX)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    seekFromClientX(event.clientX)
  }

  const thumbT =
    centerKm == null ? 0 : minimapTFromKm(centerKm, MAX_KM, KM_PER_AU)

  return (
    <div className="pointer-events-auto w-full max-w-lg rounded-full border border-border/60 bg-background/90 px-3 py-2 shadow-lg backdrop-blur-md sm:max-w-xl">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Map position from the Sun to the Oort Cloud"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(thumbT * 100)}
        aria-valuetext={`${Math.round(thumbT * 100)} percent of the way to the Oort Cloud`}
        className="relative h-4 cursor-pointer"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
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
        {markerKm.map((km, index) => (
          <span
            key={`${km}-${index}`}
            className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80"
            style={{ left: percent(km) }}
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
