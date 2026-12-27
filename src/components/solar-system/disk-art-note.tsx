import { useLayoutEffect, useRef, useState } from "react"

import { Badge } from "@/components/ui/badge"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  DISK_ART_BADGE_ROW_GAP_PX,
  visibleDiskArtBadgeCount,
} from "@/lib/solar-system/disk-art-badge-row"
import {
  bodiesNeedSideViewNote,
  DISK_ART_BADGE_EXPLANATIONS,
  DISK_ART_BADGES,
  RING_ART_NOTE,
  SIDE_VIEW_FROM_ABOVE_NOTE,
  type DiskArtBadge,
  type DiskArtNote as DiskArtNoteData,
} from "@/lib/solar-system/disk-art-notes"
import { cn } from "@/lib/utils"
import type { SizeBodyKind } from "@/routes/_app/concepts/size/-data"

function DiskArtBadgeButton({ badge }: { badge: DiskArtBadge }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="w-fit rounded-3xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-label={`What ${badge} means`}
        >
          <Badge variant="outline" className="w-fit cursor-pointer">
            {badge}
          </Badge>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(calc(100vw-2rem),18rem)]">
        <p className="font-medium">{badge}</p>
        <p className="mt-1 text-sm leading-snug text-muted-foreground">
          {DISK_ART_BADGE_EXPLANATIONS[badge]}
        </p>
      </PopoverContent>
    </Popover>
  )
}

function OverflowBadgeButton({
  badges,
}: {
  badges: ReadonlyArray<DiskArtBadge>
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="w-fit rounded-3xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-label={`${badges.length} more art notes`}
        >
          <Badge variant="outline" className="w-fit cursor-pointer">
            +{badges.length}
          </Badge>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(calc(100vw-2rem),18rem)]"
        onInteractOutside={(event) => {
          const target = event.target
          if (
            target instanceof Element &&
            target.closest("[data-slot=popover-content]")
          ) {
            event.preventDefault()
          }
        }}
        onFocusOutside={(event) => {
          const target = event.target
          if (
            target instanceof Element &&
            target.closest("[data-slot=popover-content]")
          ) {
            event.preventDefault()
          }
        }}
      >
        <div className="flex flex-wrap gap-1">
          {badges.map((badge) => (
            <DiskArtBadgeButton key={badge} badge={badge} />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function DiskArtBadgeList({
  badges,
  compact = false,
  className,
}: {
  badges: ReadonlyArray<DiskArtBadge>
  compact?: boolean
  className?: string
}) {
  if (compact) {
    return <CompactDiskArtBadgeList badges={badges} className={className} />
  }
  return (
    <div className={cn("flex w-full flex-wrap justify-start gap-1", className)}>
      {badges.map((badge) => (
        <DiskArtBadgeButton key={badge} badge={badge} />
      ))}
    </div>
  )
}

function CompactDiskArtBadgeList({
  badges,
  className,
}: {
  badges: ReadonlyArray<DiskArtBadge>
  className?: string
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const [visibleCount, setVisibleCount] = useState(badges.length)

  useLayoutEffect(() => {
    const row = rowRef.current
    const measure = measureRef.current
    if (!row || !measure) return

    const update = () => {
      const widths = [
        ...measure.querySelectorAll<HTMLElement>("[data-badge-measure]"),
      ].map((node) => node.getBoundingClientRect().width)
      const overflowWidth =
        measure
          .querySelector<HTMLElement>("[data-overflow-measure]")
          ?.getBoundingClientRect().width ?? 0
      setVisibleCount(
        visibleDiskArtBadgeCount(
          widths,
          overflowWidth,
          row.clientWidth,
          DISK_ART_BADGE_ROW_GAP_PX
        )
      )
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(row)
    return () => observer.disconnect()
  }, [badges])

  const visible = badges.slice(0, visibleCount)
  const overflow = badges.slice(visibleCount)

  return (
    <div
      ref={rowRef}
      className={cn(
        "relative flex h-5 w-full flex-nowrap items-center justify-center gap-1 overflow-hidden",
        className
      )}
    >
      <div
        ref={measureRef}
        className="pointer-events-none invisible absolute flex flex-nowrap gap-1"
        aria-hidden
      >
        {badges.map((badge) => (
          <span key={badge} data-badge-measure className="inline-flex">
            <Badge variant="outline">{badge}</Badge>
          </span>
        ))}
        <span data-overflow-measure className="inline-flex">
          <Badge variant="outline">+{Math.max(badges.length, 1)}</Badge>
        </span>
      </div>
      {visible.map((badge) => (
        <DiskArtBadgeButton key={badge} badge={badge} />
      ))}
      {overflow.length > 0 ? <OverflowBadgeButton badges={overflow} /> : null}
    </div>
  )
}

export function DiskArtBadgeGlossary({ className }: { className?: string }) {
  return <DiskArtBadgeList badges={DISK_ART_BADGES} className={className} />
}

export function DiskArtNote({
  note,
  compact = false,
  className,
}: {
  note: DiskArtNoteData | null
  compact?: boolean
  className?: string
}) {
  if (!note) {
    if (!compact) return null
    return <div className={cn("h-5 w-full shrink-0", className)} aria-hidden />
  }
  const ringNote = note.note.includes(RING_ART_NOTE)
  return (
    <div
      className={cn(
        "flex w-full flex-col gap-1",
        compact && !ringNote && "h-5 shrink-0",
        compact && ringNote && "shrink-0",
        className
      )}
    >
      {note.badges.length > 0 ? (
        <DiskArtBadgeList badges={note.badges} compact={compact} />
      ) : compact && !ringNote ? (
        <div className="h-5 w-full" aria-hidden />
      ) : null}
      {ringNote ? (
        <p
          className={cn(
            "text-center leading-snug text-muted-foreground",
            compact ? "text-[11px]" : "text-sm"
          )}
        >
          {RING_ART_NOTE}
        </p>
      ) : null}
    </div>
  )
}

export function FromAboveSideViewNote({
  bodies,
  className,
}: {
  bodies: ReadonlyArray<{ name: string; kind: SizeBodyKind }>
  className?: string
}) {
  if (!bodiesNeedSideViewNote(bodies)) return null
  return (
    <p className={cn("text-xs leading-snug text-muted-foreground", className)}>
      {SIDE_VIEW_FROM_ABOVE_NOTE}
    </p>
  )
}
