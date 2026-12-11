import { useSyncExternalStore } from "react"

type SidebarInsets = { left: number; right: number }

const SERVER_INSETS: SidebarInsets = { left: 0, right: 0 }

/** Horizontal overlap between a viewport rect and fixed sidebar panels. */
export function measureSidebarOverlapCssPx(
  viewportRect: DOMRect
): SidebarInsets {
  let left = 0
  let right = 0
  if (viewportRect.width <= 0 || viewportRect.height <= 0) {
    return { left: 0, right: 0 }
  }

  const nodes = document.querySelectorAll<HTMLElement>(
    '[data-slot="sidebar-container"], [data-slot="sidebar"][data-mobile="true"]'
  )
  for (const el of nodes) {
    const pr = el.getBoundingClientRect()
    if (pr.width < 2 || pr.height < 2) continue

    const iy0 = Math.max(viewportRect.top, pr.top)
    const iy1 = Math.min(viewportRect.bottom, pr.bottom)
    if (iy1 - iy0 < 24) continue

    const ix0 = Math.max(viewportRect.left, pr.left)
    const ix1 = Math.min(viewportRect.right, pr.right)
    if (ix1 <= ix0) continue

    const sideAttr = el.getAttribute("data-side")
    if (sideAttr === "left") {
      left = Math.max(left, ix1 - viewportRect.left)
    } else if (sideAttr === "right") {
      right = Math.max(right, viewportRect.right - ix0)
    } else {
      const panelMid = (pr.left + pr.right) / 2
      const viewportMid = (viewportRect.left + viewportRect.right) / 2
      if (panelMid < viewportMid) {
        left = Math.max(left, ix1 - viewportRect.left)
      } else {
        right = Math.max(right, viewportRect.right - ix0)
      }
    }
  }

  return { left, right }
}

function measureViewportSidebarInsets(): SidebarInsets {
  if (typeof window === "undefined") return SERVER_INSETS
  return measureSidebarOverlapCssPx(
    new DOMRect(0, 0, window.innerWidth, window.innerHeight)
  )
}

let currentInsets: SidebarInsets = SERVER_INSETS
let insetsMeasured = false
const insetListeners = new Set<() => void>()
let insetWatchStarted = false
let insetFrame = 0

function getInsetSnapshot(): SidebarInsets {
  if (!insetsMeasured && typeof window !== "undefined") {
    currentInsets = measureViewportSidebarInsets()
    insetsMeasured = true
  }
  return currentInsets
}

function emitInsets(next: SidebarInsets) {
  if (next.left === currentInsets.left && next.right === currentInsets.right) {
    return
  }
  currentInsets = next
  for (const listener of insetListeners) listener()
}

function scheduleInsetMeasure() {
  if (typeof window === "undefined") return
  cancelAnimationFrame(insetFrame)
  insetFrame = requestAnimationFrame(() => {
    emitInsets(measureViewportSidebarInsets())
  })
}

function onInsetTransitionEnd(event: Event) {
  const target = event.target
  if (!(target instanceof Element)) return
  if (
    target.closest(
      '[data-slot="sidebar-container"], [data-slot="sidebar"][data-mobile="true"]'
    )
  ) {
    scheduleInsetMeasure()
  }
}

function ensureInsetWatch() {
  if (insetWatchStarted || typeof window === "undefined") return
  insetWatchStarted = true
  window.addEventListener("resize", scheduleInsetMeasure)
  document.addEventListener("transitionend", onInsetTransitionEnd)
  const observer = new MutationObserver(scheduleInsetMeasure)
  observer.observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-state", "data-collapsible", "data-side"],
  })
  scheduleInsetMeasure()
}

function getServerInsetSnapshot(): SidebarInsets {
  return SERVER_INSETS
}

function subscribeInsets(listener: () => void) {
  insetListeners.add(listener)
  ensureInsetWatch()
  return () => {
    insetListeners.delete(listener)
  }
}

/** Live left/right insets (CSS px) for fixed overlays that should sit between open sidebars. */
export function useSidebarHorizontalInsetPx(): SidebarInsets {
  return useSyncExternalStore(
    subscribeInsets,
    getInsetSnapshot,
    getServerInsetSnapshot
  )
}
