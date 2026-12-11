import { describe, expect, it } from "vite-plus/test"

import solarText from "../../../public/data/solar_system_data.json?raw"

import { KM_PER_AU } from "./distance/distance-units"
import {
  ASTEROID_BELT_REGION,
  KUIPER_BELT_REGION,
  OORT_CLOUD_REGION,
  distancePlaceAtKm,
} from "./distance-regions"

const KM = 1

type NeptuneElements = {
  a_au: number
  apoapsis_au: number
}

describe("distancePlaceAtKm", () => {
  it("names the Sun and the space before the asteroid belt", () => {
    expect(distancePlaceAtKm(0)).toEqual({
      id: "inner-solar-system",
      label: "Inner Solar System",
    })
    expect(distancePlaceAtKm(ASTEROID_BELT_REGION.innerKm - KM).label).toBe(
      "Inner Solar System"
    )
  })

  it("keeps the asteroid belt on both edges", () => {
    expect(distancePlaceAtKm(ASTEROID_BELT_REGION.innerKm)).toEqual({
      id: "asteroid-belt",
      label: ASTEROID_BELT_REGION.label,
    })
    expect(
      distancePlaceAtKm(
        (ASTEROID_BELT_REGION.innerKm + ASTEROID_BELT_REGION.outerKm) / 2
      ).label
    ).toBe(ASTEROID_BELT_REGION.label)
    expect(distancePlaceAtKm(ASTEROID_BELT_REGION.outerKm).label).toBe(
      ASTEROID_BELT_REGION.label
    )
    expect(distancePlaceAtKm(ASTEROID_BELT_REGION.outerKm + KM).label).toBe(
      "Outer Solar System"
    )
  })

  it("names the outer solar system until the Kuiper belt", () => {
    expect(distancePlaceAtKm(KUIPER_BELT_REGION.innerKm - KM)).toEqual({
      id: "outer-solar-system",
      label: "Outer Solar System",
    })
  })

  it("keeps Neptune's orbit in the outer solar system", () => {
    const json = JSON.parse(solarText) as {
      categories: {
        planets: Array<{ name: string; elements: NeptuneElements }>
      }
    }
    const neptune = json.categories.planets.find(
      (planet) => planet.name === "Neptune"
    )
    expect(neptune).toBeTruthy()
    const aphelionKm = Math.round(neptune!.elements.apoapsis_au * KM_PER_AU)
    const meanKm = neptune!.elements.a_au * KM_PER_AU

    expect(KUIPER_BELT_REGION.innerKm).toBe(aphelionKm + KM)
    expect(KUIPER_BELT_REGION.innerAu).toBe(
      KUIPER_BELT_REGION.innerKm / KM_PER_AU
    )
    expect(distancePlaceAtKm(meanKm).label).toBe("Outer Solar System")
    expect(distancePlaceAtKm(aphelionKm).label).toBe("Outer Solar System")
    expect(distancePlaceAtKm(aphelionKm + KM).label).toBe("Kuiper Belt")
  })

  it("keeps the Kuiper belt on both edges", () => {
    expect(distancePlaceAtKm(KUIPER_BELT_REGION.innerKm)).toEqual({
      id: "kuiper-belt",
      label: KUIPER_BELT_REGION.label,
    })
    expect(distancePlaceAtKm(KUIPER_BELT_REGION.outerKm).label).toBe(
      KUIPER_BELT_REGION.label
    )
    expect(distancePlaceAtKm(KUIPER_BELT_REGION.outerKm + KM).label).toBe(
      "Beyond the Kuiper Belt"
    )
  })

  it("names the gap before the Oort cloud", () => {
    expect(distancePlaceAtKm(OORT_CLOUD_REGION.innerKm - KM)).toEqual({
      id: "beyond-kuiper-belt",
      label: "Beyond the Kuiper Belt",
    })
  })

  it("keeps the Oort cloud on both edges", () => {
    expect(distancePlaceAtKm(OORT_CLOUD_REGION.innerKm)).toEqual({
      id: "oort-cloud",
      label: OORT_CLOUD_REGION.label,
    })
    expect(distancePlaceAtKm(OORT_CLOUD_REGION.outerKm).label).toBe(
      OORT_CLOUD_REGION.label
    )
    expect(distancePlaceAtKm(OORT_CLOUD_REGION.outerKm + KM)).toEqual({
      id: "beyond-oort-cloud",
      label: "Beyond the Oort Cloud",
    })
  })
})
