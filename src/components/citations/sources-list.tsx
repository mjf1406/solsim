import { ChevronUp, ExternalLink } from "lucide-react"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  citationsFor,
  type Citation,
  type CitationId,
} from "@/lib/citations/registry"
import { cn } from "@/lib/utils"

function SourceLink({
  citation,
  compact = false,
}: {
  citation: Citation
  compact?: boolean
}) {
  return (
    <li className={compact ? "leading-snug" : "leading-relaxed"}>
      <a
        href={citation.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-link underline underline-offset-2 hover:text-link/90"
      >
        {citation.publisher}: {citation.title}
        <ExternalLink aria-hidden className="size-3.5 shrink-0" />
        <span className="sr-only">(opens in new tab)</span>
      </a>
      {citation.asOf ? (
        <span className="text-muted-foreground"> · as of {citation.asOf}</span>
      ) : null}
      {citation.note && !compact ? (
        <p className="mt-0.5 text-sm text-muted-foreground">{citation.note}</p>
      ) : null}
    </li>
  )
}

export function SourcesList({
  citationIds,
  simplifications,
  compact = false,
  showAllLink = true,
  className,
}: {
  citationIds: readonly CitationId[]
  simplifications?: readonly string[]
  compact?: boolean
  showAllLink?: boolean
  className?: string
}) {
  const citations = citationsFor(citationIds)
  if (citations.length === 0 && (simplifications?.length ?? 0) === 0) {
    return null
  }
  return (
    <div className={cn("space-y-2", className)}>
      {citations.length > 0 ? (
        <ul className={cn("space-y-1.5", compact ? "text-xs" : "text-sm")}>
          {citations.map((citation) => (
            <SourceLink
              key={citation.id}
              citation={citation}
              compact={compact}
            />
          ))}
        </ul>
      ) : null}
      {simplifications && simplifications.length > 0 ? (
        <div className={compact ? "text-xs" : "text-sm"}>
          <p className="font-medium">Model notes</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground">
            {simplifications.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {showAllLink ? (
        <p className={compact ? "text-xs" : "text-sm"}>
          <Link
            to="/sources"
            className="text-link underline underline-offset-2"
          >
            All sources
          </Link>
        </p>
      ) : null}
    </div>
  )
}

export function SourcesPopoverButton({
  citationIds,
  simplifications,
  className,
  tone = "default",
}: {
  citationIds: readonly CitationId[]
  simplifications?: readonly string[]
  className?: string
  tone?: "default" | "lesson"
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          className={cn(
            tone === "lesson" &&
              "h-6 px-2 text-xs text-white/70 hover:bg-white/10 hover:text-white",
            className
          )}
        >
          Sources
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className={cn(
          "w-[min(calc(100vw-2rem),22rem)]",
          tone === "lesson" &&
            "border border-white/15 bg-[#0f172a] text-white ring-white/10"
        )}
      >
        <p className="mb-2 font-heading text-sm font-semibold">Sources</p>
        <SourcesList
          citationIds={citationIds}
          simplifications={simplifications}
          compact
          className={tone === "lesson" ? "text-white/85" : undefined}
        />
      </PopoverContent>
    </Popover>
  )
}

export function SourcesSection({
  citationIds,
  simplifications,
  title = "Sources and model notes",
}: {
  citationIds: readonly CitationId[]
  simplifications?: readonly string[]
  title?: string
}) {
  return (
    <Collapsible
      defaultOpen={false}
      className="group/sources-collapsible rounded-xl border border-sidebar-border bg-sidebar/40 px-2 py-2"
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
        <CollapsibleTrigger
          className={cn(
            "ml-auto flex size-8 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground ring-sidebar-ring outline-none",
            "hover:bg-sidebar-accent/60 focus-visible:ring-2"
          )}
        >
          <ChevronUp
            aria-hidden
            className="size-4 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/sources-collapsible:rotate-180"
          />
          <span className="sr-only">Toggle {title}</span>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="border-t border-sidebar-border/80 px-1 pt-3 pb-1">
        <SourcesList
          citationIds={citationIds}
          simplifications={simplifications}
          compact
        />
      </CollapsibleContent>
    </Collapsible>
  )
}

export function CitationInlineLink({
  citationId,
  label,
}: {
  citationId: CitationId
  label?: string
}) {
  const citation = citationsFor([citationId])[0]
  if (!citation) return null
  return (
    <a
      href={citation.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-link underline underline-offset-2 hover:text-link/90"
    >
      {label ?? `${citation.publisher} — ${citation.title}`}
      <ExternalLink aria-hidden className="size-3.5 shrink-0 text-link" />
      <span className="sr-only">(opens in new tab)</span>
    </a>
  )
}
