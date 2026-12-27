import { Button } from "@/components/ui/button"

/** Multipliers on the default month play rate. 1 is the current speed. */
export const MOON_PLAY_SPEEDS = [0.1, 0.25, 0.5, 1, 2] as const

export type MoonPlaySpeed = (typeof MOON_PLAY_SPEEDS)[number]

export const DEFAULT_MOON_PLAY_SPEED: MoonPlaySpeed = 1

function speedLabel(speed: MoonPlaySpeed): string {
  return `${speed}×`
}

export function MoonPlaySpeedToggle({
  speed,
  onSpeedChange,
}: {
  speed: MoonPlaySpeed
  onSpeedChange: (speed: MoonPlaySpeed) => void
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-1"
      role="group"
      aria-label="Playback speed"
    >
      {MOON_PLAY_SPEEDS.map((item) => (
        <Button
          key={item}
          type="button"
          size="xs"
          variant={speed === item ? "default" : "outline"}
          aria-pressed={speed === item}
          aria-label={`${speedLabel(item)} speed`}
          onClick={() => onSpeedChange(item)}
        >
          {speedLabel(item)}
        </Button>
      ))}
    </div>
  )
}
