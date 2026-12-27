import { BodyDisk } from "@/components/solar-system/body-disk"
import { gasGiantRingsForBody } from "@/lib/solar-system/gas-giant-rings"
import {
  bodyDiskSrc,
  diskKeepsRoundClip,
} from "@/lib/solar-system/placeholders"
import type { SizeBodyKind } from "@/routes/_app/concepts/size/-data"
import { cn } from "@/lib/utils"

export function HomeDisk({
  name,
  kind,
  className,
}: {
  name: string
  kind: SizeBodyKind
  className?: string
}) {
  const src = bodyDiskSrc(name, kind)
  const rings = gasGiantRingsForBody(name, src)
  const round = !rings && diskKeepsRoundClip(name) && name.trim() !== "Saturn"

  return (
    <BodyDisk
      name={name}
      src={src}
      className={cn(
        "pointer-events-none object-contain select-none",
        rings && "overflow-visible",
        round && "rounded-full",
        className
      )}
      imgClassName={cn(
        "pointer-events-none object-contain select-none",
        round && "rounded-full",
        rings ? "size-full" : className
      )}
    />
  )
}
