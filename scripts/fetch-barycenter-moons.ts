/**
 * Adds a `barycenter` field to natural satellites in solar_system_data.json.
 * Existing `center` and `elements` (planet-centered) are left unchanged.
 *
 * Usage:
 *   bun scripts/fetch-barycenter-moons.ts --systems 999
 *   bun scripts/fetch-barycenter-moons.ts --all
 */
import { copyFile, readFile, unlink, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

const DATA_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../public/data/solar_system_data.json"
)

/** Horizons system-barycenter code for each planet or dwarf host id. */
const BARYCENTER_BY_PARENT: Record<string, string> = {
  "399": "500@3",
  "499": "500@4",
  "599": "500@5",
  "699": "500@6",
  "799": "500@7",
  "899": "500@8",
  "999": "500@9",
}

const CONCURRENCY = 4
const PACE_MS = 200
const ATTEMPTS = 5

const REQUIRED_LABELS = [
  "EC",
  "QR",
  "IN",
  "OM",
  "W",
  "Tp",
  "N",
  "MA",
  "TA",
  "PR",
] as const

const LABEL_ORDER = [
  "EC",
  "QR",
  "IN",
  "OM",
  "W",
  "Tp",
  "N",
  "MA",
  "TA",
  "A",
  "AD",
  "PR",
] as const

type MoonRecord = {
  id: string
  name: string
  parent_id?: string | null
  center?: string | null
  elements?: unknown
  barycenter?: unknown
}

type Snapshot = {
  metadata: {
    elements_window?: {
      start?: string
      stop?: string
      step?: string
    }
  }
  categories: {
    moons?: MoonRecord[]
  }
}

type ElementsBlock = {
  epoch_jdtdb: number
  epoch_label: string
  e: number
  q_au: number
  a_au: number
  i_deg: number
  node_deg: number
  peri_deg: number
  mean_anomaly_deg: number
  true_anomaly_deg: number
  mean_motion_deg_per_day: number
  period_days: number
  Tp_jdtdb: number
  raw_labels: Record<string, string>
  periapsis_au: number
  apoapsis_au: number
}

type BarycenterField = {
  center: string
  elements: ElementsBlock
}

type Span = {
  id: string
  start: number
  end: number
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => {
    setTimeout(resolveSleep, ms)
  })
}

function usage(): void {
  console.error(
    "Usage: bun scripts/fetch-barycenter-moons.ts --systems 999,399\n" +
      "       bun scripts/fetch-barycenter-moons.ts --all"
  )
}

function parentIdsFromArgs(argv: readonly string[]): Set<string> {
  const all = argv.includes("--all")
  const systemsAt = argv.indexOf("--systems")
  if (all && systemsAt !== -1) {
    throw new Error("Use either --all or --systems, not both")
  }
  if (all) return new Set(Object.keys(BARYCENTER_BY_PARENT))
  if (systemsAt === -1) {
    usage()
    process.exit(1)
  }
  const raw = argv[systemsAt + 1]
  if (!raw || raw.startsWith("--")) {
    throw new Error("--systems needs a comma-separated list of parent ids")
  }
  const ids = raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "")
  if (ids.length === 0) {
    throw new Error("--systems needs a comma-separated list of parent ids")
  }
  for (const id of ids) {
    if (!BARYCENTER_BY_PARENT[id]) {
      throw new Error(`No Horizons barycenter code for parent ${id}`)
    }
  }
  return new Set(ids)
}

function skipString(text: string, quoteAt: number): number {
  for (let i = quoteAt + 1; i < text.length; i++) {
    if (text[i] === "\\") {
      i += 1
      continue
    }
    if (text[i] === '"') return i
  }
  throw new Error("Unterminated string in solar_system_data.json")
}

function endAfterBrace(text: string, openAt: number): number {
  let depth = 0
  for (let i = openAt; i < text.length; i++) {
    const char = text[i]
    if (char === '"') {
      i = skipString(text, i)
      continue
    }
    if (char === "{") depth += 1
    if (char === "}") {
      depth -= 1
      if (depth === 0) return i + 1
    }
  }
  throw new Error("Unbalanced brace in solar_system_data.json")
}

function moonSpans(text: string): Span[] {
  const keyAt = text.indexOf('\n    "moons": [')
  if (keyAt < 0) throw new Error("moons array not found")
  const arrayOpen = text.indexOf("[", keyAt)
  const spans: Span[] = []
  let depth = 0
  for (let i = arrayOpen; i < text.length; i++) {
    const char = text[i]
    if (char === '"') {
      i = skipString(text, i)
      continue
    }
    if (char === "{") {
      if (depth === 1) {
        const start = i
        const end = endAfterBrace(text, i)
        const head = text.slice(start, Math.min(end, start + 500))
        const id = head.match(/"id": "([^"]+)"/)
        if (!id) throw new Error("A moon object is missing id")
        spans.push({ id: id[1]!, start, end })
        i = end - 1
        continue
      }
      depth += 1
      continue
    }
    if (char === "[") {
      depth += 1
      continue
    }
    if (char === "]" || char === "}") {
      depth -= 1
      if (char === "]" && depth === 0) break
    }
  }
  return spans
}

