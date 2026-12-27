import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

import { DiskArtNote } from "@/components/solar-system/disk-art-note"
import { dayLengthGridLayout } from "@/lib/solar-system/day-length/day-length-grid-layout"
import {
  completedSpins,
  formatRotationPeriod,
  spinTurns,
  type DayLengthBody,
  type DayLengthKind,
} from "@/lib/solar-system/day-length/day-length-model"
import { useExportStageAppearance } from "@/hooks/use-export-stage-appearance"
import { exportFigureStyle } from "@/lib/export/export-appearance"
import { fromAboveDiskArtNote } from "@/lib/solar-system/disk-art-notes"
import { diskSrcKeepsRoundClip } from "@/lib/solar-system/placeholders"
import { cn } from "@/lib/utils"

function diskKind(kind: DayLengthKind): "planet" | "dwarf" | "moon" {
  if (kind === "dwarf") return "dwarf"
  if (kind === "moon") return "moon"
  return "planet"
}

type DiskNodes = {
  rotator: HTMLDivElement
  count: HTMLSpanElement
}

function rotationCountLabel(count: number): string {
  if (count === 1) return "1 rotation"
  return `${count.toLocaleString("en-US")} rotations`
}

function metaLine(body: DayLengthBody): string {
  const parts: string[] = []
  if (body.kind === "moon" && body.parentName) parts.push(body.parentName)
  if (body.rotationPeriodH < 0) parts.push("Other way")
  return parts.join(" · ")
}

function paintDisk(body: DayLengthBody, nodes: DiskNodes, timeSec: number) {
  const turns = spinTurns(body.rotationPeriodH, timeSec)
  nodes.rotator.style.transform = `rotate(${-turns * 360}deg)`
  nodes.count.textContent = rotationCountLabel(
    completedSpins(body.rotationPeriodH, timeSec)
  )
}

function SpinDisk({
  body,
  selected,
  scroll,
  onSelect,
  register,
}: {
  body: DayLengthBody
  selected: boolean
  scroll: boolean
  onSelect: (id: string) => void
  register: (id: string, nodes: DiskNodes | null) => void
}) {
  const rotatorRef = useRef<HTMLDivElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const meta = metaLine(body)
  const roundClip = diskSrcKeepsRoundClip(body.diskSrc)
  const artNote = fromAboveDiskArtNote(body.name, diskKind(body.kind), {
    rings: false,
  })

  useEffect(() => {
    const rotator = rotatorRef.current
    const count = countRef.current
    if (!rotator || !count) return
    register(body.id, { rotator, count })
    return () => register(body.id, null)
  }, [body.id, register])

  return (
    <li
      className={cn(
        "flex min-h-0 min-w-0 flex-col items-center gap-1 rounded-xl px-2 py-2 text-center ring-ring",
        "hover:bg-muted/70",
        selected && "bg-primary/10 ring-2 ring-primary",
        scroll ? "h-auto" : "h-full"
      )}
    >
      <button
        type="button"
        data-body-id={body.id}
        aria-pressed={selected}
        onClick={() => onSelect(body.id)}
        className={cn(
          "flex w-full flex-col items-center gap-1 text-center outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring",
          scroll ? "h-auto" : "min-h-0 flex-1"
        )}
      >
        <div
          className={cn(
            "flex w-full items-center justify-center",
            scroll ? "shrink-0" : "min-h-0 flex-1"
          )}
          style={scroll ? undefined : { containerType: "size" }}
        >
          <div
            className={cn(
              "relative aspect-square max-w-full overflow-hidden",
              roundClip
                ? "rounded-full bg-muted ring-1 ring-border"
                : "bg-transparent",
              scroll
                ? "w-full"
                : "h-[min(100cqw,100cqh)] w-[min(100cqw,100cqh)]"
            )}
          >
            <div ref={rotatorRef} className="size-full origin-center">
              <img
                src={body.diskSrc}
                alt=""
                draggable={false}
                className={cn(
                  "size-full",
                  roundClip ? "object-cover" : "object-contain"
                )}
              />
              <svg
                viewBox="0 0 100 100"
                className="pointer-events-none absolute inset-0 size-full"
                aria-hidden
              >
                <line
                  x1="50"
                  y1="50"
                  x2="50"
                  y2="14"
                  className="stroke-background"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <line
                  x1="50"
                  y1="50"
                  x2="50"
                  y2="14"
                  className="stroke-primary"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="50" cy="16" r="5.5" className="fill-background" />
                <circle cx="50" cy="16" r="4" className="fill-primary" />
              </svg>
            </div>
          </div>
        </div>
        <span className="shrink-0 text-sm leading-tight font-medium">
          {body.name}
        </span>
        <span className="shrink-0 text-xs leading-tight text-muted-foreground tabular-nums">
          {formatRotationPeriod(body.rotationPeriodH)}
        </span>
        <span className="min-h-[1lh] shrink-0 text-[11px] leading-tight text-muted-foreground">
          {meta || "\u00a0"}
        </span>
        <span
          ref={countRef}
          className="shrink-0 text-xs leading-tight text-muted-foreground tabular-nums"
        >
          0 rotations
        </span>
      </button>
      <DiskArtNote
        note={artNote}
        compact
        className="-mx-2 w-[calc(100%+1rem)] shrink-0 items-center"
      />
    </li>
  )
}

