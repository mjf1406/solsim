import { useEffect, useState } from "react"

export type TravelCraftImageStatus = "loading" | "ready" | "missing"

const statusBySrc = new Map<
  string,
  Exclude<TravelCraftImageStatus, "loading">
>()

/** Loads a craft bitmap once per path. Missing files stay on the disc fallback. */
export function useTravelCraftImage(src: string): TravelCraftImageStatus {
  const [status, setStatus] = useState<TravelCraftImageStatus>(
    () => statusBySrc.get(src) ?? "loading"
  )

  useEffect(() => {
    const known = statusBySrc.get(src)
    if (known) {
      setStatus(known)
      return
    }

    let cancel = false
    const img = new Image()
    img.onload = () => {
      statusBySrc.set(src, "ready")
      if (!cancel) setStatus("ready")
    }
    img.onerror = () => {
      statusBySrc.set(src, "missing")
      if (!cancel) setStatus("missing")
    }
    img.src = src
    return () => {
      cancel = true
    }
  }, [src])

  return status
}