function barycenterSnippet(field: BarycenterField): string {
  const json = JSON.stringify(field, null, 2)
  return json
    .split("\n")
    .map((line, index) =>
      index === 0 ? `        "barycenter": ${line}` : `        ${line}`
    )
    .join("\n")
}

function insertBeforeClose(objectText: string, snippet: string): string {
  const closeAt = objectText.lastIndexOf("}")
  let cursor = closeAt - 1
  while (cursor >= 0 && /\s/.test(objectText[cursor] ?? "")) cursor -= 1
  if (cursor < 0) throw new Error("Empty moon object")
  return (
    objectText.slice(0, cursor + 1) +
    ",\n" +
    snippet +
    objectText.slice(cursor + 1)
  )
}

function upsertBarycenter(objectText: string, field: BarycenterField): string {
  const snippet = barycenterSnippet(field)
  const marker = '\n        "barycenter":'
  const markerAt = objectText.indexOf(marker)
  if (markerAt < 0) return insertBeforeClose(objectText, snippet)
  const propStart = markerAt + 1
  const braceAt = objectText.indexOf("{", propStart)
  if (braceAt < 0) throw new Error("barycenter property is missing an object")
  const propEnd = endAfterBrace(objectText, braceAt)
  return objectText.slice(0, propStart) + snippet + objectText.slice(propEnd)
}

function applyFields(
  text: string,
  fields: ReadonlyMap<string, BarycenterField>
): string {
  const spans = moonSpans(text).sort((a, b) => a.start - b.start)
  const chunks: string[] = []
  let cursor = 0
  let written = 0
  for (const span of spans) {
    const field = fields.get(span.id)
    if (!field) continue
    chunks.push(text.slice(cursor, span.start))
    chunks.push(upsertBarycenter(text.slice(span.start, span.end), field))
    cursor = span.end
    written += 1
  }
  chunks.push(text.slice(cursor))
  if (written !== fields.size) {
    throw new Error(
      `Wrote ${written} barycenter fields, expected ${fields.size}`
    )
  }
  return chunks.join("")
}

type EpochSlice = {
  jd: string
  label: string
  block: string
}

function firstEpoch(result: string): EpochSlice {
  const soe = result.indexOf("$$SOE")
  const eoe = result.indexOf("$$EOE")
  if (soe < 0 || eoe < soe) {
    throw new Error("Horizons result has no elements block")
  }
  const body = result.slice(soe + 5, eoe)
  const epochRe = /^(\d+\.\d+)\s*=\s*(.+)$/gm
  const matches = [...body.matchAll(epochRe)]
  const first = matches[0]
  if (!first) throw new Error("Horizons result has no epoch")
  const start = (first.index ?? 0) + first[0].length
  const end = matches[1]?.index ?? body.length
  return {
    jd: first[1]!,
    label: first[2]!.trim(),
    block: body.slice(start, end),
  }
}

function labelMap(block: string): Map<string, string> {
  const raw = new Map<string, string>()
  const token =
    /([A-Za-z]+)\s*=\s*([+-]?(?:\d+\.\d*|\.\d+|\d+)(?:[Ee][+-]?\d+)?)/g
  for (const match of block.matchAll(token)) {
    raw.set(match[1]!, match[2]!)
  }
  return raw
}

function finiteLabel(raw: Map<string, string>, key: string): number {
  const text = raw.get(key)
  const value = text == null ? Number.NaN : Number(text)
  if (!Number.isFinite(value)) throw new Error(`Bad Horizons value for ${key}`)
  return value
}

