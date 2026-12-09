/** Names for integers 0–19 */
const ZERO_TO_NINETEEN = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
] as const

/** Names for tens 20, 30, … 90 */
const TENS = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
] as const

function under100(n: number): string {
  if (n < 20) return ZERO_TO_NINETEEN[n]!
  const ten = Math.floor(n / 10)
  const one = n % 10
  if (one === 0) return TENS[ten]!
  return `${TENS[ten]}-${ZERO_TO_NINETEEN[one]}`
}

function under1000(n: number): string {
  if (n === 0) return ""
  if (n < 100) return under100(n)
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  const head = `${ZERO_TO_NINETEEN[hundreds]} hundred`
  if (rest === 0) return head
  return `${head} ${under100(rest)}`
}

/** Short-scale names for each group of three digits, starting at thousands. */
const THOUSAND_SCALES = [
  "thousand",
  "million",
  "billion",
  "trillion",
  "quadrillion",
  "quintillion",
  "sextillion",
  "septillion",
  "octillion",
  "nonillion",
  "decillion",
  "undecillion",
  "duodecillion",
] as const

/**
 * Lowercase English words for a non-negative integer written as digits.
 * Groups of three use the short scale, so values past a billion stay exact.
 */
export function spokenIntegerDigitsEnUs(digits: string): string {
  const cleaned = digits.replace(/\D/g, "").replace(/^0+(?=\d)/, "")
  if (cleaned === "" || cleaned === "0") return "zero"

  const groups: number[] = []
  for (let end = cleaned.length; end > 0; end -= 3) {
    const start = Math.max(0, end - 3)
    groups.unshift(Number(cleaned.slice(start, end)))
  }

  const parts: string[] = []
  for (let index = 0; index < groups.length; index += 1) {
    const value = groups[index] ?? 0
    if (value === 0) continue
    const scaleIndex = groups.length - 1 - index
    const words = under1000(value)
    if (scaleIndex === 0) {
      parts.push(words)
      continue
    }
    const scale = THOUSAND_SCALES[scaleIndex - 1]
    parts.push(scale ? `${words} ${scale}` : words)
  }

  return parts.join(" ")
}

/** Non‑negative integers only; fits Solar System diameter magnitudes. */
function integerToEnglishWordsNonNegative(n: number): string {
  if (n === 0) return "zero"

  const parts: string[] = []
  let remaining = n

  const billions = Math.floor(remaining / 1_000_000_000)
  if (billions > 0) {
    parts.push(`${under1000(billions)} billion`)
    remaining %= 1_000_000_000
  }

  const millions = Math.floor(remaining / 1_000_000)
  if (millions > 0) {
    parts.push(`${under1000(millions)} million`)
    remaining %= 1_000_000
  }

  const thousands = Math.floor(remaining / 1000)
  if (thousands > 0) {
    parts.push(`${under1000(thousands)} thousand`)
    remaining %= 1000
  }

  if (remaining > 0) {
    parts.push(under1000(remaining))
  }

  return parts.join(" ")
}

/**
 * Lowercase English words for `n`, using the same rounding as
 * `toLocaleString("en-US", { maximumFractionDigits: 1 })` without grouping.
 */
export function spokenNumberEnUsMaxOneDecimal(n: number): string {
  if (!Number.isFinite(n)) return ""

  const formatted = n.toLocaleString("en-US", {
    maximumFractionDigits: 1,
    useGrouping: false,
  })

  const dot = formatted.indexOf(".")
  const intRaw = dot === -1 ? formatted : formatted.slice(0, dot)
  const decRaw = dot === -1 ? undefined : formatted.slice(dot + 1)
  const intNum = Number.parseInt(intRaw, 10)

  let words = integerToEnglishWordsNonNegative(intNum)

  if (decRaw !== undefined && decRaw !== "") {
    const tenth = Number.parseInt(decRaw.charAt(0), 10)
    if (Number.isFinite(tenth) && tenth !== 0) {
      words += ` point ${ZERO_TO_NINETEEN[tenth]}`
    }
  }

  return words
}

/**
 * Lowercase English words matching an en-US numeric display string (as shown in UI).
 * Each digit after the decimal is spoken separately (`3.72` → `three point seven two`).
 */
export function spokenNumberEnUsFromEnUsDisplay(display: string): string {
  const trimmed = display.trim()
  if (trimmed === "" || trimmed === "—") return ""

  const noCommas = trimmed.replace(/,/g, "")
  const dot = noCommas.indexOf(".")
  const intRaw = dot === -1 ? noCommas : noCommas.slice(0, dot)
  const decRaw = dot === -1 ? "" : noCommas.slice(dot + 1)

  if (intRaw === "" || !/^\d+$/.test(intRaw)) return ""

  const intNum = Number.parseInt(intRaw, 10)
  if (!Number.isFinite(intNum)) return ""

  let words = integerToEnglishWordsNonNegative(intNum)

  if (decRaw !== "") {
    if (!/^\d+$/.test(decRaw)) return ""
    const digitWords = [...decRaw].map((ch) => {
      const d = Number.parseInt(ch, 10)
      return ZERO_TO_NINETEEN[d]!
    })
    words += ` point ${digitWords.join(" ")}`
  }

  return words
}
