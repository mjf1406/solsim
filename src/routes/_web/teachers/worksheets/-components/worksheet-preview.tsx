import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"

import { cn } from "@/lib/utils"

const PREVIEW_SCALE_VAR = "--worksheet-preview-scale"
const CSS_PX_PER_MM = 96 / 25.4

export function sheetWidthPx(sheetWidthMm: number): number {
  return sheetWidthMm * CSS_PX_PER_MM
}

export function worksheetPreviewScale(
  containerWidthPx: number,
  sheetWidthPxValue: number
): number {
  if (!(containerWidthPx > 0) || !(sheetWidthPxValue > 0)) return 1
  const available = Math.max(containerWidthPx - 2, 1)
  return Math.min(1, available / sheetWidthPxValue)
}

export function WorksheetPrintArea({
  sheetWidthMm,
  children,
  className,
}: {
  sheetWidthMm: number
  children: ReactNode
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    const update = () => {
      const page = container.querySelector(".worksheet-print-page")
      const measured =
        page instanceof HTMLElement && page.offsetWidth > 0
          ? page.offsetWidth
          : sheetWidthPx(sheetWidthMm)
      setScale(worksheetPreviewScale(container.clientWidth, measured))
    }

    const observer = new ResizeObserver(update)
    observer.observe(container)
    window.addEventListener("resize", update)
    update()
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", update)
    }
  }, [sheetWidthMm])

  return (
    <div
      ref={containerRef}
      className={cn(
        "worksheet-print-area flex w-full min-w-0 flex-col items-center gap-6",
        className
      )}
      style={{ [PREVIEW_SCALE_VAR]: scale } as CSSProperties}
    >
      {children}
    </div>
  )
}

export function WorksheetPreviewFrame({
  widthMm,
  heightMm,
  children,
}: {
  widthMm: number
  heightMm: number
  children: ReactNode
}) {
  return (
    <div
      className="worksheet-preview-frame relative shrink-0"
      style={{
        width: `calc(${widthMm}mm * var(${PREVIEW_SCALE_VAR}, 1))`,
        height: `calc(${heightMm}mm * var(${PREVIEW_SCALE_VAR}, 1))`,
      }}
    >
      <div
        className="worksheet-preview-scale absolute top-0 left-0"
        style={{
          transform: `scale(var(${PREVIEW_SCALE_VAR}, 1))`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  )
}
