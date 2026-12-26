/**
 * Adds named Jupiter Trojans to solar_system_data.json from Horizons and SBDB.
 * Existing asteroid records keep their place; missing ids are appended.
 *
 * Usage:
 *   bun scripts/fetch-jupiter-trojans.ts
 */
import { copyFile, readFile, unlink, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const DATA_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../public/data/solar_system_data.json"
)

const CONCURRENCY = 3
const PACE_MS = 250
const ATTEMPTS = 5
const CENTER = "500@10"

/** Named Trojans: L4 ahead of Jupiter, L5 behind. */
const TROJANS: readonly { id: string; name: string; camp: "L4" | "L5" }[] = [
  { id: "588", name: "Achilles", camp: "L4" },
  { id: "624", name: "Hektor", camp: "L4" },
  { id: "911", name: "Agamemnon", camp: "L4" },
  { id: "1143", name: "Odysseus", camp: "L4" },
  { id: "617", name: "Patroclus", camp: "L5" },
  { id: "884", name: "Priamus", camp: "L5" },
  { id: "1172", name: "Aneas", camp: "L5" },
  { id: "1173", name: "Anchises", camp: "L5" },
]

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

type PhysicalBlock = {
  mean_radius_km: number | null
  diameter_km: number | null
  equatorial_radius_km: number | null
  polar_radius_km: number | null
  extent_km: number[] | null
  equatorial_bulge_km: number | null
  flattening: number | null
  GM_km3_s2: number | null
  mass_kg: number | null
  density_g_cm3: number | null
  equatorial_gravity_m_s2: number | null
  escape_velocity_km_s: number | null
  rotation_period_h: number | null
  obliquity_deg: number | null
  axial_precession_period_yr: number | null
  apsidal_precession_arcsec_per_century: number | null
  geometric_albedo: number | null
  absolute_magnitude_H: number | null
  slope_G: number | null
  color_BV: number | null
  spectral_type: string | null
  barycenter_offset_km: number | null
  source: "sbdb"
  source_ref: "JPL SBDB phys_par"
  raw: Record<string, string>
}

type AsteroidRecord = {
  id: string
  name: string
  category: "asteroid"
  parent_id: null
  center: string
  horizons_command: string
  elements: ElementsBlock
  vectors: null
  status: "ok"
  error: null
  physical: PhysicalBlock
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
    asteroids?: Array<{ id: string; name: string }>
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => {
    setTimeout(resolveSleep, ms)
  })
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

type Span = { id: string; start: number; end: number }

function asteroidSpans(text: string): { spans: Span[]; arrayEnd: number } {
  const keyAt = text.indexOf('\n    "asteroids": [')
  if (keyAt < 0) throw new Error("asteroids array not found")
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
        const head = text.slice(start, Math.min(end, start + 400))
        const id = head.match(/"id": "([^"]+)"/)
        if (!id) throw new Error("An asteroid object is missing id")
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
    if (char === "]") {
      depth -= 1
      if (depth === 0) return { spans, arrayEnd: i }
    }
    if (char === "}") depth -= 1
  }
  throw new Error("asteroids array is not closed")
}

function asteroidSnippet(record: AsteroidRecord): string {
  const json = JSON.stringify(record, null, 2)
  return json
    .split("\n")
    .map((line) => `      ${line}`)
    .join("\n")
}

function firstEpoch(result: string): {
  jd: string
  label: string
  block: string
} {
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
    if (!(e < 1)) {
      throw new Error("Cannot derive A when eccentricity is not below 1")
    }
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
  start: string,
  stop: string,
  step: string
): string {
  const params = new URLSearchParams({
    format: "json",
    COMMAND: `'${command}'`,
    MAKE_EPHEM: "'YES'",
    EPHEM_TYPE: "'ELEMENTS'",
    CENTER: `'${CENTER}'`,
    START_TIME: `'${start}'`,
    STOP_TIME: `'${stop}'`,
    STEP_SIZE: `'${step}'`,
    REF_PLANE: "'ECLIPTIC'",
    REF_SYSTEM: "'J2000'",
    OUT_UNITS: "'AU-D'",
  })
  return `https://ssd.jpl.nasa.gov/api/horizons.api?${params.toString()}`
}

async function fetchJson(url: string): Promise<unknown> {
  let lastError = "unknown error"
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url)
      if (response.status === 429 || response.status >= 500) {
        lastError = `HTTP ${response.status}`
        await sleep(400 * 2 ** (attempt - 1))
        continue
      }
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
      return await response.json()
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

async function fetchElements(
  command: string,
  start: string,
  stop: string,
  step: string
): Promise<ElementsBlock> {
  const json = (await fetchJson(horizonsUrl(command, start, stop, step))) as {
    result?: string
    error?: string | null
  }
  if (typeof json.result !== "string" || !json.result.includes("$$SOE")) {
    const message =
      (typeof json.error === "string" && json.error.trim()) ||
      `No elements for ${command}`
    throw new Error(message)
  }
  return parseElements(json.result)
}

function parseOptionalNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }
  return null
}

function spectralType(raw: Record<string, string>): string | null {
  const t = raw.spec_T?.trim()
  const b = raw.spec_B?.trim()
  if (t && b && t !== b) return `${t}/${b}`
  return t || b || null
}

