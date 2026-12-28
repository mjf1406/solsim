import { gasGiantRingsForKind } from "@/lib/solar-system/gas-giant-rings"
import {
  bodyDiskSrc,
  fromAboveDiskSrc,
  isSideViewOnFromAbove,
} from "@/lib/solar-system/placeholders"
import type { SizeBodyKind } from "@/routes/_app/concepts/size/-data"

export const DISK_ART_BADGES = [
  "Inferred",
  "Artist",
  "Invented",
  "Partial",
  "Side",
  "Generic",
] as const

export type DiskArtBadge = (typeof DISK_ART_BADGES)[number]

export const DISK_ART_BADGE_EXPLANATIONS: Record<DiskArtBadge, string> = {
  Inferred:
    "This drawing fills in a view that was not photographed. The artist used the side view or other clues to work out the unseen face.",
  Artist:
    "This drawing follows an artist rendering. The real world has not been photographed in enough detail for a photo-based disk.",
  Invented:
    "Some or all of this surface was invented by the artist. It is not a picture of the real object.",
  Partial:
    "Some of this drawing comes from real maps or photographs. Unseen or unmapped areas were filled in.",
  Side: "This from-above view is showing the side drawing because there is no north-pole drawing.",
  Generic:
    "This world has no dedicated drawing, so one of 3 generic artist impressions was chosen to represent it.",
}

export type DiskArtNote = {
  badges: DiskArtBadge[]
  note: string
}

export const GENERIC_DISK_NOTE: DiskArtNote = {
  badges: ["Generic", "Invented"],
  note: "One of 3 generic artist impressions was chosen for this world. Invented by the artist. This drawing is not a picture of the real object.",
}

export const RING_ART_NOTE =
  "Ring sizes to scale. Brightness and thickness enhanced; side view tilted 5° to show rings."

export const SIDE_VIEW_NOTE =
  "This drawing is a side view. There is no north-pole drawing."

export const SIDE_VIEW_FROM_ABOVE_NOTE =
  "Some worlds on this view are shown from the side because there is no north-pole drawing."

const NOTES_BY_SRC: Record<string, DiskArtNote> = {
  "/assets/planets/Venus_north-pole.svg": {
    badges: ["Inferred"],
    note: "Inferred from the side view.",
  },
  "/assets/planets/Neptune_north-pole.svg": {
    badges: ["Inferred"],
    note: "Inferred by mirroring southern bands from the side view.",
  },
  "/assets/planets/Uranus_north-pole.svg": {
    badges: ["Inferred"],
    note: "Inferred, with no pole reference.",
  },
  "/assets/dwarf-planets/Eris.svg": {
    badges: ["Artist"],
    note: "Drawn from an artist rendering.",
  },
  "/assets/dwarf-planets/Makemake.svg": {
    badges: ["Artist"],
    note: "Drawn from an artist rendering.",
  },
  "/assets/dwarf-planets/Gonggong.svg": {
    badges: ["Artist"],
    note: "Drawn from an artist rendering.",
  },
  "/assets/dwarf-planets/Haumea.svg": {
    badges: ["Artist", "Invented"],
    note: "Drawn from an artist rendering, a shape diagram, and invented surface detail.",
  },
  "/assets/dwarf-planets/Haumea_north-pole.svg": {
    badges: ["Invented"],
    note: "Outline from the diagram, surface invented.",
  },
  "/assets/planets/Earth_north-pole.svg": {
    badges: ["Partial"],
    note: "Coastlines come from real map data, but the ice and terrain colouring follow a 3D rendering, not a photograph.",
  },
  "/assets/dwarf-planets/Pluto_north-pole.svg": {
    badges: ["Partial"],
    note: "Derived from real imagery, but with unseen areas filled in and features hand-placed.",
  },
  "/assets/dwarf-planets/Ceres_north-pole.svg": {
    badges: ["Partial"],
    note: "Real map only north of 65°N, invented below that.",
  },
}

