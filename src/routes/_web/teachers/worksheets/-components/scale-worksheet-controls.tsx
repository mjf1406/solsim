import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"

import type { WorksheetPrintMode } from "../-types"
import type { WorksheetSunArt, WorksheetUnitSystem } from "../-scale-math"

export function ScaleWorksheetControls({
  papers,
  paperId,
  onPaperId,
  system,
  onSystem,
  art,
  onArt,
  mode,
  onMode,
  onPrint,
  children,
}: {
  papers: readonly { id: string; label: string }[]
  paperId: string
  onPaperId: (id: string) => void
  system: WorksheetUnitSystem
  onSystem: (system: WorksheetUnitSystem) => void
  art: WorksheetSunArt
  onArt: (art: WorksheetSunArt) => void
  mode: WorksheetPrintMode
  onMode: (mode: WorksheetPrintMode) => void
  onPrint: (mode: WorksheetPrintMode) => void
  children?: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm">
      <div className="flex flex-wrap gap-2">
        {papers.map((paper) => (
          <Button
            key={paper.id}
            type="button"
            size="sm"
            variant={paperId === paper.id ? "default" : "outline"}
            onClick={() => onPaperId(paper.id)}
          >
            {paper.label}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={system === "metric" ? "default" : "outline"}
          onClick={() => onSystem("metric")}
        >
          Metric
        </Button>
        <Button
          type="button"
          size="sm"
          variant={system === "imperial" ? "default" : "outline"}
          onClick={() => onSystem("imperial")}
        >
          Imperial
        </Button>
        <Button
          type="button"
          size="sm"
          variant={art === "outline" ? "default" : "outline"}
          onClick={() => onArt("outline")}
        >
          Sun outline
        </Button>
        <Button
          type="button"
          size="sm"
          variant={art === "full" ? "default" : "outline"}
          onClick={() => onArt("full")}
        >
          Sun art
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "student" ? "default" : "outline"}
          onClick={() => onMode("student")}
        >
          Student sheet
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "key" ? "default" : "outline"}
          onClick={() => onMode("key")}
        >
          Answer key
        </Button>
      </div>
      {children}
      <p className="text-sm text-muted-foreground">
        Print landscape at 100%, not “fit to page”. Print the front, flip on the
        short edge, then print the back.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => onPrint("student")}>
          Print student sheet
        </Button>
        <Button type="button" variant="outline" onClick={() => onPrint("key")}>
          Print answer key
        </Button>
      </div>
    </section>
  )
}
