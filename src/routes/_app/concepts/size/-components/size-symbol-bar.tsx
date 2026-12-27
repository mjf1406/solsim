import { memo, useMemo } from "react"

import { BodySymbolBarTrack } from "@/components/solar-system/body-symbol-bar-shell"
import {
  useSymbolBarIconMode,
  type SymbolBarIconMode,
} from "@/components/solar-system/symbol-bar-icon-mode"
import { SymbolBarIconToggle } from "@/components/solar-system/symbol-bar-icon-toggle"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  isRenderableAtScale,
  type SizeBodyDisplayFilter,
} from "@/lib/solar-system/body-type-display"
import { bodyDiskSrc } from "@/lib/solar-system/placeholders"
import { planetSymbolHrefForDisplayName } from "@/lib/solar-system/planet-symbol"
import { cn } from "@/lib/utils"

import {
  collectSizeCanvasBodies,
  type SizeCanvasBody,
  type SizePageModel,
} from "../-data"

function isSymbolBarBody(body: SizeCanvasBody): boolean {
  if (body.kind === "star") return body.row.name === "Sun"
  if (body.kind === "planet" || body.kind === "dwarf") {
    return planetSymbolHrefForDisplayName(body.row.name) != null
  }
  return false
}

function SizeSymbolButton({
  body,
  symbolHref,
  iconMode,
  selected,
  tooSmall,
  onSelectBody,
}: {
  body: SizeCanvasBody
  symbolHref: string
  iconMode: SymbolBarIconMode
  selected: boolean
  tooSmall: boolean
  onSelectBody: (bodyId: string) => void
}) {
  const zoomHint = `Zoom in to see ${body.row.name}`
  const showingArt = iconMode === "art"
  const href = showingArt ? bodyDiskSrc(body.row.name, body.kind) : symbolHref

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            "size-9 shrink-0 rounded-full p-0",
            selected &&
              "ring-2 ring-primary ring-offset-2 ring-offset-background",
            tooSmall && "opacity-40 grayscale"
          )}
          aria-label={
            tooSmall ? `Zoom in to see ${body.row.name}` : body.row.name
          }
          aria-pressed={selected}
          onClick={() => {
            onSelectBody(body.canvasId)
          }}
        >
          <img
            src={href}
            alt=""
            className={cn(
              "size-7",
              !showingArt && "dark:filter-[invert(1)_brightness(1.1)]"
            )}
            draggable={false}
          />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {tooSmall ? zoomHint : body.row.name}
      </TooltipContent>
    </Tooltip>
  )
}

export const SizeSymbolBar = memo(function SizeSymbolBar({
  model,
  bodyDisplayFilter,
  pxPerKm,
  selectedBodyId,
  onSelectBody,
}: {
  model: SizePageModel
  bodyDisplayFilter: SizeBodyDisplayFilter
  pxPerKm: number
  selectedBodyId: string | null
  onSelectBody: (bodyId: string) => void
}) {
  const [iconMode, setIconMode] = useSymbolBarIconMode()
  const rows = useMemo(() => {
    return collectSizeCanvasBodies(model).flatMap((body) => {
      if (!isSymbolBarBody(body)) return []
      if (bodyDisplayFilter.kindVisibility[body.kind] === "hidden") return []
      const href = planetSymbolHrefForDisplayName(body.row.name)
      if (!href) return []
      return [{ body, href }]
    })
  }, [model, bodyDisplayFilter])

  if (rows.length === 0) return null

  return (
    <BodySymbolBarTrack>
      {rows.map(({ body, href }) => (
        <SizeSymbolButton
          key={body.canvasId}
          body={body}
          symbolHref={href}
          iconMode={iconMode}
          selected={selectedBodyId === body.canvasId}
          tooSmall={!isRenderableAtScale(body.row.diameterKm, pxPerKm, 1)}
          onSelectBody={onSelectBody}
        />
      ))}
      <SymbolBarIconToggle mode={iconMode} onModeChange={setIconMode} />
    </BodySymbolBarTrack>
  )
})
