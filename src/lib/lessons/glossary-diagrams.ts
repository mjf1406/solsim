import artificialSatelliteSvg from "@/assets/diagrams/keyword-artificial-satellite.svg?raw"
import astronomicalUnitSvg from "@/assets/diagrams/keyword-astronomical-unit.svg?raw"
import axialTiltSvg from "@/assets/diagrams/keyword-axial-tilt.svg?raw"
import axisSvg from "@/assets/diagrams/keyword-axis.svg?raw"
import barycenterSvg from "@/assets/diagrams/keyword-barycenter.svg?raw"
import counterclockwiseSvg from "@/assets/diagrams/keyword-counterclockwise.svg?raw"
import crescentSvg from "@/assets/diagrams/keyword-crescent.svg?raw"
import degreeSvg from "@/assets/diagrams/keyword-degree.svg?raw"
import directSunlightSvg from "@/assets/diagrams/keyword-direct-sunlight.svg?raw"
import eccentricitySvg from "@/assets/diagrams/keyword-eccentricity.svg?raw"
import ellipseSvg from "@/assets/diagrams/keyword-ellipse.svg?raw"
import equatorSvg from "@/assets/diagrams/keyword-equator.svg?raw"
import gibbousSvg from "@/assets/diagrams/keyword-gibbous.svg?raw"
import hemisphereSvg from "@/assets/diagrams/keyword-hemisphere.svg?raw"
import indirectSunlightSvg from "@/assets/diagrams/keyword-indirect-sunlight.svg?raw"
import lunarEclipseSvg from "@/assets/diagrams/keyword-lunar-eclipse.svg?raw"
import naturalSatelliteSvg from "@/assets/diagrams/keyword-natural-satellite.svg?raw"
import orbitSvg from "@/assets/diagrams/keyword-orbit.svg?raw"
import orbitalPeriodSvg from "@/assets/diagrams/keyword-orbital-period.svg?raw"
import orbitalSpeedSvg from "@/assets/diagrams/keyword-orbital-speed.svg?raw"
import phaseSvg from "@/assets/diagrams/keyword-phase.svg?raw"
import resonanceSvg from "@/assets/diagrams/keyword-resonance.svg?raw"
import shepherdMoonSvg from "@/assets/diagrams/keyword-shepherd-moon.svg?raw"
import solarDaySvg from "@/assets/diagrams/keyword-solar-day.svg?raw"
import solarEclipseSvg from "@/assets/diagrams/keyword-solar-eclipse.svg?raw"
import tidalLockingSvg from "@/assets/diagrams/keyword-tidal-locking.svg?raw"
import waningSvg from "@/assets/diagrams/keyword-waning.svg?raw"
import waxingSvg from "@/assets/diagrams/keyword-waxing.svg?raw"

export const GLOSSARY_DIAGRAMS = {
  axis: axisSvg,
  "axial tilt": axialTiltSvg,
  equator: equatorSvg,
  hemisphere: hemisphereSvg,
  "direct sunlight": directSunlightSvg,
  "indirect sunlight": indirectSunlightSvg,
  waxing: waxingSvg,
  waning: waningSvg,
  "solar eclipse": solarEclipseSvg,
  "lunar eclipse": lunarEclipseSvg,
  phase: phaseSvg,
  crescent: crescentSvg,
  gibbous: gibbousSvg,
  degree: degreeSvg,
  counterclockwise: counterclockwiseSvg,
  orbit: orbitSvg,
  ellipse: ellipseSvg,
  "solar day": solarDaySvg,
  eccentricity: eccentricitySvg,
  "orbital period": orbitalPeriodSvg,
  "orbital speed": orbitalSpeedSvg,
  "natural satellite": naturalSatelliteSvg,
  "artificial satellite": artificialSatelliteSvg,
  resonance: resonanceSvg,
  "tidal locking": tidalLockingSvg,
  barycenter: barycenterSvg,
  "shepherd moon": shepherdMoonSvg,
  "astronomical unit": astronomicalUnitSvg,
} as const

export type GlossaryDiagramWord = keyof typeof GLOSSARY_DIAGRAMS

export function glossaryDiagram(word: string): string | undefined {
  if (word in GLOSSARY_DIAGRAMS) {
    return GLOSSARY_DIAGRAMS[word as GlossaryDiagramWord]
  }
  return undefined
}
