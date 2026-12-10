import {
  memo,
  useCallback,
  useMemo,
  type Dispatch,
  type SetStateAction,
} from "react"
import { createPortal } from "react-dom"

import { BodyTypeDisplayCollapsible } from "@/components/solar-system/body-type-display-collapsible"
import { useAppHeaderSlots } from "@/components/navigation/app-header-slots"
import {
  BODY_TYPE_PRESET_BUTTON_WIDTH_REF,
  bodyCanvasInclusionById,
  cycleBodyTypePreset,
  isRenderableAtScale,
  LABEL_BEYOND_DISTANCE_RENDER_LIMIT,
  presetCycleButtonLabel,
  SIZE_BODY_KIND_ORDER,
  statsByKindForModelUnderFilter,
  type DistanceInclusionContext,
  type KindRowVisibility,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import { cn } from "@/lib/utils"
import {
  collectSizeCanvasBodies,
  kindLabel,
  type SizeBodyKind,
  type SizePageModel,
} from "../-data"

/*
 * Sci-fi catalog rows are omitted here until diameter estimates are verified.
 * Restore: use SIZE_BODY_KIND_ORDER instead of SIDEBAR_BODY_KIND_ORDER below,
 * and uncomment the Sci-fi paragraph in expandedHelp.
 */
const SIDEBAR_BODY_KIND_ORDER = SIZE_BODY_KIND_ORDER.filter(
  (k) => k !== "scifi"
)

const LABEL_TOO_SMALL_AT_MAX_ZOOM = "Too small at max zoom"

type BodyTypeListItem = {
  canvasId: string
  name: string
  onCanvas: boolean
  reasonLabel: string
  selectDisabled: boolean
}

const SizeBodyTypeButton = memo(function SizeBodyTypeButton({
  body,
  selected,
  onSelectBody,
}: {
  body: BodyTypeListItem
  selected: boolean
  onSelectBody: (bodyId: string) => void
}) {
  return (
    <li className="leading-snug">
      <button
        type="button"
        disabled={body.selectDisabled}
        className={cn(
          "flex w-full items-start justify-between gap-2 rounded-md px-1 py-0.5 text-left text-[11px] ring-sidebar-ring transition-colors",
          "hover:bg-sidebar-accent/55 focus-visible:ring-2 focus-visible:outline-none",
          body.selectDisabled &&
            "cursor-not-allowed opacity-60 hover:bg-transparent",
          selected &&
            "bg-sidebar-accent/70 text-sidebar-foreground ring-1 ring-sky-400/60"
        )}
        aria-label={`Select ${body.name} on canvas`}
        aria-pressed={selected}
        onClick={() => {
          if (body.selectDisabled) return
          onSelectBody(body.canvasId)
        }}
      >
        <span className="min-w-0 truncate text-sidebar-foreground/95">
          {body.name}
        </span>
        <span
          className={cn(
            "max-w-[min(12rem,48%)] shrink-0 text-right leading-snug",
            body.onCanvas
              ? "text-sidebar-foreground"
              : "text-sidebar-foreground/60"
          )}
        >
          {body.reasonLabel}
        </span>
      </button>
    </li>
  )
})

type SizePageBodyTypesSidebarPortalProps = {
  model: SizePageModel
  bodyDisplayFilter: SizeBodyDisplayFilter
  setBodyDisplayFilter: Dispatch<SetStateAction<SizeBodyDisplayFilter>>
  pxPerKm: number
  /** When set, bodies that stay under 1 px even at this scale cannot be selected. */
  maxPxPerKm?: number
  selectedBodyId: string | null
  onSelectBody: (bodyId: string) => void
  /** When set (e.g. `/distance`), inclusion reflects browser layout limits on the strip. */
  distanceInclusionContext?: DistanceInclusionContext | null
}

export const SizePageBodyTypesSidebarPortal = memo(
  function SizePageBodyTypesSidebarPortal({
    model,
    bodyDisplayFilter,
    setBodyDisplayFilter,
    pxPerKm,
    maxPxPerKm,
    selectedBodyId,
    onSelectBody,
    distanceInclusionContext = null,
  }: SizePageBodyTypesSidebarPortalProps) {
    const { rightSidebarContentMount } = useAppHeaderSlots()
    if (!rightSidebarContentMount) return null
    return createPortal(
      <SizeBodyTypesCollapsibleSection
        model={model}
        bodyDisplayFilter={bodyDisplayFilter}
        setBodyDisplayFilter={setBodyDisplayFilter}
        pxPerKm={pxPerKm}
        maxPxPerKm={maxPxPerKm}
        selectedBodyId={selectedBodyId}
        onSelectBody={onSelectBody}
        distanceInclusionContext={distanceInclusionContext}
      />,
      rightSidebarContentMount
    )
  }
)

function SizeBodyTypesCollapsibleSection({
  model,
  bodyDisplayFilter,
  setBodyDisplayFilter,
  pxPerKm,
  maxPxPerKm,
  selectedBodyId,
  onSelectBody,
  distanceInclusionContext = null,
}: SizePageBodyTypesSidebarPortalProps) {
  const setKindVisibility = useCallback(
    (kind: SizeBodyKind, v: KindRowVisibility) => {
      setBodyDisplayFilter((prev) => ({
        ...prev,
        kindVisibility: { ...prev.kindVisibility, [kind]: v },
      }))
    },
    [setBodyDisplayFilter]
  )

  const catalog = useMemo(() => {
    const stats = statsByKindForModelUnderFilter(
      model,
      bodyDisplayFilter,
      1,
      pxPerKm
    )
    const allBodies = collectSizeCanvasBodies(model)
    const inclusion = bodyCanvasInclusionById(
      allBodies,
      bodyDisplayFilter,
      pxPerKm,
      1,
      distanceInclusionContext ?? undefined
    )
    const byKind = new Map<SizeBodyKind, BodyTypeListItem[]>()
    for (const kind of SIZE_BODY_KIND_ORDER) byKind.set(kind, [])
    for (const body of allBodies) {
      const status = inclusion.get(body.canvasId)
      const onCanvas = status?.onCanvas ?? false
      const tooSmallAtMaxZoom =
        maxPxPerKm != null &&
        !isRenderableAtScale(body.row.diameterKm, maxPxPerKm, 1)
      const reasonLabel = tooSmallAtMaxZoom
        ? LABEL_TOO_SMALL_AT_MAX_ZOOM
        : (status?.reasonLabel ?? "")
      byKind.get(body.kind)!.push({
        canvasId: body.canvasId,
        name: body.row.name,
        onCanvas: onCanvas && !tooSmallAtMaxZoom,
        reasonLabel,
        selectDisabled:
          tooSmallAtMaxZoom ||
          (distanceInclusionContext != null &&
            !onCanvas &&
            status?.reasonLabel === LABEL_BEYOND_DISTANCE_RENDER_LIMIT),
      })
    }
    for (const kind of SIZE_BODY_KIND_ORDER) {
      byKind
        .get(kind)!
        .sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
        )
    }

    return SIDEBAR_BODY_KIND_ORDER.map((kind) => ({
      kind,
      label: kindLabel(kind),
      total: stats[kind].total,
      renderable: stats[kind].renderable,
      visibility: bodyDisplayFilter.kindVisibility[kind],
      onSetVisibility: (visibility: KindRowVisibility) =>
        setKindVisibility(kind, visibility),
      bodies: byKind.get(kind) ?? [],
    }))
  }, [
    model,
    bodyDisplayFilter,
    pxPerKm,
    maxPxPerKm,
    setKindVisibility,
    distanceInclusionContext,
  ])

  const rows = catalog.map((kind) => ({
    kind: kind.kind,
    label: kind.label,
    total: kind.total,
    renderable: kind.renderable,
    visibility: kind.visibility,
    onSetVisibility: kind.onSetVisibility,
    detailContent:
      kind.bodies.length === 0 ? (
        <p className="text-[11px] text-sidebar-foreground/60">No bodies.</p>
      ) : (
        <ul className="space-y-1 border-l border-sidebar-border/60 pl-2">
          {kind.bodies.map((body) => (
            <SizeBodyTypeButton
              key={body.canvasId}
              body={body}
              selected={selectedBodyId === body.canvasId}
              onSelectBody={onSelectBody}
            />
          ))}
        </ul>
      ),
  }))

  const onCycleMode = useCallback(() => {
    setBodyDisplayFilter((prev) => cycleBodyTypePreset(prev))
  }, [setBodyDisplayFilter])

  return (
    <div className="mb-2">
      <BodyTypeDisplayCollapsible
        title="Body types"
        modeButtonWidthRef={BODY_TYPE_PRESET_BUTTON_WIDTH_REF}
        modeButtonLabel={presetCycleButtonLabel(bodyDisplayFilter)}
        onCycleMode={onCycleMode}
        cycleAriaLabel="Cycle body preset: Planets, Planets and moons, or Auto. Custom resets to Planets."
        rows={rows}
        expandedHelp={
          <div className="space-y-2 text-xs leading-snug text-sidebar-foreground/80">
            <p>
              <span className="font-medium text-sidebar-foreground">Auto</span>{" "}
              mode turns on every real solar-system kind below (star through
              comet), showing bodies that are at least 1 pixel in diameter.
            </p>
            {/* Sci-fi Body types section — restore when catalog is verified:
            <p>
              <span className="font-medium text-sidebar-foreground">Sci-fi</span>{" "}
              references use fictional diameter estimates for scale comparison.
              They stay hidden until you set Sci-fi to{" "}
              <span className="italic">Visible</span>. Planets, Planets+, and
              Auto never turn Sci-fi on.
            </p>
            */}
            <p>
              <span className="font-medium text-sidebar-foreground">
                Planets
              </span>{" "}
              mode shows the Sun and the eight planets.
            </p>
            <p>
              <span className="font-medium text-sidebar-foreground">
                Planets &amp; Moons
              </span>{" "}
              mode shows the Sun, the eight planets, and the largest moons of
              the eight planets if the moon is at least 1 pixel in diameter.
            </p>
            <p>
              <span className="font-medium text-sidebar-foreground">
                Visible / Hidden:
              </span>{" "}
              <span className="text-sidebar-foreground italic">Visible</span>{" "}
              means the body will be shown if it is at least 1 pixel in
              diameter.{" "}
              <span className="text-sidebar-foreground italic">Hidden</span>{" "}
              means it will never be shown.
            </p>
            <p>
              Click a body type row (name, counts, or chevron) to expand and see
              every body and whether it would appear on the canvas at the
              current scale. Click a body name to select it on the canvas.
            </p>
          </div>
        }
      />
    </div>
  )
}
