import { describe, expect, it } from "vite-plus/test"

import {
  bodyCircleLabelRect,
  canvasLabelFitsInsideDiskHorizontalCount,
  canvasLabelFitsInsideDisk,
  clearCanvasLabelMeasureCache,
  measureCanvasLabelBox,
  sliverLabelLeft,
} from "./body-label"

function fakeMeasureCtx() {
  let calls = 0
  const ctx = {
    font: "",
    save() {},
    restore() {},
    measureText(text: string) {
      calls += 1
      return {
        width: text.length * 8,
        actualBoundingBoxAscent: 8,
        actualBoundingBoxDescent: 2,
      }
    },
  }
  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    calls: () => calls,
  }
}

describe("measureCanvasLabelBox", () => {
  it("measures each font and string once", () => {
    clearCanvasLabelMeasureCache()
    const earth = fakeMeasureCtx()
    const first = measureCanvasLabelBox(earth.ctx, "Earth")
    const second = measureCanvasLabelBox(earth.ctx, "Earth")
    expect(second).toBe(first)
    expect(earth.calls()).toBe(1)
    expect(first).toEqual({ w: 40, h: 10 })
  })

  it("measures again after the cache is cleared", () => {
    clearCanvasLabelMeasureCache()
    const moon = fakeMeasureCtx()
    measureCanvasLabelBox(moon.ctx, "Moon")
    clearCanvasLabelMeasureCache()
    measureCanvasLabelBox(moon.ctx, "Moon")
    expect(moon.calls()).toBe(2)
  })

  it("does not reuse a measurement for a different string", () => {
    clearCanvasLabelMeasureCache()
    const names = fakeMeasureCtx()
    measureCanvasLabelBox(names.ctx, "Io")
    measureCanvasLabelBox(names.ctx, "Europa")
    expect(names.calls()).toBe(2)
  })
})

describe("sliverLabelLeft", () => {
  it("keeps a short label inside the visible sliver", () => {
    expect(
      sliverLabelLeft(40, {
        visibleLeft: 20,
        visibleRight: 140,
        outsideGap: 3,
      })
    ).toBe(28)
  })

  it("places a wide label just past the sliver", () => {
    expect(
      sliverLabelLeft(200, {
        visibleLeft: 20,
        visibleRight: 140,
        outsideGap: 3,
      })
    ).toBe(143)
  })
})

describe("bodyCircleLabelRect", () => {
  it("places the label at fixedLeftX", () => {
    clearCanvasLabelMeasureCache()
    const { ctx } = fakeMeasureCtx()
    const rect = bodyCircleLabelRect(ctx, "Earth", 100, 80, 40, {
      fixedLeftX: 240,
    })
    expect(rect.left).toBe(240)
    expect(rect.right).toBe(280)
    expect(rect.top).toBe(75)
    expect(rect.bottom).toBe(85)
  })
})

describe("canvasLabelFitsInsideDiskHorizontalCount", () => {
  it("returns false when count is not positive", () => {
    expect(canvasLabelFitsInsideDiskHorizontalCount(10, 10, 100, 0)).toBe(false)
    expect(canvasLabelFitsInsideDiskHorizontalCount(10, 10, 100, -1)).toBe(
      false
    )
  })

  it("delegates to horizontally scaled width", () => {
    const w = 12
    const h = 8
    const r = 40
    expect(canvasLabelFitsInsideDiskHorizontalCount(w, h, r, 3)).toBe(
      canvasLabelFitsInsideDisk(w * 3, h, r)
    )
  })

  it("returns false when the disk is too small for three copies side-by-side", () => {
    const w = 10
    const h = 10
    const count = 3
    const hw = (w * count) / 2
    const hh = h / 2
    const needR = Math.sqrt((hw * hw + hh * hh) / 0.96)
    const rTooSmall = needR * 0.99
    expect(
      canvasLabelFitsInsideDiskHorizontalCount(w, h, rTooSmall, count)
    ).toBe(false)
  })

  it("returns true when the disk comfortably fits three copies horizontally", () => {
    const w = 10
    const h = 10
    const count = 3
    const hw = (w * count) / 2
    const hh = h / 2
    const needR = Math.sqrt((hw * hw + hh * hh) / 0.96)
    const rComfortable = needR * 1.05
    expect(
      canvasLabelFitsInsideDiskHorizontalCount(w, h, rComfortable, count)
    ).toBe(true)
  })
})
