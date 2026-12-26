import { Button } from "@/components/ui/button"
import type { MoonSkyView } from "@/lib/solar-system/moon/moon-phase-model"
import {
  MOON_SKY_VIEWS,
  moonSkyViewButtonLabel,
} from "@/lib/solar-system/moon/moon-sky-view"

export function MoonSkyViewToggle({
  view,
  onViewChange,
}: {
  view: MoonSkyView
  onViewChange: (view: MoonSkyView) => void
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      role="group"
      aria-label="Sky view"
    >
      {MOON_SKY_VIEWS.map((item) => (
        <Button
          key={item}
          type="button"
          size="sm"
          variant={view === item ? "default" : "outline"}
          aria-pressed={view === item}
          onClick={() => onViewChange(item)}
        >
          {moonSkyViewButtonLabel(item)}
        </Button>
      ))}
    </div>
  )
}
