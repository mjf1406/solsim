import { describe, expect, it } from "vite-plus/test"

import { WORKSHEETS } from "./-catalog"
import { worksheetSceneState } from "./-scene"

describe("worksheetSceneState", () => {
  it("hides the Sun and uses size layout on the size sheet", () => {
    const figure = WORKSHEETS[0]?.pages[0]?.figures[0]
    expect(figure).toBeDefined()
    if (!figure) return
    const state = worksheetSceneState(figure)
    expect(state.scene).toBe("size")
    if (state.scene !== "size") return
    expect(state.layout).toBe("size")
    expect(state.labels).toBe("on")
    expect(state.filter.kindVisibility.star).toBe("hidden")
    expect(state.filter.kindVisibility.planet).toBe("visible")
  })

  it("uses compact sunlight cards and labeled June rays", () => {
    const seasons = WORKSHEETS.find((worksheet) => worksheet.id === "seasons")
    const compare = seasons?.pages[0]?.figures[0]
    const june = seasons?.pages[0]?.figures[1]
    expect(compare).toBeDefined()
    expect(june).toBeDefined()
    if (!compare || !june) return
    const compareState = worksheetSceneState(compare)
    expect(compareState.scene).toBe("sunlight-compare")
    if (compareState.scene === "sunlight-compare") {
      expect(compareState.compact).toBe(true)
    }
    const juneState = worksheetSceneState(june)
    expect(juneState.scene).toBe("seasons")
    if (juneState.scene === "seasons") {
      expect(juneState.labelRays).toBe(true)
    }
  })
})
