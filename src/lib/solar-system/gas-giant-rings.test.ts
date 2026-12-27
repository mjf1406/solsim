import { describe, expect, it } from "vite-plus/test"

import { bodyDiskSrc, fromAboveDiskSrc, placeholderSrc } from "./placeholders"
import {
  GAS_GIANT_RING_K,
  gasGiantRingsForBody,
  gasGiantRingsForKind,
  gasGiantRingsForSrc,
  RING_MIN_D_PX,
  ringsVisibleAtDiameter,
} from "./gas-giant-rings"

describe("gas giant rings", () => {
  it("uses the authored ring-box ratios", () => {
    expect(GAS_GIANT_RING_K.Jupiter).toBe(940 / 512)
    expect(GAS_GIANT_RING_K.Saturn).toBe(1208 / 512)
    expect(GAS_GIANT_RING_K.Uranus).toBe(1042 / 512)
    expect(GAS_GIANT_RING_K.Neptune).toBe(1318 / 512)
  })

  it("matches dedicated side and north-pole art", () => {
    const saturn = gasGiantRingsForBody("Saturn", "/assets/planets/Saturn.svg")
    expect(saturn?.view).toBe("side")
    expect(saturn?.backSrc).toBe("/assets/rings/Saturn_rings-back.svg")
    expect(saturn?.frontSrc).toBe("/assets/rings/Saturn_rings-front.svg")
    expect(saturn?.k).toBe(1208 / 512)

    const north = gasGiantRingsForSrc("/assets/planets/Jupiter_north-pole.svg")
    expect(north?.name).toBe("Jupiter")
    expect(north?.view).toBe("north")
    expect(north?.northSrc).toBe("/assets/rings/Jupiter_north-pole_rings.svg")
  })

  it("does not add rings to placeholders, generics, or other bodies", () => {
    expect(
      gasGiantRingsForBody("Saturn", placeholderSrc("Saturn", "planet"))
    ).toBeNull()
    expect(
      gasGiantRingsForBody("Earth", bodyDiskSrc("Earth", "planet"))
    ).toBeNull()
    expect(
      gasGiantRingsForBody("Saturn", "/assets/placeholders/saturn.svg")
    ).toBeNull()
    expect(gasGiantRingsForSrc("/assets/generics/Moon_1.svg")).toBeNull()
    expect(gasGiantRingsForKind("Saturn", "planet", "side")?.globeSrc).toBe(
      bodyDiskSrc("Saturn", "planet")
    )
    expect(gasGiantRingsForKind("Saturn", "planet", "north")?.globeSrc).toBe(
      fromAboveDiskSrc("Saturn", "planet")
    )
  })

  it("hides rings below the small-size threshold", () => {
    expect(ringsVisibleAtDiameter(RING_MIN_D_PX - 1)).toBe(false)
    expect(ringsVisibleAtDiameter(RING_MIN_D_PX)).toBe(true)
  })
})
