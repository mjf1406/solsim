import { useMemo, useState } from "react"
import { Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSidebarHorizontalInsetPx } from "@/hooks/use-sidebar-horizontal-inset-px"
import {
  filterSizeCanvasBodiesForDisplay,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import {
  DISTANCE_UNIT_LABELS,
  DISTANCE_UNITS,
  formatDistance,
  formatDurationSeconds,
  formatLightTimeFromKm,
  type DistanceUnit,
  type DistanceUnitOrAll,
} from "@/lib/solar-system/distance/distance-units"
import {
  useDistanceCameraKm,
  type DistanceCameraKmStore,
} from "@/lib/solar-system/distance/distance-camera-km"
import { findTravelSpeedPreset } from "@/lib/solar-system/distance/light-speed"
import type { TravelAutoPauseStop } from "@/lib/solar-system/distance/travel-auto-pause"

import type { DistanceBody } from "../-data"

type EtaTarget = {
  canvasId: string
  name: string
  distanceFromSunKm: number
  kind: string
}

const ETA_TEXT_SCALES = [1, 1.5, 2, 3, 4] as const
const ETA_TEXT_SCALE_KEY = "solsim.distance.etaTextScale"
const ETA_DISTANCE_UNIT_KEY = "solsim.distance.etaDistanceUnit"
const SELECT_ALL = "all"

function readEtaDistanceUnit(): DistanceUnitOrAll {
  if (typeof window === "undefined") return "au"
  try {
    const raw = window.localStorage.getItem(ETA_DISTANCE_UNIT_KEY)
    if (raw === SELECT_ALL) return "all"
    if (raw != null && DISTANCE_UNITS.includes(raw as DistanceUnit)) {
      return raw as DistanceUnit
    }
  } catch {
    /* localStorage unavailable */
  }
  return "au"
}

function writeEtaDistanceUnit(unit: DistanceUnitOrAll): void {
  try {
    window.localStorage.setItem(ETA_DISTANCE_UNIT_KEY, unit)
  } catch {
    /* localStorage unavailable; in-memory only */
  }
}

function readEtaTextScale(): number {
  if (typeof window === "undefined") return 1
  try {
    const raw = Number(window.localStorage.getItem(ETA_TEXT_SCALE_KEY))
    return (ETA_TEXT_SCALES as readonly number[]).includes(raw) ? raw : 1
  } catch {
    return 1
  }
}

function writeEtaTextScale(scale: number): void {
  try {
    window.localStorage.setItem(ETA_TEXT_SCALE_KEY, String(scale))
  } catch {
    /* localStorage unavailable; in-memory only */
  }
}

function DistanceFromSunBlock({
  km,
  pxPerKmDistance,
  unit,
  onUnitChange,
}: {
  km: number
  pxPerKmDistance: number
  unit: DistanceUnitOrAll
  onUnitChange: (unit: DistanceUnitOrAll) => void
}) {
  const selectValue = unit === "all" ? SELECT_ALL : unit

  return (
    <div>
      <div className="flex items-center justify-end gap-2">
        <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
          distance from Sun
        </p>
        <Select
          value={selectValue}
          onValueChange={(value) => {
            if (value === SELECT_ALL) {
              onUnitChange("all")
              return
            }
            if (DISTANCE_UNITS.includes(value as DistanceUnit)) {
              onUnitChange(value as DistanceUnit)
            }
          }}
        >
          <SelectTrigger
            size="sm"
            className="h-7 w-fit shrink-0 rounded-full px-2 text-xs"
          >
            <SelectValue aria-label="Distance unit" />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            {DISTANCE_UNITS.map((item) => (
              <SelectItem key={item} value={item}>
                {DISTANCE_UNIT_LABELS[item]}
              </SelectItem>
            ))}
            <SelectItem value={SELECT_ALL}>All</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {unit === "all" ? (
        <ul className="mt-1 space-y-0.5">
          {DISTANCE_UNITS.map((item) => (
            <li
              key={item}
              className="font-jetbrains-mono text-xs leading-tight text-foreground tabular-nums"
            >
              {formatDistance(km, item, pxPerKmDistance)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-jetbrains-mono text-base leading-tight text-foreground tabular-nums sm:text-lg">
          {formatDistance(km, unit, pxPerKmDistance)}
        </p>
      )}
    </div>
  )
}

export function LightSpeedEtaReadout({
  distanceBodies,
  bodyDisplayFilter,
  pxPerKmSize,
  pxPerKmDistance,
  cameraKmStore,
  presetId,
  onSelectBody,
  autoPauseStops = [],
  pausedStopId = null,
}: {
  distanceBodies: DistanceBody[]
  bodyDisplayFilter: SizeBodyDisplayFilter
  pxPerKmSize: number
  /** CSS pixels per km, for the px distance unit. */
  pxPerKmDistance: number
  cameraKmStore: DistanceCameraKmStore
  presetId: string
  /** Selects the ETA target body so the left sidebar shows its details. */
  onSelectBody: (canvasId: string) => void
  /**
   * When a stop is still ahead, the countdown uses it.
   * If every stop is behind, the countdown falls back to the next visible body.
   */
  autoPauseStops?: readonly TravelAutoPauseStop[]
  /** Body the trip is already paused at. Its countdown is hidden. */
  pausedStopId?: string | null
}) {
  const insets = useSidebarHorizontalInsetPx()
  const centerKmFromSun = useDistanceCameraKm(cameraKmStore)
  const preset = findTravelSpeedPreset(presetId)
  const [textScale, setTextScale] = useState(readEtaTextScale)
  const [distanceUnit, setDistanceUnit] = useState(readEtaDistanceUnit)
  const scaleIndex = ETA_TEXT_SCALES.indexOf(
    textScale as (typeof ETA_TEXT_SCALES)[number]
  )
  const resolvedIndex = scaleIndex === -1 ? 0 : scaleIndex

  const setScaleIndex = (nextIndex: number) => {
    const next = ETA_TEXT_SCALES[nextIndex]
    if (next == null) return
    setTextScale(next)
    writeEtaTextScale(next)
  }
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
        (item) =>
          item.canvasId !== pausedStopId && item.worldKm > centerKmFromSun + 1
      )
      if (stop) {
        return {
          canvasId: stop.canvasId,
          name: stop.name,
          distanceFromSunKm: stop.worldKm,
          kind: stop.kind,
        }
      }
    }
    const body =
      targets.find(
        (target) =>
          target.canvasId !== pausedStopId &&
          target.distanceFromSunKm > centerKmFromSun + 1
      ) ?? null
    if (!body) return null
    return {
      canvasId: body.canvasId,
      name: body.row.name,
      distanceFromSunKm: body.distanceFromSunKm,
      kind: body.kind,
    }
  }, [autoPauseStops, pausedStopId, targets, centerKmFromSun])

  if (centerKmFromSun == null || centerKmFromSun < 0) return null

  const kmFromSun = centerKmFromSun
  const remainingKm = next == null ? 0 : next.distanceFromSunKm - kmFromSun
  const totalLightFromSun = formatLightTimeFromKm(kmFromSun)
  const lightTravelTime = formatLightTimeFromKm(remainingKm)
  const kmPerSecond = Math.max(preset.kmPerSecond, Number.EPSILON)
  const realTimeEta = formatDurationSeconds(remainingKm / kmPerSecond)
  const atLight = preset.id === "c1"

  return (
    <div
      className="pointer-events-none fixed top-1/2 z-[24] -translate-y-1/2 pr-3"
      style={{ right: insets.right }}
    >
      <div style={{ zoom: ETA_TEXT_SCALES[resolvedIndex] }}>
        <div className="pointer-events-auto rounded-2xl border border-border/60 bg-background/80 px-3 py-2 text-right shadow-lg backdrop-blur-md">
          <div className="mb-1 flex justify-end gap-1">
            <Button
              type="button"
              size="icon-xs"
              variant="secondary"
              className="rounded-full"
              aria-label="Smaller travel stats"
              disabled={resolvedIndex === 0}
              onClick={() => setScaleIndex(resolvedIndex - 1)}
            >
              <Minus />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="secondary"
              className="rounded-full"
              aria-label="Larger travel stats"
              disabled={resolvedIndex === ETA_TEXT_SCALES.length - 1}
              onClick={() => setScaleIndex(resolvedIndex + 1)}
            >
              <Plus />
            </Button>
          </div>
          <DistanceFromSunBlock
            km={kmFromSun}
            pxPerKmDistance={pxPerKmDistance}
            unit={distanceUnit}
            onUnitChange={(unit) => {
              setDistanceUnit(unit)
              writeEtaDistanceUnit(unit)
            }}
          />
          <div className="my-2 border-b border-border/50" aria-hidden />
          <p className="font-jetbrains-mono text-base leading-tight text-foreground tabular-nums sm:text-lg">
            {totalLightFromSun}
          </p>
          <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
            total light travel from Sun
          </p>
          {next != null && remainingKm > 0 ? (
            <>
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
              {next.kind === "story" ? (
                <p className="mt-2 text-end text-[11px] tracking-wide text-muted-foreground uppercase">
                  until next story note
                </p>
              ) : (
                <button
                  type="button"
                  className="mt-2 w-full rounded-md text-end text-[11px] tracking-wide text-muted-foreground uppercase transition-colors hover:text-sky-400 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  onClick={() => onSelectBody(next.canvasId)}
                  aria-label={`Select ${next.name} in the sidebar`}
                >
                  until {next.name}
                </button>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
