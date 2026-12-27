import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function ExportDownloadButton({
  busy,
  queued = false,
  progress,
  disabled,
  size = "sm",
  idleLabel = "Download",
  busyLabel,
  onClick,
}: {
  busy: boolean
  queued?: boolean
  progress: number
  disabled?: boolean
  size?: "sm" | "default"
  idleLabel?: string
  busyLabel?: string
  onClick: () => void
}) {
  const percent = Math.max(0, Math.min(100, Math.round(progress * 100)))
  const locked = busy || queued

  return (
    <Button
      type="button"
      size={size}
      disabled={disabled || locked}
      onClick={onClick}
      className={cn("relative overflow-hidden", locked && "min-w-32")}
      aria-live={locked ? "polite" : undefined}
    >
      {busy ? (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 bg-primary-foreground/20"
          style={{ width: `${percent}%` }}
        />
      ) : null}
      <span className="relative">
        {queued
          ? "Queued"
          : busy
            ? (busyLabel ?? `Packaging ${percent}%`)
            : idleLabel}
      </span>
    </Button>
  )
}
