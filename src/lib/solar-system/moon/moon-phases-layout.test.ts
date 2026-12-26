import { describe, expect, it } from "vite-plus/test"

import {
  computeMoonPhasesLayout,
  moonPhasesInsetPhaseNameWidth,
  moonPhasesLayoutBoxesOverlap,
  moonPhasesPickerMoonSize,
  moonPhasesTypeScale,
  type MoonPhasesOrbitLayout,
} from "./moon-phases-layout"

const VIEWPORTS = [
  { name: "phone", width: 358, height: 712 },
  { name: "tablet", width: 736, height: 892 },
  { name: "landscape phone", width: 812, height: 258 },
  { name: "short laptop", width: 992, height: 636 },
  { name: "laptop", width: 1248, height: 668 },
  { name: "wide laptop", width: 1408, height: 768 },
  { name: "desktop", width: 1888, height: 948 },
] as const

function orbitLayout(
  width: number,
  height: number,
  skyView: "both" | "north" | "south",
  scene: "overview" | "orbit" | "space" | "place" = "overview",
  extras: {
    showEarthView?: boolean
    earthViewLarge?: boolean
  } = {}
): MoonPhasesOrbitLayout {
  const layout = computeMoonPhasesLayout({
    width,
    height,
    skyView,
    scene,
    ...extras,
  })
  if (layout.kind !== "orbit") {
    throw new Error("expected orbit layout")
  }
  return layout
}

