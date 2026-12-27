import { Button } from "@/components/ui/button"

/** Multipliers on the default year play rate. 1 is the current speed. */
export const SEASONS_PLAY_SPEEDS = [0.1, 0.25, 0.5, 1, 2] as const

export type SeasonsPlaySpeed = (typeof SEASONS_PLAY_SPEEDS)[number]

export const DEFAULT_SEASONS_PLAY_SPEED: SeasonsPlaySpeed = 1

function speedLabel(speed: SeasonsPlaySpeed): string {
  return `${speed}×`
}

export function SeasonsPlaySpeedToggle({
  speed,
  onSpeedChange,
}: {
  speed: SeasonsPlaySpeed
  onSpeedChange: (speed: SeasonsPlaySpeed) => void
}) {
  return (
    <div
      className="flex shrink-0 flex-nowrap items-center gap-1"
      role="group"
      aria-label="Orbital speed"
    >
      {SEASONS_PLAY_SPEEDS.map((item) => (
        <Button
          key={item}
          type="button"
          size="xs"
          variant={speed === item ? "default" : "outline"}
          aria-pressed={speed === item}
          aria-label={`${speedLabel(item)} orbital speed`}
          onClick={() => onSpeedChange(item)}
        >
          {speedLabel(item)}
        </Button>
      ))}
    </div>
  )
}
