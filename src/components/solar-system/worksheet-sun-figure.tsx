const SUN_ART_SRC = "/assets/stars/Sun.svg"
const SUN_EDGE_STRIP_MM = 12

export type WorksheetSunArt = "outline" | "full"
export type WorksheetSunVariant = "size-edge" | "distance-dot"

export function WorksheetSunFigure({
  variant,
  art,
  widthMm,
  heightMm,
  sunDiameterMm,
  sunSizeLabel,
}: {
  variant: WorksheetSunVariant
  art: WorksheetSunArt
  widthMm: number
  heightMm: number
  sunDiameterMm: number
  sunSizeLabel: string
}) {
  if (variant === "size-edge") {
    return (
      <SizeSunEdge
        art={art}
        widthMm={widthMm}
        heightMm={heightMm}
        sunDiameterMm={sunDiameterMm}
        sunSizeLabel={sunSizeLabel}
      />
    )
  }
  return (
    <DistanceSunDot
      art={art}
      widthMm={widthMm}
      heightMm={heightMm}
      sunDiameterMm={sunDiameterMm}
      sunSizeLabel={sunSizeLabel}
    />
  )
}

function SizeSunEdge({
  art,
  widthMm,
  heightMm,
  sunDiameterMm,
  sunSizeLabel,
}: {
  art: WorksheetSunArt
  widthMm: number
  heightMm: number
  sunDiameterMm: number
  sunSizeLabel: string
}) {
  const radius = sunDiameterMm / 2
  const cy = heightMm / 2
  const cx = SUN_EDGE_STRIP_MM - radius
  const clipId = "worksheet-sun-edge-clip"

  return (
    <svg
      width={`${widthMm}mm`}
      height={`${heightMm}mm`}
      viewBox={`0 0 ${widthMm} ${heightMm}`}
      role="img"
      aria-label={`Edge of the Sun, ${sunSizeLabel} across`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={SUN_EDGE_STRIP_MM} height={heightMm} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <SunDisk art={art} cx={cx} cy={cy} diameterMm={sunDiameterMm} />
      </g>
      <line
        x1={SUN_EDGE_STRIP_MM}
        y1={8}
        x2={SUN_EDGE_STRIP_MM}
        y2={heightMm - 8}
        stroke="#111"
        strokeWidth={0.3}
      />
      <text
        x={SUN_EDGE_STRIP_MM + 3}
        y={14}
        fontSize={3.2}
        fontFamily="sans-serif"
        fill="#111"
      >
        {`Sun edge, ${sunSizeLabel} across`}
      </text>
      <text
        x={SUN_EDGE_STRIP_MM + 3}
        y={heightMm - 8}
        fontSize={3}
        fontFamily="sans-serif"
        fill="#111"
      >
        Draw each planet to the right of this line.
      </text>
    </svg>
  )
}

function DistanceSunDot({
  art,
  widthMm,
  heightMm,
  sunDiameterMm,
  sunSizeLabel,
}: {
  art: WorksheetSunArt
  widthMm: number
  heightMm: number
  sunDiameterMm: number
  sunSizeLabel: string
}) {
  const dotX = 10
  const dotY = heightMm / 2
  const inset = 36
  const insetX = 58
  const insetY = 28
  const trueRadius = Math.max(sunDiameterMm / 2, 0.15)

  return (
    <svg
      width={`${widthMm}mm`}
      height={`${heightMm}mm`}
      viewBox={`0 0 ${widthMm} ${heightMm}`}
      role="img"
      aria-label={`The Sun at true size, ${sunSizeLabel} across`}
    >
      <circle cx={dotX} cy={dotY} r={trueRadius} fill="#111" />
      <circle
        cx={dotX}
        cy={dotY}
        r={2.2}
        fill="none"
        stroke="#111"
        strokeWidth={0.25}
      />
      <text
        x={dotX + 4}
        y={dotY - 3}
        fontSize={3}
        fontFamily="sans-serif"
        fill="#111"
      >
        Sun
      </text>
      <line
        x1={dotX + 2}
        y1={dotY - 2}
        x2={insetX}
        y2={insetY + inset}
        stroke="#111"
        strokeWidth={0.3}
      />
      <SunDisk
        art={art}
        cx={insetX + inset / 2}
        cy={insetY + inset / 2}
        diameterMm={inset}
      />
      <text
        x={insetX}
        y={insetY + inset + 6}
        fontSize={3.2}
        fontFamily="sans-serif"
        fill="#111"
      >
        {`The Sun is really ${sunSizeLabel} across.`}
      </text>
      <text
        x={insetX}
        y={insetY + inset + 11}
        fontSize={3}
        fontFamily="sans-serif"
        fill="#111"
      >
        This larger circle is only a close-up.
      </text>
      <text
        x={10}
        y={heightMm - 8}
        fontSize={3}
        fontFamily="sans-serif"
        fill="#111"
      >
        Measure from the Sun. If a planet is too small to draw, use a small dot.
      </text>
    </svg>
  )
}

function SunDisk({
  art,
  cx,
  cy,
  diameterMm,
}: {
  art: WorksheetSunArt
  cx: number
  cy: number
  diameterMm: number
}) {
  const radius = diameterMm / 2
  if (art === "outline") {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="#111"
        strokeWidth={0.4}
      />
    )
  }
  return (
    <image
      href={SUN_ART_SRC}
      x={cx - radius}
      y={cy - radius}
      width={diameterMm}
      height={diameterMm}
      preserveAspectRatio="xMidYMid slice"
    />
  )
}