describe("computeMoonPhasesLayout", () => {
  it.each(VIEWPORTS)(
    "keeps a usable overview orbit on a $name canvas",
    ({ width, height }) => {
      const layout = orbitLayout(width, height, "both")
      expect(layout.rx).toBeGreaterThanOrEqual(width < 400 ? 32 : 56)
      expect(layout.ry).toBeGreaterThanOrEqual(height < 300 ? 24 : 36)
      expect(layout.moonSize).toBeGreaterThanOrEqual(24)
      expect(layout.earthViewDisk).toBeGreaterThanOrEqual(
        height < 300 ? 18 : 20
      )
    }
  )

  it.each(VIEWPORTS)(
    "keeps overview labels inside the $name canvas",
    ({ width, height }) => {
      for (const skyView of ["both", "north", "south"] as const) {
        const layout = orbitLayout(width, height, skyView)
        expect(layout.labels).toHaveLength(8)
        for (const label of layout.labels) {
          expect(label.box.left).toBeGreaterThanOrEqual(-1)
          expect(label.box.top).toBeGreaterThanOrEqual(-1)
          expect(label.box.right).toBeLessThanOrEqual(width + 1)
          expect(label.box.bottom).toBeLessThanOrEqual(height + 1)
          if (layout.overviewArrangement !== "ring") {
            expect(label.box.bottom).toBeLessThanOrEqual(
              height - layout.footerBottom + 1
            )
          }
          if (layout.overviewArrangement === "ring") {
            expect(
              moonPhasesLayoutBoxesOverlap(label.box, {
                left: label.moonX - layout.moonSize / 2,
                top: label.moonY - layout.moonSize / 2,
                right: label.moonX + layout.moonSize / 2,
                bottom: label.moonY + layout.moonSize / 2,
              })
            ).toBe(false)
          }
        }
      }
    }
  )

  it("grows the desktop overview well past the old 26% by 30% caps", () => {
    const layout = orbitLayout(1888, 948, "both")
    expect(layout.rx).toBeGreaterThan(1888 * 0.26)
    expect(layout.ry).toBeGreaterThan(220)
    expect(layout.rx * layout.ry).toBeGreaterThan(1888 * 0.26 * 948 * 0.3)
    expect(layout.moonSize).toBeGreaterThan(40)
    expect(layout.earthViewDisk).toBeGreaterThan(24)
  })

  it("uses larger type on desktop than on a phone", () => {
    const phone = orbitLayout(358, 712, "both")
    const desktop = orbitLayout(1888, 948, "both")
    expect(desktop.type.hemispherePx).toBeGreaterThan(phone.type.hemispherePx)
    expect(desktop.type.phaseNamePx).toBeGreaterThan(12)
    expect(desktop.type.hemispherePx).toBeGreaterThan(10)
    expect(phone.type.hemispherePx).toBeGreaterThanOrEqual(11)
    expect(phone.type.phaseNamePx).toBeGreaterThanOrEqual(12)
  })

  it("shortens hemisphere captions on a tight both-view canvas", () => {
    expect(orbitLayout(358, 712, "both").shortHemisphereLabels).toBe(true)
    expect(orbitLayout(1888, 948, "both").shortHemisphereLabels).toBe(false)
  })

  it("uses a phase grid under the orbit on a phone overview", () => {
    const phone = orbitLayout(358, 712, "both")
    const desktop = orbitLayout(1888, 948, "both")
    expect(phone.overviewArrangement).toBe("grid")
    expect(desktop.overviewArrangement).toBe("ring")
    expect(orbitLayout(812, 258, "both").overviewArrangement).toBe("strip")
    expect(phone.shortHemisphereLabels).toBe(true)
    for (const label of phone.labels) {
      expect(label.box.bottom).toBeLessThanOrEqual(712 - phone.footerBottom + 1)
    }
  })

  it.each(VIEWPORTS)(
    "reserves room for the Earth-view inset on a $name orbit canvas",
    ({ width, height }) => {
      const layout = orbitLayout(width, height, "both", "orbit", {
        showEarthView: true,
        earthViewLarge: true,
      })
      expect(layout.earthView.visible).toBe(true)
      expect(layout.earthView.sizePx).toBeGreaterThanOrEqual(
        height < 420 ? 40 : 48
      )
      if (layout.earthView.stacked) {
        expect(layout.earthView.captionTop).toBeGreaterThan(
          layout.earthView.height + 16
        )
        expect(layout.cy - layout.ry).toBeGreaterThan(
          layout.earthView.captionTop + layout.type.captionPx
        )
      } else {
        expect(layout.cx + layout.rx + layout.moonSize / 2).toBeLessThanOrEqual(
          width - layout.earthView.width - 8
        )
      }
      expect(layout.earthView.width).toBeGreaterThanOrEqual(
        moonPhasesInsetPhaseNameWidth(layout.type)
      )
    }
  )

  it("keeps a usable orbit after a lesson overlay inset", () => {
    const layout = orbitLayout(1248, 420, "both", "orbit", {
      showEarthView: true,
      earthViewLarge: true,
    })
    expect(layout.rx).toBeGreaterThanOrEqual(56)
    expect(layout.ry).toBeGreaterThanOrEqual(36)
  })

  it("stacks the From Earth card on a short phone lesson canvas", () => {
    const layout = orbitLayout(374, 446, "both", "orbit", {
      showEarthView: true,
      earthViewLarge: true,
    })
    expect(layout.earthView.stacked).toBe(true)
    expect(layout.rx).toBeGreaterThanOrEqual(56)
    expect(layout.ry).toBeGreaterThanOrEqual(36)
  })

  it("scales teach figures up on desktop and stacks them on a phone", () => {
    const phone = computeMoonPhasesLayout({
      width: 358,
      height: 480,
      skyView: "both",
      scene: "shape-teach",
    })
    const desktop = computeMoonPhasesLayout({
      width: 1888,
      height: 700,
      skyView: "both",
      scene: "shape-teach",
    })
    expect(phone.kind).toBe("teach")
    expect(desktop.kind).toBe("teach")
    if (phone.kind !== "teach" || desktop.kind !== "teach") return
    expect(phone.stacked).toBe(true)
    expect(desktop.stacked).toBe(false)
    expect(desktop.figureSize).toBeGreaterThan(188)
    expect(desktop.type.teachTitlePx).toBeGreaterThan(18)
  })

  it("scales compare figures and keeps a readable close-up", () => {
    const compare = computeMoonPhasesLayout({
      width: 1888,
      height: 700,
      skyView: "north",
      scene: "compare-shadow",
    })
    const closeup = computeMoonPhasesLayout({
      width: 1248,
      height: 668,
      skyView: "both",
      scene: "earth-closeup",
    })
    expect(compare.kind).toBe("compare")
    expect(closeup.kind).toBe("closeup")
    if (compare.kind !== "compare" || closeup.kind !== "closeup") return
    expect(compare.figureSize).toBeGreaterThan(188)
    expect(closeup.figureSize).toBeGreaterThanOrEqual(88)
  })

  it("makes From Earth cards large on desktop orbit canvases", () => {
    const phone = orbitLayout(358, 712, "both", "orbit", {
      showEarthView: true,
      earthViewLarge: true,
    })
    const desktopBoth = orbitLayout(1888, 948, "both", "orbit", {
      showEarthView: true,
      earthViewLarge: true,
    })
    const desktopNorth = orbitLayout(1888, 948, "north", "orbit", {
      showEarthView: true,
      earthViewLarge: true,
    })
    const lessonDesktop = orbitLayout(1888, 520, "both", "orbit", {
      showEarthView: true,
      earthViewLarge: true,
    })
    expect(desktopBoth.earthView.sizePx).toBeGreaterThan(150)
    expect(desktopNorth.earthView.sizePx).toBeGreaterThan(220)
    expect(lessonDesktop.earthView.sizePx).toBeGreaterThan(140)
    expect(desktopBoth.earthView.sizePx).toBeGreaterThan(phone.earthView.sizePx)
    expect(desktopBoth.type.insetTitlePx).toBeGreaterThan(20)
    expect(desktopNorth.type.insetTitlePx).toBeGreaterThan(
      phone.type.insetTitlePx
    )
  })

  it("scales place slots with the canvas", () => {
    const phone = orbitLayout(358, 712, "both", "place")
    const desktop = orbitLayout(1888, 948, "north", "place")
    expect(desktop.slotSize).toBeGreaterThan(phone.slotSize)
    expect(desktop.slotSize).toBeGreaterThan(68)
  })
})

describe("moonPhasesTypeScale", () => {
  it("keeps phone type at the readable floor", () => {
    const type = moonPhasesTypeScale(0.78)
    expect(type.hemispherePx).toBe(11)
    expect(type.phaseNamePx).toBe(12)
    expect(type.captionPx).toBe(13)
  })
})

describe("moonPhasesPickerMoonSize", () => {
  it("grows picker moons on a wide lesson card", () => {
    expect(moonPhasesPickerMoonSize(720, "both")).toBeGreaterThan(
      moonPhasesPickerMoonSize(320, "both")
    )
  })
})
