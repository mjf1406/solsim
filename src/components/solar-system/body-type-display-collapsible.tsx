import type { ReactNode } from "react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { DisabledControlExplainer } from "@/components/solar-system/disabled-control-explainer"
import { cn } from "@/lib/utils"
import type { SizeBodyKind } from "@/routes/_app/solar-system/size/-data"
import { ChevronUp } from "lucide-react"

const HIDDEN_COUNT = "\u00d7"

function KindVisibilityButton({
  label,
  visibility,
  disabled = false,
  explanation,
  onSetVisibility,
}: {
  label: string
  visibility: "visible" | "hidden"
  disabled?: boolean
  explanation?: string
  onSetVisibility: (v: "visible" | "hidden") => void
}) {
  const button = (
    <Button
      type="button"
      role="switch"
      aria-checked={visibility === "visible"}
      aria-label={`${label}: ${visibility === "visible" ? "visible on canvas when scale allows" : "hidden"}. Toggle.${disabled ? " Unavailable on this device." : ""}`}
      disabled={disabled}
      variant={visibility === "visible" ? "default" : "outline"}
      size="sm"
      className="h-7 shrink-0 px-2 text-[11px]"
      onClick={() => {
        if (disabled) return
        onSetVisibility(visibility === "visible" ? "hidden" : "visible")
      }}
    >
      <span className="inline-grid justify-items-center">
        <span className="invisible col-start-1 row-start-1" aria-hidden>
          Visible
        </span>
        <span className="col-start-1 row-start-1">
          {visibility === "visible" ? "Visible" : "Hidden"}
        </span>
      </span>
    </Button>
  )
  if (!disabled || !explanation) return button
  return (
    <DisabledControlExplainer explanation={explanation}>
      {button}
    </DisabledControlExplainer>
  )
}

export type BodyTypeDisplayRow<TKind extends string = SizeBodyKind> = {
  kind: TKind
  label: string
  total: number
  renderable: number
  visibility: "visible" | "hidden"
  onSetVisibility: (v: "visible" | "hidden") => void
  /** When set, the visibility switch stays off and explains why. */
  toggleDisabled?: boolean
  toggleDisabledExplanation?: string
  /** Shown under the row. The switch stays usable. */
  note?: string
  /** When set, a nested collapsible lists this content (e.g. per-body canvas status). */
  detailContent?: ReactNode
}

type BodyTypeDisplayCollapsibleProps<TKind extends string = SizeBodyKind> = {
  title: string
  /** Widest label string for fixed-width cycle button (invisible layer). */
  modeButtonWidthRef: string
  modeButtonLabel: string
  onCycleMode: () => void
  cycleAriaLabel: string
  rows: BodyTypeDisplayRow<TKind>[]
  defaultOpen?: boolean
  expandedHelp?: ReactNode
  /** When set, the cycle button stays off. Hover, click, or the help icon explains why. */
  modeControlDisabled?: boolean
  modeDisabledExplanation?: string
}

export function BodyTypeDisplayCollapsible<
  TKind extends string = SizeBodyKind,
