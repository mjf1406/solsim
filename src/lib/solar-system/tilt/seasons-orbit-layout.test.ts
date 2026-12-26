import { describe, expect, it } from "vite-plus/test"

import {
  computeSeasonsOrbitLayout,
  seasonsEarthBox,
  seasonsLayoutBoxesOverlap,
  seasonsMonthPlacements,
  seasonsOrbitHudBoxes,
  seasonsQuarterCardPlacements,
} from "./seasons-orbit-layout"
import {
  DECEMBER_SOLSTICE_DAY,
  JUNE_SOLSTICE_DAY,
  MARCH_EQUINOX_DAY,
  SEPTEMBER_EQUINOX_DAY,
  teachingMonthLabels,
} from "./tilt-model"

const VIEWPORTS = [
  { name: "phone", width: 358, height: 712 },
  { name: "tablet", width: 736, height: 892 },
  { name: "landscape phone", width: 812, height: 258 },
  { name: "short laptop", width: 992, height: 636 },
  { name: "laptop", width: 1248, height: 668 },
  { name: "wide laptop", width: 1408, height: 768 },
  { name: "desktop", width: 1888, height: 948 },
] as const

describe("computeSeasonsOrbitLayout", () => {
  it("keeps teaching month days on the true midpoints", () => {
    const labels = teachingMonthLabels()
    expect(labels[0]).toEqual({ name: "January", day: 16 })
    expect(labels[4]?.name).toBe("May")
    expect(labels[4]?.day).toBeCloseTo(136, 5)
    expect(labels[10]?.name).toBe("November")
    expect(labels[10]?.day).toBeCloseTo(319.5, 5)
  })

  it("uses the four-season grid when the labeled orbit cannot fit", () => {
    const phone = computeSeasonsOrbitLayout({
      width: 358,
      height: 712,
      stationaryQuarters: true,
      showSeasonLabels: true,
    })
    const tablet = computeSeasonsOrbitLayout({
      width: 736,
      height: 892,
      stationaryQuarters: true,
      showSeasonLabels: true,
    })
    const landscape = computeSeasonsOrbitLayout({
      width: 812,
      height: 258,
      stationaryQuarters: true,
      showSeasonLabels: true,
    })
    expect(phone.mode).toBe("grid")
    expect(landscape.mode).toBe("grid")
    expect(landscape.gridArrangement).toBe("row")
    expect(["grid", "orbit"]).toContain(tablet.mode)
    if (tablet.mode === "orbit") {
      expect(tablet.rx).toBeGreaterThanOrEqual(72)
      expect(tablet.ry).toBeGreaterThanOrEqual(44)
    }
  })

  it.each(VIEWPORTS)(
    "keeps a usable orbit in Earth-orbit mode on a $name canvas",
    ({ width, height }) => {
      const layout = computeSeasonsOrbitLayout({
        width,
        height,
        stationaryQuarters: false,
        showSeasonLabels: true,
      })
      expect(layout.mode).toBe("orbit")
      expect(layout.rx).toBeGreaterThanOrEqual(36)
      expect(layout.ry).toBeGreaterThanOrEqual(28)
    }
  )

  it.each(VIEWPORTS)(
    "keeps four-season months and cards apart on a $name canvas",
    ({ width, height }) => {
      const layout = computeSeasonsOrbitLayout({
        width,
        height,
        stationaryQuarters: true,
        showSeasonLabels: true,
      })
      if (layout.mode === "grid") {
        expect(layout.gridEarthSizePx).toBeGreaterThanOrEqual(36)
        return
      }
      expect(layout.rx).toBeGreaterThanOrEqual(72)
      expect(layout.ry).toBeGreaterThanOrEqual(44)
      const months = seasonsMonthPlacements(layout)
      expect(months).toHaveLength(12)
      expect(months.map((month) => month.day)).toEqual(
        teachingMonthLabels().map((month) => month.day)
      )
      const cards = seasonsQuarterCardPlacements(layout)
      const earths = [
        MARCH_EQUINOX_DAY,
        JUNE_SOLSTICE_DAY,
        SEPTEMBER_EQUINOX_DAY,
        DECEMBER_SOLSTICE_DAY,
      ].map((day) => seasonsEarthBox(layout, day))
      for (const month of months) {
        expect(month.box.left).toBeGreaterThanOrEqual(0)
        expect(month.box.top).toBeGreaterThanOrEqual(0)
        expect(month.box.right).toBeLessThanOrEqual(width)
        expect(month.box.bottom).toBeLessThanOrEqual(height)
        for (const card of cards) {
          expect(seasonsLayoutBoxesOverlap(month.box, card.north)).toBe(false)
          expect(seasonsLayoutBoxesOverlap(month.box, card.south)).toBe(false)
        }
        for (const earth of earths) {
          expect(seasonsLayoutBoxesOverlap(month.box, earth)).toBe(false)
        }
      }
    }
  )

  it.each(VIEWPORTS)(
    "keeps orbit-mode months inside the $name canvas",
    ({ width, height }) => {
      const layout = computeSeasonsOrbitLayout({
        width,
        height,
        stationaryQuarters: false,
        showSeasonLabels: true,
      })
      const months = seasonsMonthPlacements(layout)
      expect(months).toHaveLength(12)
      for (const month of months) {
        expect(month.box.left).toBeGreaterThanOrEqual(-1)
        expect(month.box.top).toBeGreaterThanOrEqual(-1)
        expect(month.box.right).toBeLessThanOrEqual(width + 1)
        expect(month.box.bottom).toBeLessThanOrEqual(height + 1)
      }
      const hud = seasonsOrbitHudBoxes(layout, width, height)
      expect(hud).not.toBeNull()
      if (!hud) return
      const earthDays = [
        MARCH_EQUINOX_DAY,
        JUNE_SOLSTICE_DAY,
        SEPTEMBER_EQUINOX_DAY,
        DECEMBER_SOLSTICE_DAY,
        16,
        45,
        105,
        136,
        197,
        228,
        289,
        319,
      ]
      for (const month of months) {
        expect(seasonsLayoutBoxesOverlap(month.box, hud.north)).toBe(false)
        expect(seasonsLayoutBoxesOverlap(month.box, hud.south)).toBe(false)
        for (const day of earthDays) {
          expect(
            seasonsLayoutBoxesOverlap(month.box, seasonsEarthBox(layout, day))
          ).toBe(false)
        }
      }
    }
  )
})
