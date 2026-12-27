import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react"

import { DiskArtNote } from "@/components/solar-system/disk-art-note"
import {
  exportAppearanceForNode,
  subscribeExportAppearance,
} from "@/lib/export/export-appearance"
import { sideDiskArtNote } from "@/lib/solar-system/disk-art-notes"
import {
  getCanvasLocalCssPoint,
  getLayoutCssSize,
} from "@/lib/pointer/canvas-client-xy"
import { formatTiltNumber } from "@/lib/solar-system/tilt/tilt-lesson"
import {
  shownTiltDeg,
  tiltDegFromPointer,
  type TiltBody,
  type TiltOverrides,
} from "@/lib/solar-system/tilt/tilt-model"
import { cn } from "@/lib/utils"

import { TILT_AXIS_SCALE, TiltBodyGraphic } from "./tilt-body-graphic"

const LABEL_BLOCK_PX = 64
const GAP_PX = 8
const DOT_OVERHANG_PX = 12
/** Movement below this still counts as a click. */
const DRAG_START_PX = 6

function exportThemeForNode(node: Element | null): "light" | "dark" | null {
  return exportAppearanceForNode(node)?.theme ?? null
}

function fitPlanets(width: number, height: number, count: number) {
  if (count <= 0 || width <= 0 || height <= 0) {
    return { sizePx: 0, cols: 1, rows: 1 }
  }
  let best = { sizePx: 0, cols: count, rows: 1 }
  for (let rows = 1; rows <= count; rows += 1) {
    const cols = Math.ceil(count / rows)
    const cellW = (width - GAP_PX * Math.max(0, cols - 1)) / cols
    const cellH = (height - GAP_PX * Math.max(0, rows - 1)) / rows
    const room = Math.min(
      cellW - DOT_OVERHANG_PX,
      cellH - LABEL_BLOCK_PX - DOT_OVERHANG_PX
    )
    const sizePx = Math.floor(Math.max(0, room) / TILT_AXIS_SCALE)
    if (sizePx > best.sizePx) best = { sizePx, cols, rows }
  }
  return best
}

export function TiltCompareCanvas({
  bodies,
  overrides,
  selectedId,
  onSelect,
  onTilt,
  transparentBackground = false,
}: {
  bodies: TiltBody[]
  overrides: TiltOverrides
  selectedId: string | null
  onSelect: (catalogId: string) => void
  onTilt: (catalogId: string, degrees: number) => void
  transparentBackground?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })
  const [exportTheme, setExportTheme] = useState<"light" | "dark" | null>(null)
  const paperExport = exportTheme === "light"
  const graphicTone = exportTheme === "dark" ? "dark" : "light"
  const dragRef = useRef<{
    pointerId: number
    moved: boolean
    originX: number
    originY: number
  } | null>(null)

  useLayoutEffect(() => {
    const el = frameRef.current
    if (!el) return
    const update = () => {
      setBox(getLayoutCssSize(el))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setExportTheme(exportThemeForNode(rootRef.current))
    return subscribeExportAppearance(() => {
      setExportTheme(exportThemeForNode(rootRef.current))
    })
  }, [])

  const fit = fitPlanets(box.width, box.height, bodies.length)
  const extent = fit.sizePx * TILT_AXIS_SCALE

  const readTilt = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.currentTarget
    const point = getCanvasLocalCssPoint(target, event.clientX, event.clientY)
    return tiltDegFromPointer(
      point.x - target.clientWidth / 2,
      point.y - target.clientHeight / 2
    )
  }

  return (
    <div
      ref={rootRef}
      className="flex h-full min-h-0 flex-1 flex-col"
      style={
        transparentBackground ? { backgroundColor: "transparent" } : undefined
      }
    >
      <p className="mb-3 shrink-0 text-sm text-muted-foreground">
        {paperExport
          ? "The larger tick is north. The smaller tick is south. The dashed line is straight up from the orbit."
          : "Gold is north. Blue is south. The dashed line is straight up from the orbit."}
      </p>
      <div ref={frameRef} className="min-h-0 flex-1">
        {fit.sizePx > 0 ? (
          <ul
            className="grid h-full"
            style={{
              gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${fit.rows}, minmax(0, 1fr))`,
              gap: GAP_PX,
            }}
          >
            {bodies.map((body) => {
              const shown = shownTiltDeg(
                body.obliquityDeg,
                overrides[body.catalogId]
              )
              const custom = overrides[body.catalogId] != null
              const selected = body.catalogId === selectedId
              return (
                <li
                  key={body.catalogId}
                  className={cn(
                    "flex min-h-0 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center ring-ring",
                    "hover:bg-muted/70",
                    selected && "bg-primary/10 ring-2 ring-primary"
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelect(body.catalogId)}
                    className={cn(
                      "flex h-full w-full flex-col items-center justify-center gap-1 text-center outline-none",
                      "focus-visible:ring-2 focus-visible:ring-ring"
                    )}
                  >
                    <div
                      className="relative touch-none"
                      style={{ width: extent, height: extent }}
                      onPointerDown={(event) => {
                        if (event.button !== 0) return
                        event.currentTarget.setPointerCapture(event.pointerId)
                        dragRef.current = {
                          pointerId: event.pointerId,
                          moved: false,
                          originX: event.clientX,
                          originY: event.clientY,
                        }
                        onSelect(body.catalogId)
                      }}
                      onPointerMove={(event) => {
                        const drag = dragRef.current
                        if (!drag || drag.pointerId !== event.pointerId) return
                        const dx = event.clientX - drag.originX
                        const dy = event.clientY - drag.originY
                        if (
                          !drag.moved &&
                          dx * dx + dy * dy < DRAG_START_PX * DRAG_START_PX
                        ) {
                          return
                        }
                        drag.moved = true
                        onTilt(body.catalogId, readTilt(event))
                      }}
                      onPointerUp={(event) => {
                        const drag = dragRef.current
                        if (!drag || drag.pointerId !== event.pointerId) return
                        dragRef.current = null
                      }}
                    >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <TiltBodyGraphic
                          body={body}
                          shownTiltDeg={shown}
                          sizePx={fit.sizePx}
                          tone={graphicTone}
                          showUpright
                        />
                      </div>
                    </div>
                    <span className="text-sm leading-tight font-medium">
                      {body.name}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatTiltNumber(shown)}°{custom ? " set" : ""}
                    </span>
                  </button>
                  <DiskArtNote
                    note={sideDiskArtNote(
                      body.name,
                      body.kind === "dwarf"
                        ? "dwarf"
                        : body.kind === "moon"
                          ? "moon"
                          : "planet"
                    )}
                    compact
                    className="-mx-1 w-[calc(100%+0.5rem)] shrink-0 items-center"
                  />
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    </div>
  )
}
