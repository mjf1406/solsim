import { Link } from "@tanstack/react-router"

import { BodyDisk } from "@/components/solar-system/body-disk"
import { DiskArtNote } from "@/components/solar-system/disk-art-note"
import { Button } from "@/components/ui/button"
import { useDarkTheme } from "@/hooks/use-dark-theme"
import { EXPORT_TOPIC_LABEL, type ExportCatalogItem } from "@/lib/export/types"
import { diskArtNoteForSrc } from "@/lib/solar-system/disk-art-notes"

import { ExportDownloadButton } from "./export-download-button"

export function ExportCard({
  item,
  busy,
  queued = false,
  progress,
  actionsDisabled,
  onDownload,
  onCopy,
}: {
  item: ExportCatalogItem
  busy: boolean
  queued?: boolean
  progress: number
  actionsDisabled: boolean
  onDownload: () => void
  onCopy?: () => void
}) {
  const darkTheme = useDarkTheme()
  const symbol = item.id.startsWith("art-symbol-")
  const artNote = item.artSrc ? diskArtNoteForSrc(item.artSrc) : null
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm">
      <div
        className={
          darkTheme
            ? "relative aspect-video overflow-hidden bg-[#020617]"
            : "relative aspect-video overflow-hidden bg-white"
        }
      >
        {item.artSrc && item.artRings ? (
          <div className="flex h-full w-full items-center justify-center p-6">
            <BodyDisk
              src={item.artSrc}
              fit="rings"
              className="h-full max-h-full w-auto max-w-full"
            />
          </div>
        ) : item.artSrc ? (
          <img
            src={item.artSrc}
            alt=""
            className={
              symbol && darkTheme
                ? "h-full w-full object-contain p-6 brightness-110 invert"
                : "h-full w-full object-contain p-6"
            }
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <p
              className={
                darkTheme
                  ? "font-heading text-sm font-medium text-slate-100"
                  : "font-heading text-sm font-medium text-slate-900"
              }
            >
              {item.title}
            </p>
            <p
              className={
                darkTheme ? "text-xs text-slate-400" : "text-xs text-slate-500"
              }
            >
              {EXPORT_TOPIC_LABEL[item.topic]}
              {item.kind === "animation" ? " animation" : " diagram"}
            </p>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h2 className="font-heading text-base font-semibold">{item.title}</h2>
          <p className="text-xs text-muted-foreground">
            {item.kind === "animation" ? "Animation" : "Still image"}
            {item.license === "by-sa-4.0"
              ? " · CC BY-SA 4.0"
              : " · CC BY-NC 4.0"}
          </p>
          <DiskArtNote note={artNote} className="mt-2" />
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          <ExportDownloadButton
            busy={busy}
            queued={queued}
            progress={progress}
            disabled={actionsDisabled}
            busyLabel={item.kind === "animation" ? undefined : "Preparing…"}
            onClick={onDownload}
          />
          {onCopy ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={actionsDisabled}
              onClick={onCopy}
            >
              Copy image
            </Button>
          ) : null}
          {item.customizable ? (
            <Button type="button" size="sm" variant="outline" asChild>
              <Link
                to="/teachers/diagrams/$itemId"
                params={{ itemId: item.id }}
              >
                Customize
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
