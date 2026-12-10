import { Pause, Play, Square, SunMedium } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  formatDistance,
  type DistanceUnit,
  type DistanceUnitOrAll,
} from "@/lib/solar-system/distance/distance-units"
import {
  findTravelSpeedPreset,
  TRAVEL_SPEED_PRESETS,
} from "@/lib/solar-system/distance/light-speed"

export function LightSpeedMultiplierControl({
  presetId,
  paused,
  onPresetIdChange,
  onPausedChange,
  onStartFromSun,
  onStop,
  distanceUnit,
  pxPerKmDistance,
}: {
  presetId: string
  paused: boolean
  onPresetIdChange: (id: string) => void
  onPausedChange: (paused: boolean) => void
  onStartFromSun: () => void
  onStop: () => void
  distanceUnit: DistanceUnitOrAll
  pxPerKmDistance: number
}) {
  const preset = findTravelSpeedPreset(presetId)
  const unitForSpeed: DistanceUnit =
    distanceUnit === "all" ? "ltime" : distanceUnit
  const speedLabel =
    unitForSpeed === "ltime"
      ? `${formatDistance(preset.kmPerSecond, "ltime")} / s`
      : `${formatDistance(preset.kmPerSecond, unitForSpeed, pxPerKmDistance)} / s`

  return (
    <div className="flex min-w-0 shrink-0 flex-row items-center gap-1.5">
      <Button
        type="button"
        size="icon"
        variant="secondary"
        className="size-7 rounded-full"
        aria-label={paused ? "Play travel" : "Pause travel"}
        aria-pressed={!paused}
        onClick={() => onPausedChange(!paused)}
      >
        {paused ? (
          <Play className="size-3.5" />
        ) : (
          <Pause className="size-3.5" />
        )}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="h-7 rounded-full px-2 text-xs"
        aria-label="Start travel from the Sun"
        onClick={onStartFromSun}
      >
        <SunMedium className="size-3.5" />
        From Sun
      </Button>
      <Select value={preset.id} onValueChange={onPresetIdChange}>
        <SelectTrigger
          size="sm"
          className="h-7 w-[7.5rem] shrink-0 rounded-full px-2 text-xs"
          aria-label="Travel speed"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="end">
          {TRAVEL_SPEED_PRESETS.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.shortLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="text-[11px] leading-none whitespace-nowrap text-muted-foreground">
        {speedLabel}
      </span>
      <Button
        type="button"
        size="icon"
        variant="secondary"
        className="size-7 rounded-full"
        aria-label="Stop travel"
        onClick={onStop}
      >
        <Square className="size-3.5" />
      </Button>
    </div>
  )
}
