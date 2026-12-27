import { describe, expect, it } from "vite-plus/test"

import { visibleDiskArtBadgeCount } from "./disk-art-badge-row"

describe("visibleDiskArtBadgeCount", () => {
  it("shows every badge when the row is wide enough", () => {
    expect(visibleDiskArtBadgeCount([52, 60, 36], 24, 160)).toBe(3)
  })

  it("keeps room for +x when some badges do not fit", () => {
    expect(visibleDiskArtBadgeCount([52, 60, 36], 24, 120)).toBe(1)
    expect(visibleDiskArtBadgeCount([52, 60, 36], 24, 90)).toBe(1)
  })

  it("shows only +x when even the first badge cannot share the row", () => {
    expect(visibleDiskArtBadgeCount([52, 60], 24, 40)).toBe(0)
  })
})
