import { memo, useCallback, type Dispatch, type SetStateAction } from "react"
import { createPortal } from "react-dom"

import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import { BodyTypeDisplayCollapsible } from "@/components/solar-system/body-type-display-collapsible"
import { cn } from "@/lib/utils"
import {
  SATELLITE_KIND_LABEL,
  SATELLITE_KIND_ORDER,
  SATELLITE_PRESET_BUTTON_WIDTH_REF,
  cycleSatellitePreset,
  satelliteCanvasItems,
  satellitePresetButtonLabel,
  statsBySatelliteKind,
  type SatelliteDisplayFilter,
  type SatelliteKind,
} from "@/lib/solar-system/systems/satellite-filter"
import {
  systemBodyId,
  type PlanetarySystemModel,
} from "@/lib/solar-system/systems/system-model"

export const SatelliteTypesSidebarPortal = memo(
  function SatelliteTypesSidebarPortal({
    model,
    filter,
    setFilter,
    pxPerKmSize,
    pxPerKmDistance,
    selectedBodyId,
    onSelectBody,
    otherMoonsBlocked = false,
    otherMoonsExplanation = null,
  }: {
    model: PlanetarySystemModel
    filter: SatelliteDisplayFilter
    setFilter: Dispatch<SetStateAction<SatelliteDisplayFilter>>
    pxPerKmSize: number
    pxPerKmDistance: number
    selectedBodyId: string | null
    onSelectBody: (bodyId: string) => void
    /** Full moon set stays off because this device cannot draw it smoothly. */
    otherMoonsBlocked?: boolean
    otherMoonsExplanation?: string | null
  }) {
    const { rightSidebarContentMount } = useAppHeaderSlots()
    const stats = statsBySatelliteKind(
      model,
      filter,
      pxPerKmSize,
      pxPerKmDistance
    )
    const items = satelliteCanvasItems(
      model,
      filter,
      pxPerKmSize,
      pxPerKmDistance
    )

    const setKindVisibility = useCallback(
      (kind: SatelliteKind, visibility: "visible" | "hidden") => {
        setFilter((prev) => ({
          kindVisibility: { ...prev.kindVisibility, [kind]: visibility },
        }))
      },
      [setFilter]
    )

    if (!rightSidebarContentMount) return null

    const rows = SATELLITE_KIND_ORDER.map((kind) => {
      const kindItems = items.filter((item) => item.kind === kind)
      return {
        kind,
        label: SATELLITE_KIND_LABEL[kind],
        total: stats[kind].total,
        renderable: stats[kind].renderable,
        visibility: filter.kindVisibility[kind],
        onSetVisibility: (visibility: "visible" | "hidden") =>
          setKindVisibility(kind, visibility),
        toggleDisabled: kind === "otherMoon" && otherMoonsBlocked,
        toggleDisabledExplanation:
          kind === "otherMoon" && otherMoonsBlocked
            ? (otherMoonsExplanation ?? undefined)
            : undefined,
        detailContent:
          kindItems.length === 0 ? (
            <p className="text-[11px] text-sidebar-foreground/60">
              None on this page.
            </p>
          ) : (
            <ul className="space-y-1 border-l border-sidebar-border/60 pl-2">
              {kindItems.map((item) => {
                const bodyId = systemBodyId(model.slug, item.localId)
                const selected = selectedBodyId === bodyId
                const selectable = item.kind !== "orbitalBand"
                return (
                  <li key={item.localId}>
                    <button
                      type="button"
                      disabled={!selectable}
                      className={cn(
                        "flex w-full items-start justify-between gap-2 rounded-md px-1 py-0.5 text-left text-[11px]",
                        selectable &&
                          "hover:bg-sidebar-accent/55 focus-visible:ring-2 focus-visible:outline-none",
                        !selectable && "cursor-default",
                        selected &&
                          "bg-sidebar-accent/70 ring-1 ring-sky-400/60"
                      )}
                      aria-pressed={selectable ? selected : undefined}
                      onClick={() => {
                        if (!selectable) return
                        onSelectBody(bodyId)
                      }}
                    >
                      <span className="min-w-0 truncate">{item.name}</span>
                      <span className="shrink-0 text-sidebar-foreground/60">
                        {item.reasonLabel}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ),
      }
    })

    return createPortal(
      <div className="mb-2">
        <BodyTypeDisplayCollapsible
          title="Satellite types"
          modeButtonWidthRef={SATELLITE_PRESET_BUTTON_WIDTH_REF}
          modeButtonLabel={satellitePresetButtonLabel(filter)}
          onCycleMode={() => setFilter((prev) => cycleSatellitePreset(prev))}
          cycleAriaLabel="Cycle satellite preset: Major, Natural, or All. Custom resets to Major."
          modeControlDisabled={otherMoonsBlocked}
          modeDisabledExplanation={otherMoonsExplanation ?? undefined}
          rows={rows}
          expandedHelp={
            <div className="space-y-2 text-xs leading-snug text-sidebar-foreground/80">
              <p>
                <span className="font-medium text-sidebar-foreground">
                  Major
                </span>{" "}
                shows the planet or dwarf planet and the moons that appear on
                the Size page.
              </p>
              <p>
                <span className="font-medium text-sidebar-foreground">
                  Natural
                </span>{" "}
                adds every other moon.
              </p>
              <p>
                <span className="font-medium text-sidebar-foreground">All</span>{" "}
                adds spacecraft and orbit bands.
              </p>
              <p>
                A body smaller than 1 pixel is still drawn, as a marker. The
                count is how many of that type are on the canvas.
              </p>
            </div>
          }
        />
      </div>,
      rightSidebarContentMount
    )
  }
)