>({
  title,
  modeButtonWidthRef,
  modeButtonLabel,
  onCycleMode,
  cycleAriaLabel,
  rows,
  defaultOpen = false,
  expandedHelp,
  modeControlDisabled = false,
  modeDisabledExplanation,
}: BodyTypeDisplayCollapsibleProps<TKind>) {
  const cycleButton = (
    <Button
      type="button"
      variant="default"
      size="sm"
      className="shrink-0"
      aria-label={cycleAriaLabel}
      disabled={modeControlDisabled}
      onClick={(e) => {
        e.preventDefault()
        if (modeControlDisabled) return
        onCycleMode()
      }}
    >
      <span className="inline-grid justify-items-center">
        <span className="invisible col-start-1 row-start-1" aria-hidden>
          {modeButtonWidthRef}
        </span>
        <span className="col-start-1 row-start-1 flex justify-center">
          {modeButtonLabel}
        </span>
      </span>
    </Button>
  )
  return (
    <Collapsible
      defaultOpen={defaultOpen}
      className="group/bodytypes-collapsible rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2"
    >
      <div className="flex w-full items-center gap-2">
        <CollapsibleTrigger
          className={cn(
            "w-fit shrink-0 rounded-xl px-1 py-1.5 text-left text-sm font-medium text-sidebar-foreground ring-sidebar-ring outline-none",
            "-mx-1 hover:bg-sidebar-accent/60 focus-visible:ring-2"
          )}
        >
          {title}
        </CollapsibleTrigger>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {modeControlDisabled && modeDisabledExplanation ? (
            <DisabledControlExplainer
              explanation={modeDisabledExplanation}
              showHelp
            >
              {cycleButton}
            </DisabledControlExplainer>
          ) : (
            cycleButton
          )}
          <CollapsibleTrigger
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground ring-sidebar-ring outline-none",
              "hover:bg-sidebar-accent/60 focus-visible:ring-2"
            )}
          >
            <ChevronUp
              aria-hidden
              className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/bodytypes-collapsible:rotate-180"
            />
            <span className="sr-only">Toggle body type options</span>
          </CollapsibleTrigger>
        </div>
      </div>
      <CollapsibleContent>
        <div className="space-y-3 border-t border-sidebar-border/80 px-1 pt-3 pb-1">
          {expandedHelp}
          <ul className="space-y-2">
            {rows.map((row) => {
              const note = row.note ? (
                <p className="mt-1 text-[11px] leading-snug text-amber-800 dark:text-amber-200">
                  {row.note}
                </p>
              ) : null
              const summary = (
                <>
                  <span className="min-w-0 flex-1 font-medium text-sidebar-foreground/95">
                    {row.label}
                  </span>
                  <span
                    className="shrink-0 text-sidebar-foreground/70 tabular-nums"
                    aria-live="polite"
                  >
                    {row.visibility === "hidden"
                      ? HIDDEN_COUNT
                      : `${row.renderable}\u00a0/\u00a0${row.total}`}
                  </span>
                  <KindVisibilityButton
                    label={row.label}
                    visibility={row.visibility}
                    disabled={row.toggleDisabled}
                    explanation={row.toggleDisabledExplanation}
                    onSetVisibility={row.onSetVisibility}
                  />
                </>
              )

              if (row.detailContent != null) {
                return (
                  <li
                    key={row.kind}
                    className="text-xs text-sidebar-foreground"
                  >
                    <Collapsible
                      defaultOpen={false}
                      className="group/kind-bodylist rounded-lg"
                    >
                      <div className="flex items-center gap-1">
                        <CollapsibleTrigger
                          type="button"
                          aria-label={`${row.label}: expand or collapse body list`}
                          className={cn(
                            "flex min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-lg py-0.5 pr-1 pl-0.5 text-left text-sidebar-foreground ring-sidebar-ring outline-none",
                            "hover:bg-sidebar-accent/60 focus-visible:ring-2"
                          )}
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center">
                            <ChevronUp
                              aria-hidden
                              className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/kind-bodylist:rotate-180"
                            />
                          </span>
                          <span className="min-w-0 flex-1 font-medium text-sidebar-foreground/95">
                            {row.label}
                          </span>
                          <span
                            className="shrink-0 text-sidebar-foreground/70 tabular-nums"
                            aria-live="polite"
                          >
                            {row.visibility === "hidden"
                              ? HIDDEN_COUNT
                              : `${row.renderable}\u00a0/\u00a0${row.total}`}
                          </span>
                        </CollapsibleTrigger>
                        <KindVisibilityButton
                          label={row.label}
                          visibility={row.visibility}
                          disabled={row.toggleDisabled}
                          explanation={row.toggleDisabledExplanation}
                          onSetVisibility={row.onSetVisibility}
                        />
                      </div>
                      {note ? <div className="pr-1 pl-9">{note}</div> : null}
                      <CollapsibleContent>
                        <div className="mt-2 max-h-40 overflow-y-auto rounded-md border border-sidebar-border/50 bg-sidebar/25 px-2 py-1.5">
                          {row.detailContent}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  </li>
                )
              }

              return (
                <li key={row.kind} className="text-xs text-sidebar-foreground">
                  <div className="flex items-center gap-2">{summary}</div>
                  {note}
                </li>
              )
            })}
          </ul>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