function parseElements(result: string): ElementsBlock {
  const epoch = firstEpoch(result)
  const raw = labelMap(epoch.block)
  for (const key of REQUIRED_LABELS) {
    if (!raw.has(key)) throw new Error(`Horizons elements missing ${key}`)
  }
  const e = finiteLabel(raw, "EC")
  const qAu = finiteLabel(raw, "QR")
  let aAu = raw.has("A") ? finiteLabel(raw, "A") : null
  if (aAu == null) {
    if (!(e < 1))
      throw new Error("Cannot derive A when eccentricity is not below 1")
    aAu = qAu / (1 - e)
  }
  if (!(aAu > 0) || !Number.isFinite(e) || e < 0) {
    throw new Error("Elements A or EC are not usable")
  }
  const apoapsisAu = raw.has("AD") ? finiteLabel(raw, "AD") : aAu * (1 + e)
  const epochJd = Number(epoch.jd)
  if (!Number.isFinite(epochJd)) throw new Error("Bad epoch Julian date")
  const rawLabels: Record<string, string> = {}
  for (const key of LABEL_ORDER) {
    const value = raw.get(key)
    if (value != null) rawLabels[key] = value
  }
  return {
    epoch_jdtdb: epochJd,
    epoch_label: epoch.label,
    e,
    q_au: qAu,
    a_au: aAu,
    i_deg: finiteLabel(raw, "IN"),
    node_deg: finiteLabel(raw, "OM"),
    peri_deg: finiteLabel(raw, "W"),
    mean_anomaly_deg: finiteLabel(raw, "MA"),
    true_anomaly_deg: finiteLabel(raw, "TA"),
    mean_motion_deg_per_day: finiteLabel(raw, "N"),
    period_days: finiteLabel(raw, "PR"),
    Tp_jdtdb: finiteLabel(raw, "Tp"),
    raw_labels: rawLabels,
    periapsis_au: qAu,
    apoapsis_au: apoapsisAu,
  }
}

function horizonsUrl(
  command: string,
  center: string,
  start: string,
  stop: string,
  step: string
): string {
  const params = new URLSearchParams({
    format: "json",
    COMMAND: `'${command}'`,
    MAKE_EPHEM: "'YES'",
    EPHEM_TYPE: "'ELEMENTS'",
    CENTER: `'${center}'`,
    START_TIME: `'${start}'`,
    STOP_TIME: `'${stop}'`,
    STEP_SIZE: `'${step}'`,
    REF_PLANE: "'ECLIPTIC'",
    REF_SYSTEM: "'J2000'",
    OUT_UNITS: "'AU-D'",
  })
  return `https://ssd.jpl.nasa.gov/api/horizons.api?${params.toString()}`
}

const MONTH_INDEX: Record<string, number> = {
  JAN: 0,
  FEB: 1,
  MAR: 2,
  APR: 3,
  MAY: 4,
  JUN: 5,
  JUL: 6,
  AUG: 7,
  SEP: 8,
  OCT: 9,
  NOV: 10,
  DEC: 11,
}

/**
 * Horizons sometimes ends a moon's kernel before the snapshot date.
 * The message names the last instant, so the usable day is the one before it.
 */
function earlierWindow(
  message: string
): { start: string; stop: string } | null {
  const match = message.match(/after A\.D\. (\d{4})-([A-Za-z]{3})-(\d{1,2})/)
  if (!match) return null
  const year = Number(match[1])
  const month = MONTH_INDEX[match[2]!.toUpperCase()]
  const day = Number(match[3])
  if (month == null || !Number.isFinite(year) || !Number.isFinite(day)) {
    return null
  }
  const stop = new Date(Date.UTC(year, month, day))
  const start = new Date(stop.getTime() - 86_400_000)
  const stamp = (date: Date) => date.toISOString().slice(0, 10)
  return { start: stamp(start), stop: stamp(stop) }
}

