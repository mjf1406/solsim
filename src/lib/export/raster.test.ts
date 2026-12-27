import { describe, expect, it } from "vite-plus/test"

import { animationFrameCount, seasonsCaptureDay } from "./capture-clock"
import { slugFilename } from "./download"
import {
  artExportSize,
  fillForExport,
  mimeForStill,
  stillKeepsAlpha,
} from "./raster"
import { catalogItemById } from "./catalog"
import { STILL_LOSSY_QUALITY } from "./types"

describe("still export helpers", () => {
  it("maps formats to MIME types", () => {
    expect(mimeForStill("png")).toBe("image/png")
    expect(mimeForStill("jpg")).toBe("image/jpeg")
    expect(mimeForStill("webp")).toBe("image/webp")
  })

  it("keeps transparency only for PNG and WEBP without a background", () => {
    expect(stillKeepsAlpha("png", false)).toBe(true)
    expect(stillKeepsAlpha("webp", false)).toBe(true)
    expect(stillKeepsAlpha("jpg", false)).toBe(false)
    expect(stillKeepsAlpha("png", true)).toBe(false)
  })

  it("uses the theme fill for JPG with background off", () => {
    expect(fillForExport("jpg", false, "#020617")).toBe("#020617")
    expect(fillForExport("jpg", false, "#ffffff")).toBe("#ffffff")
    expect(fillForExport("png", false)).toBeNull()
    expect(fillForExport("png", true)).toBe("#020617")
  })

  it("makes download-safe filenames", () => {
    expect(slugFilename("Full Moon")).toBe("full-moon")
  })

  it("scales small artwork up to the export long edge", () => {
    expect(artExportSize(16, 16, 2560)).toEqual({ width: 2560, height: 2560 })
    expect(artExportSize(512, 256, 1280)).toEqual({ width: 1280, height: 640 })
  })

  it("uses high lossy still quality", () => {
    expect(STILL_LOSSY_QUALITY).toBe(0.95)
  })
})

describe("animation capture clock", () => {
  it("covers a full teaching year at 1x", () => {
    const item = catalogItemById("seasons-year")
    expect(item).toBeDefined()
    const frames = animationFrameCount(item!, { fps: 24, speed: 1 })
    expect(frames).toBe(192)
    expect(
      seasonsCaptureDay(79, {
        frameIndex: 0,
        frameCount: frames,
        fps: 24,
        speed: 1,
      })
    ).toBe(79)
  })

  it("lengthens the clip at half speed", () => {
    const item = catalogItemById("seasons-year")
    expect(animationFrameCount(item!, { fps: 24, speed: 0.5 })).toBe(384)
  })

  it("doubles the frame count at 60 fps", () => {
    const item = catalogItemById("seasons-year")
    expect(animationFrameCount(item!, { fps: 60, speed: 1 })).toBe(480)
  })
})
