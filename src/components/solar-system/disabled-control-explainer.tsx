import { useEffect, useRef, useState, type ReactNode } from "react"
import { CircleHelp } from "lucide-react"

import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"

const CLOSE_DELAY_MS = 120

/**
 * Wraps a disabled control so hover and click can explain why it is off.
 * The control itself ignores pointer events while disabled, so the wrapper
 * receives them. An optional help icon opens the same text.
 */
export function DisabledControlExplainer({
  explanation,
  showHelp = false,
  helpLabel = "Why every moon is off",
  children,
}: {
  explanation: string
  showHelp?: boolean
  helpLabel?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const pinnedRef = useRef(false)
  const closeTimerRef = useRef<number | null>(null)

  const clearCloseTimer = () => {
    if (closeTimerRef.current == null) return
    window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = null
  }

  useEffect(() => clearCloseTimer, [])

  const openFromHover = () => {
    clearCloseTimer()
    setOpen(true)
  }

  const scheduleClose = () => {
    if (pinnedRef.current) return
    clearCloseTimer()
    closeTimerRef.current = window.setTimeout(() => {
      if (!pinnedRef.current) setOpen(false)
    }, CLOSE_DELAY_MS)
  }

  const pinOpen = () => {
    pinnedRef.current = true
    clearCloseTimer()
    setOpen(true)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) pinnedRef.current = false
      }}
    >
      <PopoverAnchor asChild>
        <div
          className="inline-flex items-center gap-1"
          onPointerEnter={openFromHover}
          onPointerLeave={scheduleClose}
        >
          <span className="inline-flex cursor-not-allowed" onClick={pinOpen}>
            {children}
          </span>
          {showHelp ? (
            <button
              type="button"
              aria-label={helpLabel}
              className="flex size-8 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground ring-sidebar-ring outline-none hover:bg-sidebar-accent/60 focus-visible:ring-2"
              onClick={pinOpen}
            >
              <CircleHelp
                aria-hidden
                className="size-4 text-sidebar-foreground/70"
              />
            </button>
          ) : null}
        </div>
      </PopoverAnchor>
      <PopoverContent
        side="left"
        align="end"
        className="border border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-sm"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onPointerEnter={openFromHover}
        onPointerLeave={scheduleClose}
      >
        <p className="text-sm leading-snug">{explanation}</p>
      </PopoverContent>
    </Popover>
  )
}