export function DayLengthGrid({
  bodies,
  paused,
  simSecondsPerWallSecond,
  lineupToken,
  selectedId,
  onSelect,
  simTimeSec,
  transparentBackground = false,
}: {
  bodies: DayLengthBody[]
  paused: boolean
  simSecondsPerWallSecond: number
  lineupToken: number
  selectedId: string | null
  onSelect: (id: string) => void
  /** When paused, freeze the disks at this simulated time. */
  simTimeSec?: number
  transparentBackground?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  useExportStageAppearance(rootRef)
  const nodesRef = useRef(new Map<string, DiskNodes>())
  const timeRef = useRef(simTimeSec ?? 0)
  const bodiesRef = useRef(bodies)
  bodiesRef.current = bodies
  const appliedLineup = useRef(lineupToken)
  const [layout, setLayout] = useState({ columns: 1, scroll: false })

  const register = useCallback((id: string, nodes: DiskNodes | null) => {
    if (nodes) nodesRef.current.set(id, nodes)
    else nodesRef.current.delete(id)
  }, [])

  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const measure = () => {
      const next = dayLengthGridLayout(
        bodies.length,
        frame.clientWidth,
        frame.clientHeight
      )
      setLayout((prev) =>
        prev.columns === next.columns && prev.scroll === next.scroll
          ? prev
          : next
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [bodies.length])

  useEffect(() => {
    if (appliedLineup.current !== lineupToken) {
      timeRef.current = 0
      appliedLineup.current = lineupToken
    } else if (paused && simTimeSec != null) {
      timeRef.current = simTimeSec
    }

    const paint = (timeSec: number) => {
      for (const body of bodiesRef.current) {
        const nodes = nodesRef.current.get(body.id)
        if (!nodes) continue
        paintDisk(body, nodes, timeSec)
      }
    }

    paint(timeRef.current)
    if (paused) return

    let frame = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      timeRef.current += dt * simSecondsPerWallSecond
      paint(timeRef.current)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [bodies, lineupToken, paused, simSecondsPerWallSecond, simTimeSec])

  if (bodies.length === 0) {
    return (
      <p className="max-w-md text-sm text-muted-foreground">
        No worlds with a measured spin are visible. Turn on planets, dwarf
        planets, or a moon group.
      </p>
    )
  }

  const rows = Math.ceil(bodies.length / layout.columns)

  return (
    <div
      ref={rootRef}
      className="absolute inset-0 flex min-h-0 flex-col"
      style={
        transparentBackground
          ? { backgroundColor: "transparent" }
          : exportFigureStyle(false, rootRef.current)
      }
    >
      <div
        ref={frameRef}
        className="min-h-0 flex-1 [scrollbar-gutter:stable] overflow-y-auto"
      >
        <ul
          className={cn("grid gap-2", layout.scroll ? "h-auto" : "h-full")}
          style={{
            gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
            gridTemplateRows: layout.scroll
              ? undefined
              : `repeat(${rows}, minmax(0, 1fr))`,
          }}
          aria-label="Worlds by rotation"
        >
          {bodies.map((body) => (
            <SpinDisk
              key={body.id}
              body={body}
              selected={body.id === selectedId}
              scroll={layout.scroll}
              onSelect={onSelect}
              register={register}
            />
          ))}
        </ul>
      </div>
    </div>
  )
}
