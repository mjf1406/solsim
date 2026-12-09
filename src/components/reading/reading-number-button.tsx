import type { ReactNode } from "react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type ReadingUnitSystem = "metric" | "imperial"

const NUMBER_CLASS =
  "inline cursor-pointer border-0 bg-transparent p-0 text-left font-inherit text-inherit underline decoration-dotted underline-offset-4 tabular-nums hover:text-sidebar-foreground"

export function ReadingNumberButton({
  children,
  spoken,
  expanded,
  expandedSpoken,
  system,
  onSystemChange,
  className,
}: {
  children: ReactNode
  /** Words for the number. Also the button name. Not a sentence, so no final period. */
  spoken: string
  /** Full digits when `children` is scientific notation. */
  expanded?: string
  /** Words for {@link expanded}. Not a sentence, so no final period. */
  expandedSpoken?: string
  /** When set, the popover ends with a metric / imperial switch. */
  system?: ReadingUnitSystem
  onSystemChange?: (system: ReadingUnitSystem) => void
  className?: string
}) {
  const reading = spoken.replace(/\.$/, "")
  const writtenOut = expandedSpoken?.replace(/\.$/, "")
  const label =
    expanded && writtenOut ? `${reading}, written out, ${writtenOut}` : reading
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(NUMBER_CLASS, className)}
          aria-label={label}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        className="border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"
      >
        <section className="rounded-xl px-0.5 py-0.5">
          <h3 className="font-heading text-sm font-semibold text-sidebar-foreground">
            Say this number
          </h3>
          <p className="mt-2 rounded-md bg-sidebar-accent/50 px-2 py-2 font-mono text-sm text-sidebar-foreground tabular-nums">
            {children}
          </p>
          <p className="mt-3 text-base leading-relaxed text-sidebar-foreground">
            {reading}
          </p>
          {expanded && writtenOut ? (
            <div className="mt-4 border-t border-sidebar-border/80 pt-3">
              <h4 className="font-heading text-sm font-semibold text-sidebar-foreground">
                Written out
              </h4>
              <p className="mt-2 rounded-md bg-sidebar-accent/50 px-2 py-2 font-mono text-sm break-all text-sidebar-foreground tabular-nums">
                {expanded}
              </p>
              <p className="mt-3 text-base leading-relaxed text-sidebar-foreground">
                {writtenOut}
              </p>
            </div>
          ) : null}
          {system && onSystemChange ? (
            <div
              className="mt-4 flex rounded-lg bg-sidebar-accent/40 p-0.5"
              role="group"
              aria-label="Choose metric or imperial"
            >
              <UnitChoice
                label="Metric"
                pressed={system === "metric"}
                onClick={() => onSystemChange("metric")}
              />
              <UnitChoice
                label="Imperial"
                pressed={system === "imperial"}
                onClick={() => onSystemChange("imperial")}
              />
            </div>
          ) : null}
        </section>
      </PopoverContent>
    </Popover>
  )
}

function UnitChoice({
  label,
  pressed,
  onClick,
}: {
  label: string
  pressed: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex-1 rounded-md px-2 py-1.5 text-sm font-medium",
        pressed
          ? "bg-sidebar text-sidebar-foreground shadow-sm"
          : "text-sidebar-foreground/70 hover:text-sidebar-foreground"
      )}
    >
      {label}
    </button>
  )
}
