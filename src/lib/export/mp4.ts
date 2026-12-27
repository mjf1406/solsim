import { ArrayBufferTarget, Muxer } from "mp4-muxer"

const AVC_CODECS = [
  "avc1.42001f",
  "avc1.4d001f",
  "avc1.640028",
  "avc1.640032",
  "avc1.640033",
  "avc1.640034",
] as const

export function mp4Supported(): boolean {
  return (
    typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined"
  )
}

async function configureAvcEncoder(
  encoder: VideoEncoder,
  width: number,
  height: number,
  fps: number
): Promise<void> {
  const bitrate = Math.max(8_000_000, Math.round(width * height * fps * 0.18))
  for (const codec of AVC_CODECS) {
    const config: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate,
      framerate: fps,
    }
    const support = await VideoEncoder.isConfigSupported(config)
    if (support.supported) {
      encoder.configure(support.config ?? config)
      return
    }
  }
  throw new Error("This browser cannot encode MP4 at this size.")
}

export async function encodeMp4(
  frames: HTMLCanvasElement[],
  fps: number,
  onProgress?: (ratio: number) => void
): Promise<Blob> {
  if (!mp4Supported()) {
    throw new Error("This browser cannot encode MP4.")
  }
  const first = frames[0]
  if (!first) throw new Error("No frames to encode.")
  const width = first.width - (first.width % 2)
  const height = first.height - (first.height % 2)
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: {
      codec: "avc",
      width,
      height,
    },
    fastStart: "in-memory",
  })
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (error) => {
      throw error
    },
  })
  await configureAvcEncoder(encoder, width, height, fps)
  const frameDuration = Math.round(1_000_000 / fps)
  for (let index = 0; index < frames.length; index += 1) {
    const source = frames[index]!
    const frame = new VideoFrame(source, {
      timestamp: index * frameDuration,
      duration: frameDuration,
    })
    encoder.encode(frame, { keyFrame: index % fps === 0 })
    frame.close()
    onProgress?.((index + 1) / frames.length)
  }
  await encoder.flush()
  encoder.close()
  muxer.finalize()
  return new Blob([muxer.target.buffer], { type: "video/mp4" })
}
