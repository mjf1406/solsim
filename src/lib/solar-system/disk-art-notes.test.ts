import { describe, expect, it } from "vite-plus/test"

import {
  DISK_ART_BADGE_EXPLANATIONS,
  DISK_ART_BADGES,
  DISK_ART_NOTE_LIST,
  diskArtNoteForSrc,
  fromAboveDiskArtNote,
  sideDiskArtNote,
} from "./disk-art-notes"

describe("disk art notes", () => {
  it("lists every caveated disk with a full note", () => {
    expect(DISK_ART_NOTE_LIST).toHaveLength(12)
    for (const item of DISK_ART_NOTE_LIST) {
      expect(diskArtNoteForSrc(item.src)?.note).toBe(item.note)
    }
  })

  it("explains every art-disclosure badge", () => {
    for (const badge of DISK_ART_BADGES) {
      expect(badge.includes(" ")).toBe(false)
      expect(DISK_ART_BADGE_EXPLANATIONS[badge].trim().length).toBeGreaterThan(
        0
      )
    }
  })

  it("labels invented generic drawings", () => {
    expect(diskArtNoteForSrc("/assets/generics/Moon_2.svg")?.badges).toEqual([
      "Generic",
      "Invented",
    ])
    expect(diskArtNoteForSrc("/assets/generics/Asteroid_3.svg")?.note).toBe(
      "One of 3 generic artist impressions was chosen for this world. Invented by the artist. This drawing is not a picture of the real object."
    )
    expect(
      diskArtNoteForSrc("/assets/dwarf-planets/DwarfPlanet_2.svg")?.badges
    ).toEqual(["Generic", "Invented"])
    expect(sideDiskArtNote("Metis", "moon")?.badges).toEqual([
      "Generic",
      "Invented",
    ])
    expect(fromAboveDiskArtNote("Metis", "moon")?.badges).toEqual([
      "Generic",
      "Invented",
      "Side",
    ])
    expect(sideDiskArtNote("Sedna", "dwarf")?.badges).toEqual([
      "Generic",
      "Invented",
    ])
    expect(fromAboveDiskArtNote("Sedna", "dwarf")?.badges).toEqual([
      "Generic",
      "Invented",
      "Side",
    ])
    expect(sideDiskArtNote("Charon", "moon")).toBeNull()
    expect(sideDiskArtNote("Io", "moon")).toBeNull()
    expect(sideDiskArtNote("Ceres", "dwarf")).toBeNull()
  })

  it("labels from-above side drawings", () => {
    expect(fromAboveDiskArtNote("Eris", "dwarf")?.badges).toEqual([
      "Artist",
      "Side",
    ])
    expect(fromAboveDiskArtNote("Moon", "moon")?.badges).toEqual(["Side"])
    expect(fromAboveDiskArtNote("Io", "moon")?.badges).toEqual(["Side"])
    expect(fromAboveDiskArtNote("Uranus", "planet")?.badges).toEqual([
      "Inferred",
    ])
    expect(fromAboveDiskArtNote("Uranus", "planet")?.note).toContain(
      "Ring sizes to scale."
    )
    expect(
      fromAboveDiskArtNote("Uranus", "planet", { rings: false })?.note
    ).not.toContain("Ring sizes to scale.")
    expect(sideDiskArtNote("Saturn", "planet")?.note).toContain(
      "Ring sizes to scale."
    )
    expect(sideDiskArtNote("Eris", "dwarf")?.badges).toEqual(["Artist"])
  })
})