async function fetchPhysical(id: string): Promise<PhysicalBlock> {
  const url = `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(id)}&phys-par=true`
  const json = (await fetchJson(url)) as {
    phys_par?: Array<{ name?: string; value?: string | number | null }>
  }
  const raw: Record<string, string> = {}
  for (const row of json.phys_par ?? []) {
    if (!row.name || row.value == null || row.value === "") continue
    raw[row.name] = String(row.value)
  }
  const diameter = parseOptionalNumber(raw.diameter)
  const radius = parseOptionalNumber(raw.radius)
  const albedo = parseOptionalNumber(raw.albedo)
  const absMag = parseOptionalNumber(raw.H)
  let diameterKm =
    diameter ?? (radius != null && radius > 0 ? radius * 2 : null)
  if (
    (diameterKm == null || !(diameterKm > 0)) &&
    absMag != null &&
    albedo != null &&
    albedo > 0
  ) {
    diameterKm = (1329 / Math.sqrt(albedo)) * 10 ** (-absMag / 5)
  }
  if (diameterKm == null || !(diameterKm > 0)) {
    throw new Error(`SBDB has no diameter for ${id}`)
  }
  return {
    mean_radius_km: radius ?? diameterKm / 2,
    diameter_km: diameterKm,
    equatorial_radius_km: null,
    polar_radius_km: null,
    extent_km: null,
    equatorial_bulge_km: null,
    flattening: null,
    GM_km3_s2: parseOptionalNumber(raw.GM),
    mass_kg: null,
    density_g_cm3: parseOptionalNumber(raw.density),
    equatorial_gravity_m_s2: null,
    escape_velocity_km_s: null,
    rotation_period_h: parseOptionalNumber(raw.rot_per),
    obliquity_deg: null,
    axial_precession_period_yr: null,
    apsidal_precession_arcsec_per_century: null,
    geometric_albedo: parseOptionalNumber(raw.albedo),
    absolute_magnitude_H: parseOptionalNumber(raw.H),
    slope_G: parseOptionalNumber(raw.G),
    color_BV: parseOptionalNumber(raw.BV),
    spectral_type: spectralType(raw),
    barycenter_offset_km: null,
    source: "sbdb",
    source_ref: "JPL SBDB phys_par",
    raw,
  }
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

function applyAsteroids(
  text: string,
  records: ReadonlyMap<string, AsteroidRecord>
): string {
  const { spans } = asteroidSpans(text)
  const byId = new Map(spans.map((span) => [span.id, span]))
  const replacements = [...records.entries()]
    .flatMap(([id, record]) => {
      const span = byId.get(id)
      return span ? [{ span, record }] : []
    })
    .sort((a, b) => b.span.start - a.span.start)

  let next = text
  for (const item of replacements) {
    next =
      next.slice(0, item.span.start) +
      asteroidSnippet(item.record).trimStart() +
      next.slice(item.span.end)
  }

  const missing = [...records.values()].filter((record) => !byId.has(record.id))
  if (missing.length === 0) return next

  const { spans: afterSpans, arrayEnd } = asteroidSpans(next)
  let insertAt = arrayEnd
  while (insertAt > 0 && /\s/.test(next[insertAt - 1] ?? "")) insertAt -= 1
  const insertion = missing.map((record) => asteroidSnippet(record)).join(",\n")
  const prefix = afterSpans.length > 0 ? ",\n" : "\n"
  return `${next.slice(0, insertAt)}${prefix}${insertion}\n    ${next.slice(arrayEnd)}`
}

async function main(): Promise<void> {
  const text = await readFile(DATA_PATH, "utf8")
  const snapshot = JSON.parse(text) as Snapshot
  const window = snapshot.metadata.elements_window
  const start = window?.start
  const stop = window?.stop
  const step = window?.step
  if (!start || !stop || !step) {
    throw new Error("Snapshot is missing metadata.elements_window")
  }

  console.log(
    `Fetching ${TROJANS.length} Jupiter Trojans from ${start} to ${stop} (${step}).`
  )

  const records = await mapPool(TROJANS, CONCURRENCY, async (trojan) => {
    await sleep(PACE_MS)
    const command = `${trojan.id};`
    const [elements, physical] = await Promise.all([
      fetchElements(command, start, stop, step),
      fetchPhysical(trojan.id),
    ])
    const record: AsteroidRecord = {
      id: trojan.id,
      name: trojan.name,
      category: "asteroid",
      parent_id: null,
      center: CENTER,
      horizons_command: command,
      elements,
      vectors: null,
      status: "ok",
      error: null,
      physical,
    }
    console.log(
      `${trojan.id} ${trojan.name} ${trojan.camp} a=${elements.a_au.toFixed(3)} e=${elements.e.toFixed(3)} d=${physical.diameter_km}`
    )
    return record
  })

  const byId = new Map(records.map((record) => [record.id, record]))
  const updated = applyAsteroids(text, byId)
  const tempPath = `${DATA_PATH}.tmp`
  await writeFile(tempPath, updated)
  await copyFile(tempPath, DATA_PATH)
  await unlink(tempPath)

  const written = JSON.parse(await readFile(DATA_PATH, "utf8")) as Snapshot
  const asteroids = written.categories.asteroids ?? []
  for (const trojan of TROJANS) {
    const found = asteroids.find((body) => body.id === trojan.id)
    if (!found) throw new Error(`Missing written Trojan ${trojan.id}`)
  }
  console.log(
    `Wrote ${TROJANS.length} Trojans. Asteroid count is now ${asteroids.length}.`
  )
}

await main()