export const DISK_ART_NOTE_LIST: ReadonlyArray<{
  title: string
  src: string
  note: string
}> = [
  {
    title: "Venus, north pole",
    src: "/assets/planets/Venus_north-pole.svg",
    note: NOTES_BY_SRC["/assets/planets/Venus_north-pole.svg"]!.note,
  },
  {
    title: "Neptune, north pole",
    src: "/assets/planets/Neptune_north-pole.svg",
    note: NOTES_BY_SRC["/assets/planets/Neptune_north-pole.svg"]!.note,
  },
  {
    title: "Uranus, north pole",
    src: "/assets/planets/Uranus_north-pole.svg",
    note: NOTES_BY_SRC["/assets/planets/Uranus_north-pole.svg"]!.note,
  },
  {
    title: "Eris",
    src: "/assets/dwarf-planets/Eris.svg",
    note: NOTES_BY_SRC["/assets/dwarf-planets/Eris.svg"]!.note,
  },
  {
    title: "Makemake",
    src: "/assets/dwarf-planets/Makemake.svg",
    note: NOTES_BY_SRC["/assets/dwarf-planets/Makemake.svg"]!.note,
  },
  {
    title: "Gonggong",
    src: "/assets/dwarf-planets/Gonggong.svg",
    note: NOTES_BY_SRC["/assets/dwarf-planets/Gonggong.svg"]!.note,
  },
  {
    title: "Haumea",
    src: "/assets/dwarf-planets/Haumea.svg",
    note: NOTES_BY_SRC["/assets/dwarf-planets/Haumea.svg"]!.note,
  },
  {
    title: "Haumea, north pole",
    src: "/assets/dwarf-planets/Haumea_north-pole.svg",
    note: NOTES_BY_SRC["/assets/dwarf-planets/Haumea_north-pole.svg"]!.note,
  },
  {
    title: "Earth, north pole",
    src: "/assets/planets/Earth_north-pole.svg",
    note: NOTES_BY_SRC["/assets/planets/Earth_north-pole.svg"]!.note,
  },
  {
    title: "Pluto, north pole",
    src: "/assets/dwarf-planets/Pluto_north-pole.svg",
    note: NOTES_BY_SRC["/assets/dwarf-planets/Pluto_north-pole.svg"]!.note,
  },
  {
    title: "Ceres, north pole",
    src: "/assets/dwarf-planets/Ceres_north-pole.svg",
    note: NOTES_BY_SRC["/assets/dwarf-planets/Ceres_north-pole.svg"]!.note,
  },
  {
    title: "Generic moons, asteroids, comets, and dwarf planets",
    src: "/assets/generics/Moon_1.svg",
    note: GENERIC_DISK_NOTE.note,
  },
]

function isGenericDiskSrc(src: string): boolean {
  return (
    src.startsWith("/assets/generics/") ||
    /\/assets\/dwarf-planets\/DwarfPlanet_[123]\.svg$/.test(src)
  )
}

export function diskArtNoteForSrc(src: string): DiskArtNote | null {
  const named = NOTES_BY_SRC[src]
  if (named) return named
  if (isGenericDiskSrc(src)) return GENERIC_DISK_NOTE
  return null
}

function withRingNote(
  name: string,
  kind: SizeBodyKind,
  view: "side" | "north",
  base: DiskArtNote | null
): DiskArtNote | null {
  if (!gasGiantRingsForKind(name, kind, view)) return base
  if (!base) return { badges: [], note: RING_ART_NOTE }
  if (base.note.includes(RING_ART_NOTE)) return base
  return {
    badges: base.badges,
    note: `${base.note} ${RING_ART_NOTE}`,
  }
}

export function sideDiskArtNote(
  name: string,
  kind: SizeBodyKind
): DiskArtNote | null {
  return withRingNote(
    name,
    kind,
    "side",
    diskArtNoteForSrc(bodyDiskSrc(name, kind))
  )
}

export function fromAboveDiskArtNote(
  name: string,
  kind: SizeBodyKind,
  options?: { rings?: boolean }
): DiskArtNote | null {
  const src = fromAboveDiskSrc(name, kind)
  const base = diskArtNoteForSrc(src)
  const includeRings = options?.rings !== false
  const noteFor = (
    view: "side" | "north",
    note: DiskArtNote | null
  ): DiskArtNote | null =>
    includeRings ? withRingNote(name, kind, view, note) : note

  if (!isSideViewOnFromAbove(name, kind)) {
    return noteFor("north", base)
  }
  if (!base) {
    return noteFor("side", {
      badges: ["Side"],
      note: SIDE_VIEW_NOTE,
    })
  }
  return noteFor("side", {
    badges: base.badges.includes("Side")
      ? base.badges
      : [...base.badges, "Side"],
    note: `${base.note} ${SIDE_VIEW_NOTE}`,
  })
}

export function bodiesNeedSideViewNote(
  bodies: ReadonlyArray<{ name: string; kind: SizeBodyKind }>
): boolean {
  return bodies.some((body) => isSideViewOnFromAbove(body.name, body.kind))
}
