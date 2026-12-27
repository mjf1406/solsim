import type { CSSProperties } from "react"

import { HomeDisk } from "./home-disk"

type OrreryPlanet = {
  name: string
  sizePx: number
  orbitPct: number
  periodSec: number
  startDeg: number
  /** Catalog axial tilt in degrees. Disk art stands upright. */
  obliquityDeg: number
}

/** Obliquity values match `public/data/solar_system_data.json`. */
const ORRERY_PLANETS: OrreryPlanet[] = [
  {
    name: "Mercury",
    sizePx: 16,
    orbitPct: 24,
    periodSec: 22,
    startDeg: 18,
    obliquityDeg: 0.034,
  },
  {
    name: "Venus",
    sizePx: 22,
    orbitPct: 32,
    periodSec: 28,
    startDeg: 74,
    obliquityDeg: 177.36,
  },
  {
    name: "Earth",
    sizePx: 24,
    orbitPct: 40,
    periodSec: 34,
    startDeg: 132,
    obliquityDeg: 23.43928,
  },
  {
    name: "Mars",
    sizePx: 20,
    orbitPct: 48,
    periodSec: 40,
    startDeg: 198,
    obliquityDeg: 25.19,
  },
  {
    name: "Jupiter",
    sizePx: 42,
    orbitPct: 60,
    periodSec: 52,
    startDeg: 248,
    obliquityDeg: 3.13,
  },
  {
    name: "Saturn",
    sizePx: 50,
    orbitPct: 72,
    periodSec: 64,
    startDeg: 304,
    obliquityDeg: 26.73,
  },
  {
    name: "Uranus",
    sizePx: 28,
    orbitPct: 82,
    periodSec: 76,
    startDeg: 28,
    obliquityDeg: 97.77,
  },
  {
    name: "Neptune",
    sizePx: 26,
    orbitPct: 92,
    periodSec: 88,
    startDeg: 156,
    obliquityDeg: 28.32,
  },
]

export function HomeOrrery() {
  return (
    <div className="home-orrery-wrap">
      <div className="home-orrery" aria-hidden>
        <div className="home-orrery-sun-glow" />
        <HomeDisk name="Sun" kind="star" className="home-orrery-sun" />
        {ORRERY_PLANETS.map((planet) => {
          const orbitH = planet.orbitPct * 0.42
          return (
            <div
              key={planet.name}
              className="home-orrery-orbit-layer"
              style={
                {
                  "--orbit-w": `${planet.orbitPct}%`,
                  "--orbit-h": `${orbitH}%`,
                  "--orbit-period": `${planet.periodSec}s`,
                  "--orbit-start": `${(planet.startDeg / 360) * 100}%`,
                  "--planet-size": `${planet.sizePx}px`,
                  "--planet-tilt": `${planet.obliquityDeg}deg`,
                } as CSSProperties
              }
            >
              <div className="home-orrery-orbit" />
              <div className="home-orrery-planet">
                <HomeDisk
                  name={planet.name}
                  kind="planet"
                  className="home-orrery-disk"
                />
              </div>
            </div>
          )
        })}
      </div>
      <p className="home-orrery-note">not to scale</p>
    </div>
  )
}
