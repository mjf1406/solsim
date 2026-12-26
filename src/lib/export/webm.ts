export function webmMimeType(): string | null {
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ]
  if (typeof MediaRecorder === "undefined") return null
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? null
}

export async function encodeWebm(
  canvas: HTMLCanvasElement,
  fps: number,
  drawFrame: (index: number) => Promise<void>,
  frameCount: number,
  onProgress?: (ratio: number) => void
): Promise<Blob> {
  const mimeType = webmMimeType()
  if (!mimeType) throw new Error("This browser cannot record WEBM.")
  const stream = canvas.captureStream(fps)
  const videoBitsPerSecond = Math.max(
    8_000_000,
    Math.round(canvas.width * canvas.height * fps * 0.18)
  )
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond })
  const chunks: Blob[] = []
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data)
  }
  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve()
    recorder.onerror = () => reject(new Error("WEBM recording failed."))
  })
  recorder.start()
  const frameMs = 1000 / fps
  for (let index = 0; index < frameCount; index += 1) {
    await drawFrame(index)
    onProgress?.((index + 1) / frameCount)
    await new Promise((resolve) => setTimeout(resolve, frameMs))
  }
  recorder.stop()
  stream.getTracks().forEach((track) => track.stop())
  await stopped
  return new Blob(chunks, { type: "video/webm" })
}
