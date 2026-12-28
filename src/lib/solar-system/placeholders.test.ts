import { describe, expect, it } from "vite-plus/test"

import {
  bodyDiskSrc,
  CERES_NORTH_POLE_SRC,
  EARTH_NORTH_POLE_SRC,
  diskKeepsRoundClip,
  diskSrcKeepsRoundClip,
  fromAboveDiskSrc,
  HAUMEA_NORTH_POLE_SRC,
  isSideViewOnFromAbove,
  JUPITER_NORTH_POLE_SRC,
  MARS_NORTH_POLE_SRC,
  MERCURY_NORTH_POLE_SRC,
  NEPTUNE_NORTH_POLE_SRC,
  placeholderSrc,
  PLUTO_NORTH_POLE_SRC,
  SATURN_NORTH_POLE_SRC,
  URANUS_NORTH_POLE_SRC,
  VENUS_NORTH_POLE_SRC,
} from "./placeholders"

describe("bodyDiskSrc", () => {
  it("uses real star disk when available", () => {
    expect(bodyDiskSrc("Sun", "star")).toBe("/assets/stars/Sun.svg")
  })

  it("uses real planet disks when available", () => {
    expect(bodyDiskSrc("Earth", "planet")).toBe("/assets/planets/Earth.svg")
    expect(bodyDiskSrc("Mars", "planet")).toBe("/assets/planets/Mars.svg")
    expect(bodyDiskSrc("Mercury", "planet")).toBe("/assets/planets/Mercury.svg")
    expect(bodyDiskSrc("Venus", "planet")).toBe("/assets/planets/Venus.svg")
    expect(bodyDiskSrc("Jupiter", "planet")).toBe("/assets/planets/Jupiter.svg")
    expect(bodyDiskSrc("Saturn", "planet")).toBe("/assets/planets/Saturn.svg")
    expect(bodyDiskSrc("Uranus", "planet")).toBe("/assets/planets/Uranus.svg")
    expect(bodyDiskSrc("Neptune", "planet")).toBe("/assets/planets/Neptune.svg")
  })

  it("uses real dwarf-planet disks when available", () => {
    expect(bodyDiskSrc("Ceres", "dwarf")).toBe(
      "/assets/dwarf-planets/Ceres.svg"
    )
    expect(bodyDiskSrc("Pluto", "dwarf")).toBe(
      "/assets/dwarf-planets/Pluto.svg"
    )
    expect(bodyDiskSrc("Haumea", "dwarf")).toBe(
      "/assets/dwarf-planets/Haumea.svg"
    )
    expect(bodyDiskSrc("Makemake", "dwarf")).toBe(
      "/assets/dwarf-planets/Makemake.svg"
    )
    expect(bodyDiskSrc("Eris", "dwarf")).toBe("/assets/dwarf-planets/Eris.svg")
    expect(bodyDiskSrc("Gonggong", "dwarf")).toBe(
      "/assets/dwarf-planets/Gonggong.svg"
    )
  })

  it("keeps the equatorial Earth, Mars, Mercury, Venus, Jupiter, Saturn, and Neptune disks as the default", () => {
    expect(bodyDiskSrc("Earth", "planet")).toBe("/assets/planets/Earth.svg")
    expect(bodyDiskSrc("Mars", "planet")).toBe("/assets/planets/Mars.svg")
    expect(bodyDiskSrc("Mercury", "planet")).toBe("/assets/planets/Mercury.svg")
    expect(bodyDiskSrc("Venus", "planet")).toBe("/assets/planets/Venus.svg")
    expect(bodyDiskSrc("Jupiter", "planet")).toBe("/assets/planets/Jupiter.svg")
    expect(bodyDiskSrc("Saturn", "planet")).toBe("/assets/planets/Saturn.svg")
    expect(bodyDiskSrc("Neptune", "planet")).toBe("/assets/planets/Neptune.svg")
    expect(EARTH_NORTH_POLE_SRC).toBe("/assets/planets/Earth_north-pole.svg")
    expect(MARS_NORTH_POLE_SRC).toBe("/assets/planets/Mars_north-pole.svg")
    expect(MERCURY_NORTH_POLE_SRC).toBe(
      "/assets/planets/Mercury_north-pole.svg"
    )
    expect(VENUS_NORTH_POLE_SRC).toBe("/assets/planets/Venus_north-pole.svg")
    expect(JUPITER_NORTH_POLE_SRC).toBe(
      "/assets/planets/Jupiter_north-pole.svg"
    )
    expect(SATURN_NORTH_POLE_SRC).toBe("/assets/planets/Saturn_north-pole.svg")
    expect(URANUS_NORTH_POLE_SRC).toBe("/assets/planets/Uranus_north-pole.svg")
    expect(NEPTUNE_NORTH_POLE_SRC).toBe(
      "/assets/planets/Neptune_north-pole.svg"
    )
    expect(PLUTO_NORTH_POLE_SRC).toBe(
      "/assets/dwarf-planets/Pluto_north-pole.svg"
    )
    expect(CERES_NORTH_POLE_SRC).toBe(
      "/assets/dwarf-planets/Ceres_north-pole.svg"
    )
    expect(HAUMEA_NORTH_POLE_SRC).toBe(
      "/assets/dwarf-planets/Haumea_north-pole.svg"
    )
  })

  it("uses north-pole disks on from-above views when that art exists", () => {
    expect(fromAboveDiskSrc("Earth", "planet")).toBe(EARTH_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Mars", "planet")).toBe(MARS_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Mercury", "planet")).toBe(MERCURY_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Venus", "planet")).toBe(VENUS_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Jupiter", "planet")).toBe(JUPITER_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Saturn", "planet")).toBe(SATURN_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Uranus", "planet")).toBe(URANUS_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Neptune", "planet")).toBe(NEPTUNE_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Pluto", "dwarf")).toBe(PLUTO_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Ceres", "dwarf")).toBe(CERES_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Haumea", "dwarf")).toBe(HAUMEA_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Moon", "moon")).toBe(
      "/assets/natural-satellites/Moon.svg"
    )
    expect(fromAboveDiskSrc("Charon", "moon")).toBe(
      "/assets/natural-satellites/Charon.svg"
    )
    expect(fromAboveDiskSrc("Io", "moon")).toBe(
      "/assets/natural-satellites/Io.svg"
    )
    expect(fromAboveDiskSrc("Phobos", "moon")).toBe(
      "/assets/natural-satellites/Phobos.svg"
    )
    expect(fromAboveDiskSrc("Eris", "dwarf")).toBe(
      "/assets/dwarf-planets/Eris.svg"
    )
    expect(fromAboveDiskSrc("Makemake", "dwarf")).toBe(
      "/assets/dwarf-planets/Makemake.svg"
    )
    expect(fromAboveDiskSrc("Gonggong", "dwarf")).toBe(
      "/assets/dwarf-planets/Gonggong.svg"
    )
  })

  it("marks from-above side drawings so the view can be labeled", () => {
    expect(isSideViewOnFromAbove("Uranus", "planet")).toBe(false)
    expect(isSideViewOnFromAbove("Pluto", "dwarf")).toBe(false)
    expect(isSideViewOnFromAbove("Eris", "dwarf")).toBe(true)
    expect(isSideViewOnFromAbove("Moon", "moon")).toBe(true)
    expect(isSideViewOnFromAbove("Sun", "star")).toBe(false)
    expect(diskKeepsRoundClip("Haumea")).toBe(false)
    expect(diskKeepsRoundClip("Phobos")).toBe(false)
    expect(diskKeepsRoundClip("Deimos")).toBe(false)
    expect(diskKeepsRoundClip("Proteus")).toBe(false)
    expect(diskKeepsRoundClip("Earth")).toBe(true)
    expect(diskKeepsRoundClip("Io")).toBe(true)
    expect(diskSrcKeepsRoundClip("/assets/dwarf-planets/Haumea.svg")).toBe(
      false
    )
    expect(
      diskSrcKeepsRoundClip("/assets/dwarf-planets/Haumea_north-pole.svg")
    ).toBe(false)
    expect(diskSrcKeepsRoundClip("/assets/natural-satellites/Phobos.svg")).toBe(
      false
    )
    expect(diskSrcKeepsRoundClip("/assets/natural-satellites/Deimos.svg")).toBe(
      false
    )
    expect(
      diskSrcKeepsRoundClip("/assets/natural-satellites/Proteus.svg")
    ).toBe(false)
    expect(diskSrcKeepsRoundClip("/assets/planets/Earth.svg")).toBe(true)
    expect(diskSrcKeepsRoundClip("/assets/natural-satellites/Io.svg")).toBe(
      true
    )
    expect(diskSrcKeepsRoundClip("/assets/generics/Moon_1.svg")).toBe(true)
    expect(diskSrcKeepsRoundClip("/assets/generics/Asteroid_1.svg")).toBe(false)
    expect(diskSrcKeepsRoundClip("/assets/generics/Comet_2.svg")).toBe(false)
    expect(
      diskSrcKeepsRoundClip("/assets/dwarf-planets/DwarfPlanet_1.svg")
    ).toBe(true)
  })

  it("uses real moon disk when available", () => {
    expect(bodyDiskSrc("Moon", "moon")).toBe(
      "/assets/natural-satellites/Moon.svg"
    )
    expect(bodyDiskSrc("Charon", "moon")).toBe(
      "/assets/natural-satellites/Charon.svg"
    )
    expect(bodyDiskSrc("Io", "moon")).toBe("/assets/natural-satellites/Io.svg")
    expect(bodyDiskSrc("Titan", "moon")).toBe(
      "/assets/natural-satellites/Titan.svg"
    )
    expect(bodyDiskSrc("Phobos", "moon")).toBe(
      "/assets/natural-satellites/Phobos.svg"
    )
    expect(bodyDiskSrc("Proteus", "moon")).toBe(
      "/assets/natural-satellites/Proteus.svg"
    )
    expect(bodyDiskSrc("Europa", "asteroid")).toMatch(
      /^\/assets\/generics\/Asteroid_[123]\.svg$/
    )
  })

  it("falls back to placeholders for bodies without real art", () => {
    expect(bodyDiskSrc("Metis", "moon")).toMatch(
      /^\/assets\/generics\/Moon_[123]\.svg$/
    )
    expect(bodyDiskSrc("Metis", "moon")).toBe(bodyDiskSrc("Metis", "moon"))
    expect(bodyDiskSrc("Sedna", "dwarf")).toMatch(
      /^\/assets\/dwarf-planets\/DwarfPlanet_[123]\.svg$/
    )
    expect(bodyDiskSrc("Sedna", "dwarf")).toBe(bodyDiskSrc("Sedna", "dwarf"))
    expect(bodyDiskSrc("Halley's Comet", "comet")).toMatch(
      /^\/assets\/generics\/Comet_[123]\.svg$/
    )
    expect(bodyDiskSrc("Ceres", "asteroid")).toMatch(
      /^\/assets\/generics\/Asteroid_[123]\.svg$/
    )
  })
})

describe("placeholderSrc", () => {
  it("maps planets to lowercase placeholder files", () => {
    expect(placeholderSrc("Earth", "planet")).toBe(
      "/assets/placeholders/earth.svg"
    )
  })

  it("uses generic placeholders for non-planet kinds", () => {
    expect(placeholderSrc("Sun", "star")).toBe("/assets/placeholders/sun.svg")
    expect(placeholderSrc("Moon", "moon")).toMatch(
      /^\/assets\/generics\/Moon_[123]\.svg$/
    )
    expect(placeholderSrc("Sedna", "dwarf")).toBe(bodyDiskSrc("Sedna", "dwarf"))
    expect(placeholderSrc("Halley's Comet", "comet")).toBe(
      bodyDiskSrc("Halley's Comet", "comet")
    )
  })
})
