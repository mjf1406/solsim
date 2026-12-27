import { useEffect, useState } from "react"

function readDarkTheme(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
  )
}

/** Tracks the resolved site theme from the `dark` class on `<html>`. */
export function useDarkTheme(): boolean {
  const [dark, setDark] = useState(readDarkTheme)

  useEffect(() => {
    const root = document.documentElement
    const update = () => setDark(root.classList.contains("dark"))
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  return dark
}
