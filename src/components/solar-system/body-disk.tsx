import type { CSSProperties, ImgHTMLAttributes } from "react"

import {
  gasGiantRingsForBody,
  gasGiantRingsForSrc,
  type GasGiantRings,
} from "@/lib/solar-system/gas-giant-rings"
import { cn } from "@/lib/utils"

export type BodyDiskFit = "globe" | "rings"

type BodyDiskProps = {
  src: string
  name?: string
  alt?: string
  className?: string
  style?: CSSProperties
  imgClassName?: string
  imgStyle?: CSSProperties
  draggable?: boolean
  decoding?: ImgHTMLAttributes<HTMLImageElement>["decoding"]
  onError?: ImgHTMLAttributes<HTMLImageElement>["onError"]
  /** `globe` keeps the wrapper at D. `rings` sizes the wrapper to the ring box. */
  fit?: BodyDiskFit
  "data-body-id"?: string
}

function ringsForDisk(
  name: string | undefined,
  src: string
): GasGiantRings | null {
  if (name) return gasGiantRingsForBody(name, src)
  return gasGiantRingsForSrc(src)
}

function RingImg({ src, k }: { src: string; k: number }) {
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      className="body-disk-ring pointer-events-none absolute top-1/2 left-1/2 block h-auto max-w-none -translate-x-1/2 -translate-y-1/2"
      style={{ width: `${k * 100}%` }}
    />
  )
}

/**
 * Planet or moon disk. Ringed gas giants keep the globe at the wrapper size
 * and paint rings as a centered overlay that does not affect layout.
 */
export function BodyDisk({
  src,
  name,
  alt = "",
  className,
  style,
  imgClassName,
  imgStyle,
  draggable = false,
  decoding,
  onError,
  fit = "globe",
  "data-body-id": dataBodyId,
}: BodyDiskProps) {
  const rings = ringsForDisk(name, src)
  const globe = (
    <img
      src={src}
      alt={alt}
      draggable={draggable}
      decoding={decoding}
      data-body-id={rings ? undefined : dataBodyId}
      className={cn(
        rings ? "body-disk-globe relative block size-full" : null,
        imgClassName,
        rings ? null : className
      )}
      style={rings ? imgStyle : { ...style, ...imgStyle }}
      onError={onError}
    />
  )

  if (!rings) return globe

  const globeShare = `${100 / rings.k}%`

  return (
    <div
      data-body-id={dataBodyId}
      className={cn(
        "body-disk [container-type:size] relative isolate aspect-square",
        className
      )}
      style={style}
    >
      {fit === "rings" ? (
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: globeShare, height: globeShare }}
        >
          {rings.view === "side" && rings.backSrc ? (
            <RingImg src={rings.backSrc} k={rings.k} />
          ) : null}
          {globe}
          {rings.view === "side" && rings.frontSrc ? (
            <RingImg src={rings.frontSrc} k={rings.k} />
          ) : null}
          {rings.view === "north" && rings.northSrc ? (
            <RingImg src={rings.northSrc} k={rings.k} />
          ) : null}
        </div>
      ) : (
        <>
          {rings.view === "side" && rings.backSrc ? (
            <RingImg src={rings.backSrc} k={rings.k} />
          ) : null}
          {globe}
          {rings.view === "side" && rings.frontSrc ? (
            <RingImg src={rings.frontSrc} k={rings.k} />
          ) : null}
          {rings.view === "north" && rings.northSrc ? (
            <RingImg src={rings.northSrc} k={rings.k} />
          ) : null}
        </>
      )}
    </div>
  )
}
