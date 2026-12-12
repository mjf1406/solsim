import { spokenNumberEnUsFromEnUsDisplay } from "@/lib/reading/spoken-number-en-us"

export type SpokenMeasure = {
  display: string
  spoken: string
}

function measure(
  value: number,
  unit: string,
  fractionDigits: number
): SpokenMeasure {
  const text = value.toLocaleString("en-US", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: 0,
  })
  const words = spokenNumberEnUsFromEnUsDisplay(text)
  const spokenCore = words ? `${words} ${unit}` : `${text} ${unit}`
  return {
    display: `${text} ${unit}`,
    spoken: spokenCore.charAt(0).toUpperCase() + spokenCore.slice(1),
  }
}

function rounded(value: number, digits: number): number {
  const scale = 10 ** digits
  return Math.round(value * scale) / scale
}

/** Time for one orbit or one spin, in student language. */
export function lessonPeriod(seconds: number): SpokenMeasure {
  if (!(seconds > 0) || !Number.isFinite(seconds)) {
    return { display: "an unknown time", spoken: "an unknown time" }
  }
  const minutes = seconds / 60
  if (minutes < 120) {
    const n = Math.max(1, Math.round(minutes))
    return measure(n, n === 1 ? "minute" : "minutes", 0)
  }
  const hours = seconds / 3600
  if (hours < 48) {
    const n = hours < 10 ? rounded(hours, 1) : Math.round(hours)
    return measure(n, n === 1 ? "hour" : "hours", Number.isInteger(n) ? 0 : 1)
  }
  const days = seconds / 86_400
  if (days < 500) {
    const n = days < 10 ? rounded(days, 1) : Math.round(days)
    return measure(n, n === 1 ? "day" : "days", Number.isInteger(n) ? 0 : 1)
  }
  const years = rounded(days / 365.25, 1)
  return measure(
    years,
    years === 1 ? "year" : "years",
    Number.isInteger(years) ? 0 : 1
  )
}

export function lessonSpeed(kmPerSec: number): SpokenMeasure {
  const digits = kmPerSec < 1 ? 2 : kmPerSec < 10 ? 1 : 0
  const n = rounded(kmPerSec, digits)
  const unit = n === 1 ? "kilometer per second" : "kilometers per second"
  return measure(n, unit, digits)
}

export function lessonAngle(degrees: number): SpokenMeasure {
  const digits = degrees >= 10 ? 0 : 1
  const n = rounded(degrees, digits)
  const unit = n === 1 ? "degree" : "degrees"
  return measure(n, unit, digits)
}

/** Eccentricity for a sentence. Not a unit, so there is nothing to switch. */
export function formatEccentricity(value: number): string {
  if (!Number.isFinite(value) || value < 0.001) return "nearly 0"
  if (value < 0.01) {
    return value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "")
  }
  return value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "")
}

/** "2.5" or "190" for a comparison such as "2.5 times farther". */
export function formatTimes(ratio: number): string {
  if (!Number.isFinite(ratio) || !(ratio > 0)) return ""
  if (ratio >= 10) return Math.round(ratio).toLocaleString("en-US")
  const n = rounded(ratio, 1)
  return Number.isInteger(n)
    ? n.toLocaleString("en-US")
    : n.toLocaleString("en-US", {
        maximumFractionDigits: 1,
        minimumFractionDigits: 1,
      })
}
