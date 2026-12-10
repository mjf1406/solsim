import { useCallback, useEffect, useState } from "react"

import type { ReadingUnitSystem } from "@/components/reading/reading-number-button"

const STORAGE_KEY = "solsim:reading-unit-system:v1"

function readStoredUnitSystem(): ReadingUnitSystem {
  if (typeof window === "undefined") return "metric"
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw === "imperial" ? "imperial" : "metric"
  } catch {
    return "metric"
  }
}

/** Metric or imperial choice for spoken sizes. Saved on this browser. */
export function useReadingUnitSystem(): {
  unitSystem: ReadingUnitSystem
  setUnitSystem: (system: ReadingUnitSystem) => void
} {
  const [unitSystem, setUnitSystemState] =
    useState<ReadingUnitSystem>(readStoredUnitSystem)

  useEffect(() => {
    if (typeof window === "undefined") return
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      setUnitSystemState(readStoredUnitSystem())
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const setUnitSystem = useCallback((system: ReadingUnitSystem) => {
    setUnitSystemState(system)
    try {
      window.localStorage.setItem(STORAGE_KEY, system)
    } catch {
      /* localStorage unavailable; in-memory only */
    }
  }, [])

  return { unitSystem, setUnitSystem }
}
