type Rgb = readonly [number, number, number]

const DIRECT_RGB: Rgb = [249, 115, 22] // vivid hot orange (#f97316)
const MID_RGB: Rgb = [251, 191, 36] // warm amber gold (#fbbf24)
const INDIRECT_RGB: Rgb = [56, 189, 248] // cool sky blue (#38bdf8)

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function mixChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t)
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    mixChannel(a[0], b[0], t),
    mixChannel(a[1], b[1], t),
    mixChannel(a[2], b[2], t),
  ]
}

/**
 * Smooth heat-to-cool color for sunlight rays:
 * direct (~0°) is hot orange, mid (~25°) is warm gold, indirect (55°+) is cool blue.
 * Spots past 90° (polar night at extreme tilts) fade further.
 */
export function sandboxRayColor(incidenceDeg: number): string {
  const angle = Math.max(0, incidenceDeg)
  let rgb: Rgb
  if (angle <= 26) {
    const t = clamp(angle / 26, 0, 1)
    rgb = mixRgb(DIRECT_RGB, MID_RGB, t)
  } else {
    const t = clamp((angle - 26) / 32, 0, 1)
    rgb = mixRgb(MID_RGB, INDIRECT_RGB, t)
  }
  let alpha = 0.95
  if (angle > 26 && angle < 90) {
    alpha = 0.95 - clamp((angle - 26) / 64, 0, 1) * 0.23
  } else if (angle >= 90) {
    alpha = 0.35
  }
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(2)})`
}
