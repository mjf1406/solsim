import process from "node:process"

import { CITATIONS } from "../src/lib/citations/registry.ts"

const TIMEOUT_MS = 15_000

async function checkUrl(url: string): Promise<{ ok: boolean; status: number }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const head = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
    })
    if (head.ok || (head.status >= 300 && head.status < 400)) {
      return { ok: head.ok, status: head.status }
    }
    const get = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
    })
    return { ok: get.ok, status: get.status }
  } finally {
    clearTimeout(timer)
  }
}

const failures: string[] = []

for (const citation of Object.values(CITATIONS)) {
  try {
    const result = await checkUrl(citation.url)
    const mark = result.ok ? "ok" : "FAIL"
    console.log(`${mark} ${result.status} ${citation.id} ${citation.url}`)
    if (!result.ok) {
      failures.push(`${citation.id} (${result.status}) ${citation.url}`)
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.log(`FAIL ${citation.id} ${citation.url} (${message})`)
    failures.push(`${citation.id} ${citation.url} (${message})`)
  }
}

if (failures.length > 0) {
  console.error(`\n${failures.length} citation URL(s) failed:`)
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}

console.log(`\nAll ${Object.values(CITATIONS).length} citation URLs responded.`)
