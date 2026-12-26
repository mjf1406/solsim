import { describe, expect, it } from "vite-plus/test"

import {
  centeredSquareSourceCrop,
  computeOversizedDiskSlice,
  computeVisibleDiskBlit,
  diskPaintSourceRect,
  diskSlicePixelSize,
  MAX_DISK_SLICE_PX,
  MAX_DISK_SPRITE_PX,
  pickSpriteBucketSize,
  sliceBlitRect,
} from "./disk-sprite-cache"

describe("pickSpriteBucketSize", () => {
  it("picks the smallest power-of-two bucket that covers the diameter", () => {
    expect(pickSpriteBucketSize(1)).toBe(32)
    expect(pickSpriteBucketSize(32)).toBe(32)
    expect(pickSpriteBucketSize(32.1)).toBe(64)
    expect(pickSpriteBucketSize(512)).toBe(512)
    expect(pickSpriteBucketSize(513)).toBe(MAX_DISK_SPRITE_PX)
  })

  it("caps oversized disks at the max bucket", () => {
    expect(pickSpriteBucketSize(10_000)).toBe(MAX_DISK_SPRITE_PX)
    expect(pickSpriteBucketSize(Number.POSITIVE_INFINITY)).toBe(32)
  })
})

describe("centeredSquareSourceCrop", () => {
  it("maps a 300 by 150 source to the centered 150 square", () => {
    expect(centeredSquareSourceCrop(300, 150)).toEqual({
      sx: 75,
      sy: 0,
      sSize: 150,
    })
  })

  it("keeps a square source as the full bitmap", () => {
    expect(centeredSquareSourceCrop(512, 512)).toEqual({
      sx: 0,
      sy: 0,
      sSize: 512,
    })
  })

  it("crops a tall source on the vertical center", () => {
    expect(centeredSquareSourceCrop(150, 300)).toEqual({
      sx: 0,
      sy: 75,
      sSize: 150,
    })
  })

  it("returns null for a missing size", () => {
    expect(centeredSquareSourceCrop(0, 150)).toBeNull()
    expect(centeredSquareSourceCrop(300, Number.NaN)).toBeNull()
  })

  it("leaves a square source unchanged for raster baking", () => {
    const crop = centeredSquareSourceCrop(512, 512)
    expect(crop).toEqual({ sx: 0, sy: 0, sSize: 512 })
    expect(crop?.sSize).toBe(512)
  })

  it("maps a non-square raster to the centered square", () => {
    expect(centeredSquareSourceCrop(300, 150)?.sSize).toBe(150)
    expect(centeredSquareSourceCrop(150, 300)?.sSize).toBe(150)
  })
})

describe("diskPaintSourceRect", () => {
  it("keeps a full square disk on the full bitmap", () => {
    expect(
      diskPaintSourceRect(512, 512, {
        minX: 0,
        minY: 0,
        maxX: 511,
        maxY: 511,
      })
    ).toEqual({ sx: 0, sy: 0, sw: 512, sh: 512 })
  })

  it("crops a letterboxed circle out of a 300 by 150 raster", () => {
    expect(
      diskPaintSourceRect(300, 150, {
        minX: 75,
        minY: 0,
        maxX: 224,
        maxY: 149,
      })
    ).toEqual({ sx: 75, sy: 0, sw: 150, sh: 150 })
  })

  it("uses the painted oval so a later square blit can restore the circle", () => {
    expect(
      diskPaintSourceRect(400, 400, {
        minX: 100,
        minY: 0,
        maxX: 299,
        maxY: 399,
      })
    ).toEqual({ sx: 100, sy: 0, sw: 200, sh: 400 })
  })

  it("keeps a wide ringed disk on the full square bitmap", () => {
    expect(
      diskPaintSourceRect(120, 120, {
        minX: 0,
        minY: 28,
        maxX: 119,
        maxY: 91,
      })
    ).toEqual({ sx: 0, sy: 0, sw: 120, sh: 120 })
  })

  it("falls back to the centered square when paint bounds are missing", () => {
    expect(diskPaintSourceRect(300, 150, null)).toEqual({
      sx: 75,
      sy: 0,
      sw: 150,
      sh: 150,
    })
  })
})

