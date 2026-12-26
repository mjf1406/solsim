import { useCallback, useEffect, useState } from "react"

import type { MoonSkyView } from "@/lib/solar-system/moon/moon-phase-model"
import {
  readStoredMoonSkyView,
  writeStoredMoonSkyView,
} from "@/lib/solar-system/moon/moon-sky-view"

/**
 * Both / Northern / Southern. URL wins when it names a hemisphere.
 * A bare URL restores the choice saved on this browser.
 */
export function useMoonSkyView(options: {
  urlView: "north" | "south" | undefined
  publish: (view: MoonSkyView) => void
}): {
  view: MoonSkyView
  setView: (view: MoonSkyView) => void
} {
  const { urlView, publish } = options
  const [view, setViewState] = useState<MoonSkyView>(
    () => urlView ?? readStoredMoonSkyView()
  )

  useEffect(() => {
    if (urlView) {
      setViewState(urlView)
      writeStoredMoonSkyView(urlView)
      return
    }
    const stored = readStoredMoonSkyView()
    setViewState(stored)
    if (stored === "north" || stored === "south") publish(stored)
  }, [urlView, publish])

  useEffect(() => {
    if (typeof window === "undefined") return
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "solsim:moon-sky-view:v1") return
      if (urlView) return
      setViewState(readStoredMoonSkyView())
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [urlView])

  const setView = useCallback(
    (next: MoonSkyView) => {
      setViewState(next)
      writeStoredMoonSkyView(next)
      publish(next)
    },
    [publish]
  )

  return { view, setView }
}
