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
  const round = diskKeepsRoundClip(name) && name.trim() !== "Saturn"

  return (
    <img
      src={src}
      alt=""
      draggable={false}
      className={cn(
        "pointer-events-none object-contain select-none",
        round && "rounded-full",
        className
      )}
    />
  )
}
