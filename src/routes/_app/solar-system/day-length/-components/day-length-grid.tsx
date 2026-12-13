import { useCallback, useEffect, useRef } from "react"

import {
  completedSpins,
  spinTurns,
  type DayLengthBody,
} from "@/lib/solar-system/day-length/day-length-model"
import { cn } from "@/lib/utils"

type DiskNodes = {
  mark: SVGGElement
  count: HTMLSpanElement
}

function spinCountLabel(count: number): string {
  if (count === 1) return "1 spin"
  return `${count.toLocaleString("en-US")} spins`
}

function paintDisk(body: DayLengthBody, nodes: DiskNodes, timeSec: number) {
  const turns = spinTurns(body.rotationPeriodH, timeSec)
  nodes.mark.style.transform = `rotate(${turns * 360}deg)`
  nodes.count.textContent = spinCountLabel(
    completedSpins(body.rotationPeriodH, timeSec)
  )
}

function SpinDisk({
  body,
  selected,
  onSelect,
  register,
}: {
  body: DayLengthBody
  selected: boolean
  onSelect: (id: string) => void
  register: (id: string, nodes: DiskNodes | null) => void
}) {
  const markRef = useRef<SVGGElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const backward = body.rotationPeriodH < 0

  useEffect(() => {
    const mark = markRef.current
    const count = countRef.current
    if (!mark || !count) return
    register(body.id, { mark, count })
    return () => register(body.id, null)
  }, [body.id, register])

  return (
    <li>
      <button
        type="button"
        data-body-id={body.id}
        aria-pressed={selected}
        onClick={() => onSelect(body.id)}
        className={cn(
          "flex w-28 flex-col items-center gap-1 rounded-xl px-2 py-2 text-center ring-ring outline-none",
          "hover:bg-muted/70 focus-visible:ring-2",
          selected && "bg-primary/10 ring-2 ring-primary"
        )}
      >
        <svg viewBox="0 0 100 100" className="size-24" aria-hidden>
          <circle
            cx="50"
            cy="50"
            r="46"
            className="fill-muted stroke-border"
            strokeWidth="2"
          />
          <line
            x1="50"
            y1="6"
            x2="50"
            y2="16"
            className="stroke-foreground"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <g
            ref={markRef}
            className="origin-[50px_50px] [transform-box:view-box]"
          >
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="14"
              className="stroke-primary"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="50" cy="16" r="4" className="fill-primary" />
          </g>
          <circle cx="50" cy="50" r="3" className="fill-foreground" />
        </svg>
        <span className="text-sm leading-tight font-medium">{body.name}</span>
        {body.kind === "moon" && body.parentName ? (
          <span className="text-[11px] leading-tight text-muted-foreground">
            {body.parentName}
          </span>
        ) : null}
        {backward ? (
          <span className="text-[11px] leading-none text-muted-foreground">
            Other way
          </span>
        ) : null}
        <span
          ref={countRef}
          className="text-xs text-muted-foreground tabular-nums"
        >
          0 spins
        </span>
      </button>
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
}: {
  bodies: DayLengthBody[]
  paused: boolean
  simSecondsPerWallSecond: number
  lineupToken: number
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const nodesRef = useRef(new Map<string, DiskNodes>())
  const timeRef = useRef(0)
  const bodiesRef = useRef(bodies)
  bodiesRef.current = bodies
  const appliedLineup = useRef(lineupToken)

  const register = useCallback((id: string, nodes: DiskNodes | null) => {
    if (nodes) nodesRef.current.set(id, nodes)
    else nodesRef.current.delete(id)
  }, [])

  useEffect(() => {
    if (appliedLineup.current !== lineupToken) {
      timeRef.current = 0
      appliedLineup.current = lineupToken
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
  }, [bodies, lineupToken, paused, simSecondsPerWallSecond])

  if (bodies.length === 0) {
    return (
      <p className="max-w-md text-sm text-muted-foreground">
        No worlds with a measured spin are visible. Turn on planets, dwarf
        planets, or moons.
      </p>
    )
  }

  return (
    <ul className="flex flex-wrap gap-2" aria-label="Worlds by spin">
      {bodies.map((body) => (
        <SpinDisk
          key={body.id}
          body={body}
          selected={body.id === selectedId}
          onSelect={onSelect}
          register={register}
        />
      ))}
    </ul>
  )
}
