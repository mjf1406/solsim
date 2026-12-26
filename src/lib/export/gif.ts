import { GIFEncoder, applyPalette, quantize } from "gifenc"

function nearestPaletteIndex(
  palette: number[][],
  r: number,
  g: number,
  b: number
): number {
  let best = 0
  let bestDist = Number.POSITIVE_INFINITY
  for (let index = 0; index < palette.length; index += 1) {
    const color = palette[index]!
    const dr = r - (color[0] ?? 0)
    const dg = g - (color[1] ?? 0)
    const db = b - (color[2] ?? 0)
    const dist = dr * dr + dg * dg + db * db
    if (dist < bestDist) {
      bestDist = dist
      best = index
    }
  }
  return best
}

function ditherFrame(frame: ImageData, palette: number[][]): Uint8Array {
  const { data, width, height } = frame
  const indexed = new Uint8Array(width * height)
  const errors = new Float32Array(width * height * 3)

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x
      const src = pixel * 4
      const err = pixel * 3
      const r = Math.max(
        0,
        Math.min(255, (data[src] ?? 0) + (errors[err] ?? 0))
      )
      const g = Math.max(
        0,
        Math.min(255, (data[src + 1] ?? 0) + (errors[err + 1] ?? 0))
      )
      const b = Math.max(
        0,
        Math.min(255, (data[src + 2] ?? 0) + (errors[err + 2] ?? 0))
      )
      const paletteIndex = nearestPaletteIndex(palette, r, g, b)
      indexed[pixel] = paletteIndex
      const chosen = palette[paletteIndex] ?? [0, 0, 0]
      const er = r - (chosen[0] ?? 0)
      const eg = g - (chosen[1] ?? 0)
      const eb = b - (chosen[2] ?? 0)

      const spread = (dx: number, dy: number, factor: number) => {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) return
        const next = (ny * width + nx) * 3
        errors[next] = (errors[next] ?? 0) + er * factor
        errors[next + 1] = (errors[next + 1] ?? 0) + eg * factor
        errors[next + 2] = (errors[next + 2] ?? 0) + eb * factor
      }
      spread(1, 0, 7 / 16)
      spread(-1, 1, 3 / 16)
      spread(0, 1, 5 / 16)
      spread(1, 1, 1 / 16)
    }
  }
  return indexed
}

function samplePaletteSource(frames: ImageData[]): Uint8ClampedArray {
  const first = frames[0]
  if (!first) return new Uint8ClampedArray()
  const stride = Math.max(1, Math.ceil(Math.sqrt(frames.length)))
  const samples: number[] = []
  for (const frame of frames) {
    for (let index = 0; index < frame.data.length; index += 4 * stride) {
      samples.push(
        frame.data[index] ?? 0,
        frame.data[index + 1] ?? 0,
        frame.data[index + 2] ?? 0,
        frame.data[index + 3] ?? 255
      )
    }
  }
  return new Uint8ClampedArray(samples)
}

export function encodeGif(
  frames: ImageData[],
  fps: number,
  onProgress?: (ratio: number) => void
): Blob {
  if (frames.length === 0) throw new Error("No frames to encode.")
  const gif = GIFEncoder()
  const delay = Math.max(20, Math.round(1000 / fps))
  const palette = quantize(samplePaletteSource(frames), 256, {
    format: "rgb565",
  })
  for (let index = 0; index < frames.length; index += 1) {
    const frame = frames[index]!
    const indexed = ditherFrame(frame, palette)
    gif.writeFrame(indexed, frame.width, frame.height, {
      palette,
      delay,
    })
    onProgress?.((index + 1) / frames.length)
  }
  gif.finish()
  const bytes = gif.bytes()
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return new Blob([copy], { type: "image/gif" })
}

export function canvasImageData(canvas: HTMLCanvasElement): ImageData {
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Could not read animation frames.")
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

export function gifPaletteFromFrames(frames: ImageData[]): number[][] {
  return quantize(samplePaletteSource(frames), 256, { format: "rgb565" })
}

export function gifIndexWithoutDither(
  frame: ImageData,
  palette: number[][]
): Uint8Array {
  return applyPalette(frame.data, palette)
}
