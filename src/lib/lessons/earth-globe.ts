import { geoOrthographic, geoPath, type GeoProjection } from "d3-geo"

export type GlobeView = "side" | "north-pole"

export const PIN_LON = 0
export const PIN_LAT = 18
/** Camera looks this far east of the pin at noon, so the pin sits in daylight. */
export const SIDE_CAMERA_OFFSET_DEG = 70

export type LonLat = [number, number]

export type LandPolygon = {
  outer: LonLat[]
  holes: LonLat[][]
}

type GeoJsonGeometry =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] }

type GeoJsonFeature = {
  geometry: GeoJsonGeometry | null
}

type GeoJsonCollection = {
  features: GeoJsonFeature[]
}

export function wrapSpinDeg(deg: number): number {
  const wrapped = deg % 360
  return wrapped < 0 ? wrapped + 360 : wrapped
}

export function sideCameraLon(rotationDeg: number): number {
  return PIN_LON + SIDE_CAMERA_OFFSET_DEG - wrapSpinDeg(rotationDeg)
}

export function globeProjection(opts: {
  view: GlobeView
  rotationDeg: number
  size: number
}): GeoProjection {
  const projection = geoOrthographic()
    .translate([opts.size / 2, opts.size / 2])
    .scale(opts.size / 2 - 2)
    .clipAngle(90)
    .precision(0.4)

  if (opts.view === "north-pole") {
    projection.rotate([opts.rotationDeg, -90])
  } else {
    projection.rotate([-sideCameraLon(opts.rotationDeg), 0])
  }
  return projection
}

export function projectPoint(
  projection: GeoProjection,
  lon: number,
  lat: number
): { x: number; y: number } | null {
  const point = projection([lon, lat])
  if (!point) return null
  return { x: point[0], y: point[1] }
}

function lonLatToVec(lon: number, lat: number): [number, number, number] {
  const lambda = (lon * Math.PI) / 180
  const phi = (lat * Math.PI) / 180
  return [
    Math.cos(phi) * Math.cos(lambda),
    Math.cos(phi) * Math.sin(lambda),
    Math.sin(phi),
  ]
}

/** True when the pin's place is on the half of Earth facing the camera. */
export function pinFacesCamera(view: GlobeView, rotationDeg: number): boolean {
  const pin = lonLatToVec(PIN_LON, PIN_LAT)
  const camera =
    view === "north-pole"
      ? lonLatToVec(-rotationDeg, 90)
      : lonLatToVec(sideCameraLon(rotationDeg), 0)
  return pin[0] * camera[0] + pin[1] * camera[1] + pin[2] * camera[2] > 0
}

export function pinPoint(
  view: GlobeView,
  rotationDeg: number,
  size: number
): { x: number; y: number } | null {
  if (!pinFacesCamera(view, rotationDeg)) return null
  return projectPoint(
    globeProjection({ view, rotationDeg, size }),
    PIN_LON,
    PIN_LAT
  )
}

/** Subsolar longitude when the Sun sits on the left of a side view. */
export function subsolarLon(rotationDeg: number): number {
  return sideCameraLon(rotationDeg) - 90
}

export function pinHourAngleDeg(rotationDeg: number): number {
  let delta = PIN_LON - subsolarLon(rotationDeg)
  delta = ((delta + 540) % 360) - 180
  return delta
}

export function pinIsNight(rotationDeg: number): boolean {
  return Math.abs(pinHourAngleDeg(rotationDeg)) > 90
}

export function pinIsNoon(rotationDeg: number): boolean {
  if (!pinFacesCamera("side", rotationDeg)) return false
  return Math.abs(pinHourAngleDeg(rotationDeg)) <= 35
}

export function pinIsDay(rotationDeg: number): boolean {
  return !pinIsNight(rotationDeg)
}

function ringFromCoords(ring: number[][]): LonLat[] {
  return ring.map((pair) => [pair[0] ?? 0, pair[1] ?? 0] as LonLat)
}

export function parseLand(collection: GeoJsonCollection): LandPolygon[] {
  const land: LandPolygon[] = []
  for (const feature of collection.features) {
    const geometry = feature.geometry
    if (!geometry) continue
    const polygons =
      geometry.type === "Polygon"
        ? [geometry.coordinates]
        : geometry.coordinates
    for (const polygon of polygons) {
      if (polygon.length === 0) continue
      land.push({
        outer: ringFromCoords(polygon[0] ?? []),
        holes: polygon.slice(1).map(ringFromCoords),
      })
    }
  }
  return land
}

function ringCentroid(ring: LonLat[]): LonLat {
  if (ring.length === 0) return [0, 0]
  let lon = 0
  let lat = 0
  for (const pair of ring) {
    lon += pair[0]
    lat += pair[1]
  }
  return [lon / ring.length, lat / ring.length]
}

export function landIsIce(polygon: LandPolygon): boolean {
  const [lon, lat] = ringCentroid(polygon.outer)
  if (lat <= -60) return true
  return lon >= -75 && lon <= -10 && lat >= 58 && lat <= 84
}

export function landPath(
  polygon: LandPolygon,
  projection: GeoProjection
): string {
  const path = geoPath(projection)
  const geometry = {
    type: "Polygon" as const,
    coordinates: [polygon.outer, ...polygon.holes],
  }
  return path(geometry) ?? ""
}

export function spherePath(projection: GeoProjection): string {
  return geoPath(projection)({ type: "Sphere" }) ?? ""
}

export function equatorPath(projection: GeoProjection): string {
  return (
    geoPath(projection)({
      type: "LineString",
      coordinates: Array.from({ length: 73 }, (_, index) => [
        -180 + index * 5,
        0,
      ]),
    }) ?? ""
  )
}

export async function fetchLand(): Promise<LandPolygon[]> {
  const response = await fetch("/data/land.geojson")
  if (!response.ok) throw new Error("Could not load Earth.")
  const json = (await response.json()) as GeoJsonCollection
  return parseLand(json)
}
