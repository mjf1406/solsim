import { strToU8, zipSync } from "fflate"

import { licenseFileText } from "./license"

export function zipFiles(
  files: Array<{ name: string; data: Uint8Array }>
): Blob {
  const entries: Record<string, Uint8Array> = {
    "LICENSE.txt": strToU8(licenseFileText()),
  }
  for (const file of files) {
    entries[file.name] = file.data
  }
  const zipped = zipSync(entries, { level: 6 })
  const bytes = new Uint8Array(zipped.byteLength)
  bytes.set(zipped)
  return new Blob([bytes], { type: "application/zip" })
}

export async function blobBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer())
}
