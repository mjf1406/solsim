import { useState } from "react"

/** Shared by the size and distance toolbars so the choice stays the same. */
export const SYMBOL_BAR_ICON_MODE_KEY = "solsim.symbolBarIconMode"

export type SymbolBarIconMode = "art" | "symbol"

function readSymbolBarIconMode(): SymbolBarIconMode {
  if (typeof window === "undefined") return "art"
  try {
    const raw = window.localStorage.getItem(SYMBOL_BAR_ICON_MODE_KEY)
    return raw === "symbol" ? "symbol" : "art"
  } catch {
    return "art"
  }
}

function writeSymbolBarIconMode(mode: SymbolBarIconMode): void {
  try {
    window.localStorage.setItem(SYMBOL_BAR_ICON_MODE_KEY, mode)
  } catch {
    /* localStorage unavailable; in-memory only */
  }
}

export function useSymbolBarIconMode(): [
  SymbolBarIconMode,
  (mode: SymbolBarIconMode) => void,
] {
  const [iconMode, setIconMode] = useState<SymbolBarIconMode>(
    readSymbolBarIconMode
  )
  return [
    iconMode,
    (mode) => {
      setIconMode(mode)
      writeSymbolBarIconMode(mode)
    },
  ]
}
