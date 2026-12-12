import type { ReactNode } from "react"

import {
  useDistanceCameraKm,
  type DistanceCameraKmStore,
} from "@/lib/solar-system/distance/distance-camera-km"
import { distancePlaceAtKm } from "@/lib/solar-system/distance-regions"
import {
  DISTANCE_UNIT_LABELS,
  DISTANCE_UNITS,
  formatDistance,
  type DistanceUnit,
  type DistanceUnitOrAll,
} from "@/lib/solar-system/distance/distance-units"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

const SELECT_ALL = "all"

function Dot() {
  return (
    <span className="shrink-0 text-xs text-muted-foreground" aria-hidden>
      ·
    </span>
  )
}

function ZoneAndSubject({
  zone,
  subject,
}: {
  zone: string
  subject: string | null
}) {
  return (
    <>
      <PlaceName label={zone} />
      {subject ? (
        <>
          <Dot />
          <PlaceName label={subject} />
        </>
      ) : null}
    </>
  )
}

function PlaceName({ label }: { label: string }) {
  return (
    <span
      className="max-w-[12rem] min-w-0 shrink truncate text-xs font-medium text-foreground"
      title={label}
    >
      {label}
    </span>
  )
}

export function DistanceTraveledReadout({
  cameraKmStore,
  pxPerKmDistance,
  unit,
  onUnitChange,
  trailingControl,
  disableUnitSelect = false,
  pinnedKm = null,
  pinnedName = null,
}: {
  cameraKmStore: DistanceCameraKmStore
  /** Distance scale: CSS pixels per km (same as DistanceCanvas `pxPerKmDistance`). */
  pxPerKmDistance: number
  unit: DistanceUnitOrAll
  onUnitChange: (unit: DistanceUnitOrAll) => void
  /** Rendered just before the unit select (e.g. light-speed multiplier). */
  trailingControl?: ReactNode
  /** When true, unit dropdown is disabled (e.g. light-speed mode locks to light time). */
  disableUnitSelect?: boolean
  /**
   * When set, the number is this distance from the Sun instead of the map center.
   * Used for the selected body.
   */
  pinnedKm?: number | null
  /** Selected body or region, shown beside the zone. */
  pinnedName?: string | null
}) {
  const cameraKm = useDistanceCameraKm(cameraKmStore)
  const pinned = pinnedKm != null && Number.isFinite(pinnedKm) && pinnedKm >= 0
  const km = pinned ? pinnedKm : cameraKm
  if (km == null || km < 0) return null

  const selectValue = unit === "all" ? SELECT_ALL : unit
  const isAll = unit === "all"
  const zone = distancePlaceAtKm(km).label
  const subject = pinnedName && pinnedName !== zone ? pinnedName : null
  const sourceLabel = pinned ? "selected" : "map center"

  const compactUnitSelect = (
    <Select
      value={selectValue}
      disabled={disableUnitSelect}
      onValueChange={(v) => {
        if (v === SELECT_ALL) {
          onUnitChange("all")
          return
        }
        if (DISTANCE_UNITS.includes(v as DistanceUnit)) {
          onUnitChange(v as DistanceUnit)
        }
      }}
    >
      <SelectTrigger
        size="sm"
        className="h-7 shrink-0 rounded-full px-2 text-xs"
      >
        <SelectValue aria-label="Distance unit" />
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {DISTANCE_UNITS.map((u) => (
          <SelectItem key={u} value={u}>
            {DISTANCE_UNIT_LABELS[u]}
          </SelectItem>
        ))}
        <SelectItem value={SELECT_ALL}>All</SelectItem>
      </SelectContent>
    </Select>
  )

  return (
    <div
      className={cn(
        "pointer-events-auto border border-border/60 bg-background/90 shadow-lg backdrop-blur-md",
        isAll
          ? "flex w-full max-w-lg flex-col gap-2 rounded-xl px-3 py-2 sm:max-w-xl"
          : trailingControl
            ? "flex w-fit max-w-full flex-col gap-1.5 rounded-2xl px-3 py-2"
            : "flex max-w-[min(100%,48rem)] flex-nowrap items-center gap-x-2 rounded-full px-3 py-1.5 sm:gap-x-3"
      )}
    >
      {isAll ? (
        <>
          <p
            className="truncate text-xs leading-tight font-medium text-foreground"
            title={subject ? `${zone} · ${subject}` : zone}
          >
            {subject ? `${zone} · ${subject}` : zone}
          </p>
          <p className="text-[11px] leading-tight text-foreground">
            <span className="font-semibold">From Sun</span>
            <span className="font-normal text-muted-foreground">
              {" "}
              · {sourceLabel}
            </span>
          </p>

          <ul className="grid w-full grid-cols-1 gap-x-6 gap-y-0.5 border-t border-border/50 pt-2 sm:grid-cols-2">
            {DISTANCE_UNITS.map((u) => (
              <li
                key={u}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 text-[11px] leading-tight"
              >
                <span className="min-w-0 text-end font-jetbrains-mono text-[12px] tracking-tight text-foreground tabular-nums">
                  {formatDistance(km, u, pxPerKmDistance, {
                    omitUnitSuffix: true,
                  })}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {DISTANCE_UNIT_LABELS[u]}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/40 pt-2">
            {trailingControl}
            <Select
              value={selectValue}
              disabled={disableUnitSelect}
              onValueChange={(v) => {
                if (v === SELECT_ALL) {
                  onUnitChange("all")
                  return
                }
                if (DISTANCE_UNITS.includes(v as DistanceUnit)) {
                  onUnitChange(v as DistanceUnit)
                }
              }}
            >
              <SelectTrigger
                size="sm"
                className="h-7 min-w-[6.5rem] shrink-0 rounded-full px-2.5 text-[11px]"
              >
                <SelectValue aria-label="Distance unit" />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                {DISTANCE_UNITS.map((u) => (
                  <SelectItem key={u} value={u}>
                    {DISTANCE_UNIT_LABELS[u]}
                  </SelectItem>
                ))}
                <SelectItem value={SELECT_ALL}>All</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      ) : trailingControl ? (
        <>
          <div className="flex items-center gap-x-2">
            <ZoneAndSubject zone={zone} subject={subject} />
            <Dot />
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              From Sun:
            </span>
            <span className="inline-block w-[28ch] shrink-0 overflow-hidden text-right font-jetbrains-mono text-xs whitespace-nowrap text-foreground tabular-nums">
              {formatDistance(km, "ltime", pxPerKmDistance)}
            </span>
            <div className="shrink-0 border-l border-border/50 pl-2">
              {compactUnitSelect}
            </div>
          </div>
          <div className="flex max-w-full items-center border-t border-border/50 pt-1.5">
            {trailingControl}
          </div>
        </>
      ) : (
        <>
          <ZoneAndSubject zone={zone} subject={subject} />
          <Dot />
          <span className="shrink-0 text-xs font-medium text-muted-foreground">
            From Sun:
          </span>
          {unit === "ltime" ? (
            <span className="inline-block w-[28ch] shrink-0 overflow-hidden text-right font-jetbrains-mono text-xs whitespace-nowrap text-foreground tabular-nums">
              {formatDistance(km, unit, pxPerKmDistance)}
            </span>
          ) : (
            <div className="min-w-0 flex-1 basis-0 text-xs text-foreground">
              <span className="inline-block max-w-full truncate font-jetbrains-mono tabular-nums">
                {formatDistance(km, unit, pxPerKmDistance)}
              </span>
            </div>
          )}
          {compactUnitSelect}
        </>
      )}
    </div>
  )
}
