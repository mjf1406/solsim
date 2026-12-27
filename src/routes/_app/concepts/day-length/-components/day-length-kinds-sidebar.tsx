import { createPortal } from "react-dom"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import {
  BodyTypeDisplayCollapsible,
  type BodyTypeDisplayRow,
} from "@/components/solar-system/body-type-display-collapsible"
import { Button } from "@/components/ui/button"
import type {
  DayLengthCountKey,
  DayLengthKindCount,
  DayLengthModel,
  DayLengthSort,
  DayLengthVisibility,
} from "@/lib/solar-system/day-length/day-length-model"
import {
  cycleDayLengthVisibility,
  dayLengthPresetLabel,
  DAY_LENGTH_PRESET_BUTTON_WIDTH_REF,
} from "../-url-search"

const ROWS: {
  key: keyof DayLengthVisibility
  countKey: DayLengthCountKey
  label: string
}[] = [
  { key: "planets", countKey: "planet", label: "Planets" },
  { key: "dwarfs", countKey: "dwarf", label: "Dwarf planets" },
  { key: "earthMoon", countKey: "earthMoon", label: "The Moon" },
  { key: "majorMoons", countKey: "majorMoon", label: "Major moons" },
  { key: "innerMoons", countKey: "innerMoon", label: "Inner moons" },
  { key: "outerMoons", countKey: "outerMoon", label: "Outer moons" },
  { key: "dwarfMoons", countKey: "dwarfMoon", label: "Dwarf planet moons" },
]

function omittedNote(count: DayLengthKindCount): string | undefined {
  const omitted = count.total - count.withSpin
  if (omitted <= 0) return undefined
  if (omitted === 1) {
    return "1 has no measured spin, so it stays off the page."
  }
  return `${omitted.toLocaleString("en-US")} have no measured spin, so they stay off the page.`
}

export function DayLengthKindsSidebar({
  model,
  visibility,
  sort,
  onVisibilityChange,
  onSort,
}: {
  model: DayLengthModel
  visibility: DayLengthVisibility
  sort: DayLengthSort
  onVisibilityChange: (visibility: DayLengthVisibility) => void
  onSort: (sort: DayLengthSort) => void
}) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount) return null

  const label = dayLengthPresetLabel(visibility)
  const rows: BodyTypeDisplayRow<keyof DayLengthVisibility>[] = ROWS.map(
    (row) => {
      const count = model.counts[row.countKey]
      const shown = visibility[row.key]
      return {
        kind: row.key,
        label: row.label,
        total: count.total,
        renderable: count.withSpin,
        visibility: shown ? "visible" : "hidden",
        onSetVisibility: (next) => {
          onVisibilityChange({ ...visibility, [row.key]: next === "visible" })
        },
        note: shown ? omittedNote(count) : undefined,
      }
    }
  )

  return createPortal(
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          size="sm"
          variant={sort === "sun" ? "default" : "outline"}
          onClick={() => onSort("sun")}
        >
          From the Sun
        </Button>
        <Button
          type="button"
          size="sm"
          variant={sort === "rotation" ? "default" : "outline"}
          onClick={() => onSort("rotation")}
        >
          By rotation
        </Button>
      </div>
      <BodyTypeDisplayCollapsible
        title="Worlds"
        modeButtonWidthRef={DAY_LENGTH_PRESET_BUTTON_WIDTH_REF}
        modeButtonLabel={label}
        cycleAriaLabel={`Cycle which worlds are shown (currently ${label})`}
        onCycleMode={() =>
          onVisibilityChange(cycleDayLengthVisibility(visibility))
        }
        rows={rows}
        defaultOpen
        expandedHelp={
          <p className="text-xs leading-snug text-sidebar-foreground/80">
            Only worlds with a measured spin are shown. One clock spins every
            mark. Inner moons stay close to their planet. Outer moons orbit much
            farther out.
          </p>
        }
      />
    </div>,
    rightSidebarContentMount
  )
}
