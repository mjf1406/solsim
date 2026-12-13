import { useLayoutEffect, useState } from "react"

import {
  measureOrbitLineFrameMs,
  moonCountFitsBudget,
  otherMoonsNeedProbe,
} from "@/lib/solar-system/systems/moon-render-budget"

/**
 * On a gas-giant page with many other moons, time one frame of orbit lines
 * before paint. Until that check passes, callers should keep other moons hidden.
 */
export function useOtherMoonGuard(
  hostSlug: string,
  otherMoonCount: number
): {
  blockOtherMoons: boolean
  guardConfirmed: boolean
} {
  const needsProbe = otherMoonsNeedProbe(hostSlug, otherMoonCount)
  const [result, setResult] = useState<{
    count: number
    allowed: boolean
  } | null>(null)

  useLayoutEffect(() => {
    if (!needsProbe) return
    const elapsed = measureOrbitLineFrameMs(otherMoonCount)
    setResult({
      count: otherMoonCount,
      allowed: moonCountFitsBudget(elapsed),
    })
  }, [needsProbe, otherMoonCount])

  const decided =
    needsProbe && result?.count === otherMoonCount ? result.allowed : null

  return {
    blockOtherMoons: needsProbe && decided !== true,
    guardConfirmed: decided === false,
  }
}
