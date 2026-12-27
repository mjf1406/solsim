import { describe, expect, it } from "vite-plus/test"

import {
  bodyDiskSrc,
  EARTH_NORTH_POLE_SRC,
  fromAboveDiskSrc,
  JUPITER_NORTH_POLE_SRC,
  MARS_NORTH_POLE_SRC,
  MERCURY_NORTH_POLE_SRC,
  NEPTUNE_NORTH_POLE_SRC,
  placeholderSrc,
  SATURN_NORTH_POLE_SRC,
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
    expect(NEPTUNE_NORTH_POLE_SRC).toBe(
      "/assets/planets/Neptune_north-pole.svg"
    )
  })

  it("uses the north-pole Earth, Mars, Mercury, Venus, Jupiter, Saturn, and Neptune disks on from-above views", () => {
    expect(fromAboveDiskSrc("Earth", "planet")).toBe(EARTH_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Mars", "planet")).toBe(MARS_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Mercury", "planet")).toBe(MERCURY_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Venus", "planet")).toBe(VENUS_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Jupiter", "planet")).toBe(JUPITER_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Saturn", "planet")).toBe(SATURN_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Neptune", "planet")).toBe(NEPTUNE_NORTH_POLE_SRC)
    expect(fromAboveDiskSrc("Moon", "moon")).toBe(
      "/assets/natural-satellites/Moon.svg"
    )
  })

  it("uses real moon disk when available", () => {
    expect(bodyDiskSrc("Moon", "moon")).toBe(
      "/assets/natural-satellites/Moon.svg"
    )
  })

  it("falls back to placeholders for bodies without real art", () => {
    expect(bodyDiskSrc("Io", "moon")).toBe(
      "/assets/placeholders/natural-satellite.svg"
    )
    expect(bodyDiskSrc("Ceres", "dwarf")).toBe(
      "/assets/placeholders/dwarf-planet.svg"
    )
    expect(bodyDiskSrc("Halley's Comet", "comet")).toBe(
      "/assets/placeholders/comet.svg"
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
    expect(placeholderSrc("Moon", "moon")).toBe(
      "/assets/placeholders/natural-satellite.svg"
    )
  })
})
