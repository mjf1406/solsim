import { flushSync } from "react-dom"

import type { ExportCapture } from "./capture-clock"
import { waitForPaint } from "./snapshot"

export async function stepExportCapture(
  setCapture: (capture: ExportCapture) => void,
  frameIndex: number,
  frameCount: number,
  fps: number,
  speed: number
): Promise<void> {
  flushSync(() => {
    setCapture({ frameIndex, frameCount, fps, speed })
  })
  await waitForPaint()
}