describe("computeVisibleDiskBlit", () => {
  it("returns the full sprite when the disk sits inside the viewport", () => {
    expect(computeVisibleDiskBlit(100, 80, 40, 64, 800, 600)).toEqual({
      sx: 0,
      sy: 0,
      sw: 64,
      sh: 64,
      dx: 80,
      dy: 60,
      dw: 40,
      dh: 40,
    })
  })

  it("returns null when the disk misses the viewport", () => {
    expect(computeVisibleDiskBlit(-100, -100, 20, 32, 800, 600)).toBeNull()
    expect(computeVisibleDiskBlit(100, 80, 0, 32, 800, 600)).toBeNull()
  })

  it("crops a disk that crosses the left edge", () => {
    expect(computeVisibleDiskBlit(10, 80, 40, 64, 800, 600)).toEqual({
      sx: 16,
      sy: 0,
      sw: 48,
      sh: 64,
      dx: 0,
      dy: 60,
      dw: 30,
      dh: 40,
    })
  })

  it("crops an oversized disk down to the visible sliver of the sprite", () => {
    const diameter = 4000
    const sprite = MAX_DISK_SPRITE_PX
    const cx = -1860
    const cy = 300
    const blit = computeVisibleDiskBlit(cx, cy, diameter, sprite, 800, 600)
    const scale = sprite / diameter
    expect(blit).toEqual({
      sx: (0 - (cx - diameter / 2)) * scale,
      sy: (0 - (cy - diameter / 2)) * scale,
      sw: 140 * scale,
      sh: 600 * scale,
      dx: 0,
      dy: 0,
      dw: 140,
      dh: 600,
    })
    expect(blit!.sw).toBeLessThan(sprite)
    expect(blit!.sh).toBeLessThan(sprite)
  })
})

describe("computeOversizedDiskSlice", () => {
  const diameter = 16_000
  const viewportW = 800
  const viewportH = 600
  const cx = -diameter / 2 + 120
  const cy = 300

  it("returns null when the disk misses the viewport", () => {
    expect(
      computeOversizedDiskSlice(
        -20_000,
        -20_000,
        diameter,
        viewportW,
        viewportH,
        1
      )
    ).toBeNull()
    expect(
      computeOversizedDiskSlice(cx, cy, 0, viewportW, viewportH, 1)
    ).toBeNull()
  })

  it("bakes a zoomed sliver at one device pixel per screen pixel", () => {
    const slice = computeOversizedDiskSlice(
      cx,
      cy,
      diameter,
      viewportW,
      viewportH,
      1
    )
    expect(slice).not.toBeNull()
    expect(slice!.bakeL).toBeLessThanOrEqual(slice!.visL)
    expect(slice!.bakeR).toBeGreaterThanOrEqual(slice!.visR)
    const pixels = diskSlicePixelSize(
      slice!.bakeR - slice!.bakeL,
      slice!.bakeB - slice!.bakeT,
      1
    )
    expect(pixels.pixelScale).toBe(1)
    const blit = sliceBlitRect(slice!, pixels.pixelScale)
    expect(blit.dw).toBeCloseTo(120)
    expect(blit.sw).toBeCloseTo(120)
    expect(blit.sw).toBeGreaterThan((120 * MAX_DISK_SPRITE_PX) / diameter)
  })

  it("keeps that sliver sharp on a 2x display", () => {
    const slice = computeOversizedDiskSlice(
      cx,
      cy,
      diameter,
      viewportW,
      viewportH,
      2
    )!
    const pixels = diskSlicePixelSize(
      slice.bakeR - slice.bakeL,
      slice.bakeB - slice.bakeT,
      2
    )
    expect(pixels.pixelScale).toBe(2)
    expect(sliceBlitRect(slice, pixels.pixelScale).sw).toBeCloseTo(240)
  })

  it("reuses the baked window for a short drag", () => {
    const base = computeOversizedDiskSlice(
      cx,
      cy,
      diameter,
      viewportW,
      viewportH,
      1
    )!
    const nudged = computeOversizedDiskSlice(
      cx + 4,
      cy,
      diameter,
      viewportW,
      viewportH,
      1
    )!
    const shifted = computeOversizedDiskSlice(
      cx + 400,
      cy,
      diameter,
      viewportW,
      viewportH,
      1
    )!
    expect(nudged.bakeL).toBe(base.bakeL)
    expect(nudged.visL).not.toBe(base.visL)
    expect(shifted.bakeL).not.toBe(base.bakeL)
  })

  it("caps a viewport-filling disk at the slice limit, still above the old 1024 sprite", () => {
    const slice = computeOversizedDiskSlice(4000, 500, 8000, 8000, 1000, 1)!
    const pixels = diskSlicePixelSize(
      slice.bakeR - slice.bakeL,
      slice.bakeB - slice.bakeT,
      1
    )
    expect(pixels.width).toBeLessThanOrEqual(MAX_DISK_SLICE_PX)
    expect(pixels.width).toBeGreaterThan(MAX_DISK_SPRITE_PX)
    expect(pixels.pixelScale).toBeLessThan(1)
  })
})
