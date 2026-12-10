import { createPortal } from "react-dom"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { isDistanceRegionCanvasId } from "@/lib/solar-system/distance-regions"
import {
  bodyWorldKm,
  parentKmByCatalogId,
  type BodyDistanceMeasure,
} from "@/lib/solar-system/distance/distance-measure"
import { cn } from "@/lib/utils"
import { ChevronUp } from "lucide-react"

import type { DistanceBody } from "../-data"

function formatAcross(count: number): string {
  if (!Number.isFinite(count) || count < 0) return "—"
  if (count >= 100) return Math.round(count).toLocaleString("en-US")
  if (count >= 10) {
    return count.toLocaleString("en-US", { maximumFractionDigits: 1 })
  }
  return count.toLocaleString("en-US", { maximumFractionDigits: 2 })
}

export type DistanceMeasureSidebarProps = {
  bodies: DistanceBody[]
  bodyAId: string | null
  bodyBId: string | null
  armed: boolean
  selectedBodyId: string | null
  measure: BodyDistanceMeasure | null
  onBodyAIdChange: (id: string) => void
  onBodyBIdChange: (id: string) => void
  onUseSelected: () => void
  onArmedChange: (armed: boolean) => void
  onSwap: () => void
  onFitSpan: () => void
  onClear: () => void
}

export function DistanceMeasureSidebarPortal(
  props: DistanceMeasureSidebarProps
) {
  const { rightSidebarContentMount } = useAppHeaderSlots()
  if (!rightSidebarContentMount) return null
  return createPortal(
    <DistanceMeasureCollapsibleSection {...props} />,
    rightSidebarContentMount
  )
}

function DistanceMeasureCollapsibleSection(props: DistanceMeasureSidebarProps) {
  return (
    <div className="mb-2">
      <Collapsible
        defaultOpen={false}
        className="group/measure-collapsible rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2"
      >
        <div className="flex w-full items-center gap-2">
          <CollapsibleTrigger
            className={cn(
              "w-fit shrink-0 rounded-xl px-1 py-1.5 text-left text-sm font-medium text-sidebar-foreground ring-sidebar-ring outline-none",
              "-mx-1 hover:bg-sidebar-accent/60 focus-visible:ring-2"
            )}
          >
            Measure distance
          </CollapsibleTrigger>
          <CollapsibleTrigger
            className={cn(
              "ml-auto flex size-8 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground ring-sidebar-ring outline-none",
              "hover:bg-sidebar-accent/60 focus-visible:ring-2"
            )}
          >
            <ChevronUp
              aria-hidden
              className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/measure-collapsible:rotate-180"
            />
            <span className="sr-only">Toggle distance measure</span>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <DistanceMeasureControls {...props} />
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

function DistanceMeasureControls({
  bodies,
  bodyAId,
  bodyBId,
  armed,
  selectedBodyId,
  measure,
  onBodyAIdChange,
  onBodyBIdChange,
  onUseSelected,
  onArmedChange,
  onSwap,
  onFitSpan,
  onClear,
}: DistanceMeasureSidebarProps) {
  const parents = parentKmByCatalogId(bodies)
  const options = bodies
    .filter((body) => {
      if (isDistanceRegionCanvasId(body.canvasId)) return false
      return bodyWorldKm(body, parents) != null
    })
    .slice()
    .sort((a, b) => a.row.name.localeCompare(b.row.name))

  const selectedIsBody =
    selectedBodyId != null &&
    !isDistanceRegionCanvasId(selectedBodyId) &&
    options.some((body) => body.canvasId === selectedBodyId)

  return (
    <div className="space-y-3 border-t border-sidebar-border/80 px-1 pt-3 pb-1">
      <p className="text-xs leading-snug text-sidebar-foreground/80">
        Pick two bodies. The map draws the gap between them, with light-travel
        time and how many Earths or Suns fit in that gap.
      </p>
      <BodySelect
        id="distance-measure-a"
        label="From"
        value={bodyAId}
        options={options}
        onChange={onBodyAIdChange}
      />
      <BodySelect
        id="distance-measure-b"
        label="To"
        value={bodyBId}
        options={options}
        onChange={onBodyBIdChange}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="rounded-xl"
          disabled={!selectedIsBody}
          onClick={onUseSelected}
        >
          Use selected
        </Button>
        {!armed ? (
          <Button
            type="button"
            size="sm"
            className="rounded-xl"
            disabled={!bodyAId}
            onClick={() => onArmedChange(true)}
          >
            Pick on map
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="rounded-xl"
            onClick={() => onArmedChange(false)}
          >
            Cancel pick
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="rounded-xl"
          disabled={!bodyAId || !bodyBId}
          onClick={onSwap}
        >
          Swap
        </Button>
      </div>
      {armed ? (
        <p className="text-[11px] leading-snug text-sky-300/90">
          Tap a body on the map to set the second point.
        </p>
      ) : null}
      {measure ? (
        <div className="space-y-1 text-[11px] leading-snug text-sidebar-foreground/90">
          <p>
            {measure.bodyAName} to {measure.bodyBName}: light takes{" "}
            {measure.lightTimeLabel}.
          </p>
          <p>
            About {formatAcross(measure.earthsAcross)} Earths across, or{" "}
            {formatAcross(measure.sunsAcross)} Suns across.
          </p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="rounded-xl"
          disabled={!measure || !(measure.gapKm > 0)}
          onClick={onFitSpan}
        >
          Fit on map
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="rounded-xl"
          disabled={!bodyAId && !bodyBId}
          onClick={onClear}
        >
          Clear
        </Button>
      </div>
    </div>
  )
}

function BodySelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string | null
  options: DistanceBody[]
  onChange: (id: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="text-[11px] font-medium text-sidebar-foreground/90"
      >
        {label}
      </label>
      <Select value={value ?? undefined} onValueChange={onChange}>
        <SelectTrigger id={id} size="sm" className="w-full rounded-xl">
          <SelectValue placeholder="Choose a body…" />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-60">
          {options.map((body) => (
            <SelectItem key={body.canvasId} value={body.canvasId}>
              {body.row.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