async function fetchElements(
  command: string,
  center: string,
  start: string,
  stop: string,
  step: string,
  allowEarlierWindow = true
): Promise<ElementsBlock> {
  const url = horizonsUrl(command, center, start, stop, step)
  let lastError = "unknown error"
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url)
      if (response.status === 429 || response.status >= 500) {
        lastError = `HTTP ${response.status}`
        await sleep(400 * 2 ** (attempt - 1))
        continue
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${command} at ${center}`)
      }
      const json = (await response.json()) as {
        result?: string
        error?: string | null
      }
      if (typeof json.result !== "string" || !json.result.includes("$$SOE")) {
        const message =
          (typeof json.error === "string" && json.error.trim()) ||
          `No elements for ${command} at ${center}`
        const earlier = allowEarlierWindow ? earlierWindow(message) : null
        if (earlier && earlier.start !== start) {
          console.warn(
            `${command}: no ephemeris on ${start}. Using ${earlier.start} instead.`
          )
          return fetchElements(
            command,
            center,
            earlier.start,
            earlier.stop,
            step,
            false
          )
        }
        throw new Error(message)
      }
      return parseElements(json.result)
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
      const retry =
        error instanceof TypeError ||
        error instanceof SyntaxError ||
        lastError.startsWith("HTTP 429") ||
        lastError.startsWith("HTTP 5") ||
        /timeout|econn|socket|connect|network|fetch/i.test(lastError)
      if (!retry || attempt === ATTEMPTS) break
      await sleep(400 * 2 ** (attempt - 1))
    }
  }
  throw new Error(lastError)
}

async function mapPool<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = Array.from({ length: items.length })
  let next = 0
  async function worker(): Promise<void> {
    while (next < items.length) {
      const index = next
      next += 1
      const item = items[index]
      if (item === undefined) return
      results[index] = await task(item, index)
    }
  }
  const workers = Math.min(limit, items.length)
  await Promise.all(Array.from({ length: workers }, () => worker()))
  return results
}

type FetchOutcome =
  | { ok: true; moon: MoonRecord; field: BarycenterField }
  | { ok: false; moon: MoonRecord; error: string }

async function main(): Promise<void> {
  const parents = parentIdsFromArgs(process.argv.slice(2))
  const text = await readFile(DATA_PATH, "utf8")
  const snapshot = JSON.parse(text) as Snapshot
  const window = snapshot.metadata.elements_window
  const start = window?.start
  const stop = window?.stop
  const step = window?.step
  if (!start || !stop || !step) {
    throw new Error("Snapshot is missing metadata.elements_window")
  }

  const moons = snapshot.categories.moons ?? []
  const selected = moons.filter(
    (moon) => typeof moon.parent_id === "string" && parents.has(moon.parent_id)
  )
  if (selected.length === 0) {
    throw new Error("No moons matched the requested systems")
  }

  const kept = new Map(
    selected.map((moon) => [
      moon.id,
      {
        center: moon.center ?? null,
        elements: JSON.stringify(moon.elements ?? null),
      },
    ])
  )

  console.log(
    `Fetching ${selected.length} moons from ${start} to ${stop} (${step}).`
  )

  let finished = 0
  const outcomes = await mapPool(selected, CONCURRENCY, async (moon) => {
    await sleep(PACE_MS)
    const center = BARYCENTER_BY_PARENT[moon.parent_id ?? ""]
    if (!center) {
      return {
        ok: false as const,
        moon,
        error: "missing barycenter code",
      }
    }
    try {
      const elements = await fetchElements(moon.id, center, start, stop, step)
      finished += 1
      if (finished % 25 === 0 || finished === selected.length) {
        console.log(`Fetched ${finished} of ${selected.length}`)
      }
      return {
        ok: true as const,
        moon,
        field: { center, elements },
      }
    } catch (error) {
      return {
        ok: false as const,
        moon,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  })

  const failed = outcomes.filter(
    (outcome): outcome is Extract<FetchOutcome, { ok: false }> => !outcome.ok
  )
  if (failed.length > 0) {
    for (const failure of failed) {
      console.error(`${failure.moon.id} ${failure.moon.name}: ${failure.error}`)
    }
    console.error(
      `Stopped. ${failed.length} moons failed. solar_system_data.json was not written.`
    )
    process.exit(1)
  }

  const fields = new Map<string, BarycenterField>()
  for (const outcome of outcomes) {
    if (outcome.ok) fields.set(outcome.moon.id, outcome.field)
  }

  const updated = applyFields(text, fields)
  const tempPath = `${DATA_PATH}.tmp`
  await writeFile(tempPath, updated)
  await copyFile(tempPath, DATA_PATH)
  await unlink(tempPath)

  const written = JSON.parse(await readFile(DATA_PATH, "utf8")) as Snapshot
  for (const moon of written.categories.moons ?? []) {
    const previous = kept.get(moon.id)
    if (!previous) continue
    const field = fields.get(moon.id)
    if (!field) throw new Error(`Missing written barycenter for ${moon.id}`)
    if ((moon.center ?? null) !== previous.center) {
      throw new Error(`center changed for ${moon.id}`)
    }
    if (JSON.stringify(moon.elements ?? null) !== previous.elements) {
      throw new Error(`elements changed for ${moon.id}`)
    }
    if (moon.barycenter == null) {
      throw new Error(`barycenter missing for ${moon.id}`)
    }
    const saved = moon.barycenter as BarycenterField
    if (saved.center !== field.center) {
      throw new Error(`barycenter center mismatch for ${moon.id}`)
    }
  }

  const lines = [...fields.entries()]
    .map(([id, field]) => {
      const moon = selected.find((item) => item.id === id)
      const keptCenter = moon?.center ?? "none"
      return `${id} ${moon?.name ?? ""} barycenter ${field.center} e=${field.elements.e.toFixed(5)} (kept center ${keptCenter})`
    })
    .sort()
  if (lines.length <= 20) {
    for (const line of lines) console.log(line)
  }
  console.log(
    `Wrote barycenter on ${fields.size} moons. Existing center and elements were kept.`
  )
}

await main()
