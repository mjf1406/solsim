import { useMemo } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { useDistanceGutterWidthPx } from "@/hooks/use-distance-scale"
import { useSidebarHorizontalInsetPx } from "@/hooks/use-sidebar-horizontal-inset-px"
import { filterSizeCanvasBodiesForDisplay } from "@/lib/solar-system/body-type-display"
import type { SizeBodyDisplayFilter } from "@/lib/solar-system/body-type-display"
import {
  useDistanceCameraKm,
  type DistanceCameraKmStore,
} from "@/lib/solar-system/distance/distance-camera-km"
import {
  bodyWorldKm,
  parentKmByCatalogId,
} from "@/lib/solar-system/distance/distance-measure"
import {
  neighborCardCoversBody,
  pickDistanceNeighbors,
  pickOffScreenNeighbors,
  screenKmSpan,
  type DistanceNeighborStop,
} from "@/lib/solar-system/distance/distance-neighbors"
import {
  formatDistance,
  type DistanceUnit,
  type DistanceUnitOrAll,
} from "@/lib/solar-system/distance/distance-units"
import { cn } from "@/lib/utils"

import type { DistanceBody } from "../-data"

function displayUnit(unit: DistanceUnitOrAll): DistanceUnit {
  return unit === "all" ? "au" : unit
}

export function DistanceNeighborArrows({
  distanceBodies,
  bodyDisplayFilter,
  pxPerKmSize,
  pxPerKmDistance,
  cameraKmStore,
  unit,
  selectedBodyId,
  onJump,
}: {
  distanceBodies: DistanceBody[]
  bodyDisplayFilter: SizeBodyDisplayFilter
  pxPerKmSize: number
  pxPerKmDistance: number
  cameraKmStore: DistanceCameraKmStore
  unit: DistanceUnitOrAll
  /** When set, arrows are the bodies on either side of this one. */
  selectedBodyId: string | null
  /** Scrolls the map to this body. The distance readout counts during the move. */
  onJump: (canvasId: string) => void
}) {
  const insets = useSidebarHorizontalInsetPx()
  const gutterWidthPx = useDistanceGutterWidthPx()
  const centerKm = useDistanceCameraKm(cameraKmStore)
  const unitForLabel = displayUnit(unit)

  const stops = useMemo(() => {
    const parents = parentKmByCatalogId(distanceBodies)
    const visible = filterSizeCanvasBodiesForDisplay(
      distanceBodies,
      bodyDisplayFilter,
      Math.max(pxPerKmSize, Number.EPSILON),
      0
    ) as DistanceBody[]
    const out: DistanceNeighborStop[] = []
    for (const body of visible) {
      const km = bodyWorldKm(body, parents)
      if (km == null) continue
      out.push({ canvasId: body.canvasId, name: body.row.name, km })
    }
    return out
  }, [bodyDisplayFilter, distanceBodies, pxPerKmSize])

  if (centerKm == null || centerKm < 0) return null

  const selected = selectedBodyId
    ? (stops.find((stop) => stop.canvasId === selectedBodyId) ?? null)
    : null
  const screen = screenKmSpan(centerKm, gutterWidthPx, pxPerKmDistance)
  const pair = selected
    ? pickDistanceNeighbors(stops, selected.km, selected.canvasId)
    : screen
      ? pickOffScreenNeighbors(stops, screen.leftKm, screen.rightKm)
      : { previous: null, next: null }
  const previousFromKm = selected ? selected.km : (screen?.leftKm ?? centerKm)
  const nextFromKm = selected ? selected.km : (screen?.rightKm ?? centerKm)
  const raisePrevious = neighborCardCoversBody(
    stops,
    centerKm,
    gutterWidthPx,
    pxPerKmDistance,
    "previous"
  )
  const raiseNext = neighborCardCoversBody(
    stops,
    centerKm,
    gutterWidthPx,
    pxPerKmDistance,
    "next"
  )

  return (
    <>
      {pair.previous ? (
        <NeighborArrow
          side="previous"
          stop={pair.previous}
          fromKm={previousFromKm}
          unit={unitForLabel}
          pxPerKmDistance={pxPerKmDistance}
          insetPx={insets.left}
          raised={raisePrevious}
          onJump={onJump}
        />
      ) : null}
      {pair.next ? (
        <NeighborArrow
          side="next"
          stop={pair.next}
          fromKm={nextFromKm}
          unit={unitForLabel}
          pxPerKmDistance={pxPerKmDistance}
          insetPx={insets.right}
          raised={raiseNext}
          onJump={onJump}
        />
      ) : null}
    </>
  )
}

function NeighborArrow({
  side,
  stop,
  fromKm,
  unit,
  pxPerKmDistance,
  insetPx,
  raised,
  onJump,
}: {
  side: "previous" | "next"
  stop: DistanceNeighborStop
  fromKm: number
  unit: DistanceUnit
  pxPerKmDistance: number
  insetPx: number
  /** Sit under the header so the card does not cover a world. */
  raised: boolean
  onJump: (canvasId: string) => void
}) {
  const awayKm = Math.abs(stop.km - fromKm)
  const distanceLabel = formatDistance(awayKm, unit, pxPerKmDistance)
  const towardSun = side === "previous"
  const label = towardSun
    ? `Scroll to ${stop.name}, ${distanceLabel} closer to the Sun`
    : `Scroll to ${stop.name}, ${distanceLabel} farther from the Sun`

  return (
    <div
      className={cn(
        "pointer-events-none fixed z-[24]",
        raised
          ? "top-[calc(var(--app-header-h)+0.75rem)]"
          : "top-1/2 -translate-y-1/2",
        towardSun ? "pl-3" : "pr-3"
      )}
      style={towardSun ? { left: insetPx } : { right: insetPx }}
    >
      <button
        type="button"
        className={cn(
          "pointer-events-auto flex max-w-[14rem] items-center gap-2 rounded-2xl border border-border/60 bg-background/80 px-3 py-2 text-left shadow-lg backdrop-blur-md",
          "transition-colors hover:border-sky-300/70 hover:text-sky-300",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          !towardSun && "ml-auto flex-row-reverse text-right"
        )}
        aria-label={label}
        onClick={() => onJump(stop.canvasId)}
      >
        {towardSun ? (
          <ChevronLeft aria-hidden className="size-5 shrink-0" />
        ) : (
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        )}
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">
            {stop.name}
          </span>
          <span className="block truncate font-jetbrains-mono text-xs tabular-nums">
            {distanceLabel}
          </span>
        </span>
      </button>
    </div>
  )
}
