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
      {MOON_SKY_VIEWS.map((item) => {
        const longLabel = moonSkyViewButtonLabel(item)
        const shortLabel = moonSkyViewButtonLabel(item, true)
        return (
          <Button
            key={item}
            type="button"
            size="sm"
            variant={view === item ? "default" : "outline"}
            aria-pressed={view === item}
            aria-label={longLabel}
            onClick={() => onViewChange(item)}
          >
            <span className="inline [@media(min-width:640px)_and_(min-height:521px)]:hidden">
              {shortLabel}
            </span>
            <span className="hidden [@media(min-width:640px)_and_(min-height:521px)]:inline">
              {longLabel}
            </span>
          </Button>
        )
      })}
    </div>
  )
}
