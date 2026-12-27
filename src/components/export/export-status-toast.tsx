import { X } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  animationExportEtaLabel,
  animationExportMetaLabel,
  animationExportPhaseLabel,
  animationPercent,
  animationQueueSummary,
  animationResultTitle,
  type AnimationExportJob,
  type AnimationExportResult,
} from "@/lib/export/export-queue"
import { cn } from "@/lib/utils"

export function ExportStatusToast({
  current,
  waiting,
  result,
  onDismiss,
}: {
  current: AnimationExportJob | null
  waiting: AnimationExportJob[]
  result: AnimationExportResult | null
  onDismiss: () => void
}) {
  const [now, setNow] = useState(() => Date.now())

  const currentId = current?.id ?? null

  useEffect(() => {
    if (!currentId) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [currentId])

  if (!current && !result) return null

  const busy = current != null
  const percent = current ? animationPercent(current.progress) : 100
  const queueLine = animationQueueSummary(waiting)
  const etaLabel = current ? animationExportEtaLabel(current, now) : null

  return (
    <div
      className={cn(
        "fixed right-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border bg-card p-4 text-card-foreground shadow-lg",
        "bottom-[max(1rem,env(safe-area-inset-bottom))] max-md:bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
      )}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          {current ? (
            <>
              <p className="font-heading text-sm font-semibold">
                Packaging {current.item.title}
              </p>
              <p className="text-sm text-muted-foreground">
                {animationExportPhaseLabel(current)}
              </p>
              <p className="text-xs text-muted-foreground">
                {animationExportMetaLabel(current)}
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-[width] duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="text-xs font-medium">{percent}%</p>
              {etaLabel ? (
                <p className="text-xs text-muted-foreground">{etaLabel}</p>
              ) : null}
              {queueLine ? (
                <div className="space-y-1">
                  <p className="text-xs font-medium">{queueLine}</p>
                  <ul className="space-y-0.5 text-xs text-muted-foreground">
                    {waiting.map((job) => (
                      <li key={job.id}>{job.item.title}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="text-xs leading-relaxed text-muted-foreground">
                Keep this tab open until the download starts. You can keep using
                the site.
              </p>
            </>
          ) : result ? (
            <>
              <p className="font-heading text-sm font-semibold">
                {animationResultTitle(result)}
              </p>
              {result.failed.length > 0 ? (
                <ul className="space-y-1 text-xs text-destructive">
                  {result.failed.map((entry) => (
                    <li key={`${entry.title}:${entry.error}`}>
                      {entry.title}: {entry.error}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">
                  The file should appear in your downloads.
                </p>
              )}
            </>
          ) : null}
        </div>
        {busy ? null : (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onDismiss}
          >
            <X className="size-4" />
            <span className="sr-only">Dismiss export status</span>
          </Button>
        )}
      </div>
    </div>
  )
}
