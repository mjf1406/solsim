type Listener = () => void

let exportPixelRatio: number | null = null
const listeners = new Set<Listener>()

export function getExportPixelRatio(): number | null {
  return exportPixelRatio
}

export function setExportPixelRatio(ratio: number | null): void {
  const next =
    ratio != null && Number.isFinite(ratio) && ratio > 0 ? ratio : null
  if (exportPixelRatio === next) return
  exportPixelRatio = next
  for (const listener of listeners) listener()
}

export function subscribeExportPixelRatio(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Live pages keep their cap. Export can raise the backing store up to 4. */
export function canvasBackingDpr(liveCap: number): number {
  if (typeof window === "undefined") return 1
  const live = window.devicePixelRatio ?? 1
  const safeLive = live > 0 && Number.isFinite(live) ? live : 1
  const cappedLive = Math.min(safeLive, liveCap)
  if (exportPixelRatio == null) return cappedLive
  return Math.min(Math.max(cappedLive, exportPixelRatio), 4)
}

export async function withExportPixelRatio<T>(
  ratio: number,
  work: () => Promise<T>
): Promise<T> {
  setExportPixelRatio(ratio)
  try {
    return await work()
  } finally {
    setExportPixelRatio(null)
  }
}
