import { Pause, Play } from "lucide-react"

import { BodySymbolBarTrack } from "@/components/solar-system/body-symbol-bar-shell"
import { Button } from "@/components/ui/button"
import {
  SYSTEM_TIME_SPEED_PRESETS,
  type SystemTimeSpeedPreset,
} from "@/lib/solar-system/systems/system-time"

export function DayLengthTimeBar({
  paused,
  speedIndex,
  onPausedChange,
  onSpeedIndexChange,
  onLineup,
}: {
  paused: boolean
  speedIndex: number
  onPausedChange: (paused: boolean) => void
  onSpeedIndexChange: (index: number) => void
  onLineup: () => void
}) {
  const preset: SystemTimeSpeedPreset =
    SYSTEM_TIME_SPEED_PRESETS[speedIndex] ?? SYSTEM_TIME_SPEED_PRESETS[0]!

  return (
    <BodySymbolBarTrack>
      <Button
        type="button"
        variant="default"
        size="icon-sm"
        aria-label={paused ? "Play" : "Pause"}
        aria-pressed={!paused}
        onClick={() => onPausedChange(!paused)}
      >
        {paused ? (
          <Play aria-hidden className="size-4" />
        ) : (
          <Pause aria-hidden className="size-4" />
        )}
      </Button>
      <div
        role="group"
        aria-label="Simulation speed"
        className="flex flex-wrap items-center justify-center gap-0.5"
      >
        {SYSTEM_TIME_SPEED_PRESETS.map((speed, index) => (
          <Button
            key={speed.key}
            type="button"
            variant={speedIndex === index ? "default" : "secondary"}
            size="sm"
            aria-pressed={speedIndex === index}
            onClick={() => onSpeedIndexChange(index)}
          >
            {speed.label}
          </Button>
        ))}
      </div>
      <Button type="button" variant="secondary" size="sm" onClick={onLineup}>
        Line up
      </Button>
      <span className="sr-only">Current speed {preset.label}</span>
    </BodySymbolBarTrack>
  )
}
