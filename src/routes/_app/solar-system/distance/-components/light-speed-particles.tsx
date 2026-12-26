import { useLayoutEffect, useRef, type RefObject } from "react"

import {
  canvasBackingDpr,
  subscribeExportPixelRatio,
} from "@/lib/export/export-dpr"
import {
  LIGHT_SPEED_PARTICLE_COUNT,
  travelParticleIntensity,
  travelParticleSpeedPxPerSec,
  travelStreakLengthPx,
} from "@/lib/solar-system/distance/light-speed"
import { cn } from "@/lib/utils"

type Particle = {
  x: number
  y: number
  lengthJitter: number
  opacity: number
}

function spawnParticle(viewportW: number, viewportH: number): Particle {
  return {
    x: viewportW + Math.random() * viewportW * 0.4,
    y: Math.random() * viewportH,
    lengthJitter: 0.7 + Math.random() * 0.6,
    opacity: 0.15 + Math.random() * 0.35,
  }
}

function initParticles(viewportW: number, viewportH: number): Particle[] {
  return Array.from({ length: LIGHT_SPEED_PARTICLE_COUNT }, () => {
    const p = spawnParticle(viewportW, viewportH)
    p.x = Math.random() * viewportW
    return p
  })
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  width: number,
  height: number,
  kmPerSecond: number
) {
  const baseLength = travelStreakLengthPx(kmPerSecond)
  const intensity = travelParticleIntensity(kmPerSecond)
  ctx.clearRect(0, 0, width, height)
  for (const p of particles) {
    const streakLen = baseLength * p.lengthJitter
    const x0 = p.x
    const x1 = p.x + streakLen
    const grad = ctx.createLinearGradient(x0, p.y, x1, p.y)
    grad.addColorStop(0, `rgba(255,255,255,0)`)
    grad.addColorStop(0.35, `rgba(254,240,138,${p.opacity * 0.5 * intensity})`)
    grad.addColorStop(1, `rgba(251,191,36,${p.opacity * intensity})`)
    ctx.strokeStyle = grad
    ctx.lineWidth = 1 + Math.min(2, streakLen / 80)
    ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(x0, p.y)
    ctx.lineTo(x1, p.y)
    ctx.stroke()
  }
}

export function LightSpeedParticles({
  wrapperRef,
  active,
  paused = false,
  kmPerSecond,
  embedded = false,
}: {
  wrapperRef: RefObject<HTMLDivElement | null>
  active: boolean
  paused?: boolean
  kmPerSecond: number
  embedded?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const kmPerSecondRef = useRef(kmPerSecond)
  const pausedRef = useRef(paused)
  const particlesRef = useRef<Particle[]>([])
  const loopRef = useRef<{
    start: () => void
    stop: () => void
    paint: () => void
  } | null>(null)
  kmPerSecondRef.current = kmPerSecond
  pausedRef.current = paused

  useLayoutEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    const wrapper = wrapperRef.current
    if (!canvas || !wrapper) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let raf = 0
    let last = performance.now()
    let width = 0
    let height = 0
    let loopRunning = false

    const paint = () => {
      if (width <= 0 || height <= 0) return
      drawParticles(
        ctx,
        particlesRef.current,
        width,
        height,
        kmPerSecondRef.current
      )
    }

    const resize = () => {
      const w = wrapper.clientWidth
      const h = wrapper.clientHeight
      if (w <= 0 || h <= 0) return
      const dpr = canvasBackingDpr(2)
      width = w
      height = h
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (particlesRef.current.length === 0) {
        particlesRef.current = initParticles(w, h)
      }
      paint()
    }

    const stop = () => {
      loopRunning = false
      cancelAnimationFrame(raf)
      raf = 0
    }

    const tick = (now: number) => {
      const w = wrapperRef.current
      const c = canvasRef.current
      if (!w || !c || width <= 0 || height <= 0) {
        if (pausedRef.current) {
          loopRunning = false
          return
        }
        raf = requestAnimationFrame(tick)
        return
      }

      if (pausedRef.current) {
        loopRunning = false
        raf = 0
        paint()
        return
      }

      const dt = Math.min(0.08, Math.max(0, (now - last) / 1000))
      last = now

      const kmPerSec = kmPerSecondRef.current
      const speed = travelParticleSpeedPxPerSec(kmPerSec)
      const baseLength = travelStreakLengthPx(kmPerSec)
      const particles = particlesRef.current

      for (const p of particles) {
        p.x -= speed * dt
        const streakLen = baseLength * p.lengthJitter
        if (p.x + streakLen < 0) {
          const next = spawnParticle(width, height)
          p.x = next.x
          p.y = next.y
          p.lengthJitter = next.lengthJitter
          p.opacity = next.opacity
        }
      }

      paint()
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (loopRunning || pausedRef.current) return
      loopRunning = true
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrapper)
    const unsubscribeDpr = subscribeExportPixelRatio(resize)
    loopRef.current = { start, stop, paint }
    if (!pausedRef.current) start()

    return () => {
      loopRef.current = null
      stop()
      ro.disconnect()
      unsubscribeDpr()
      particlesRef.current = []
    }
  }, [active, wrapperRef])

  useLayoutEffect(() => {
    if (!active) return
    const loop = loopRef.current
    if (!loop) return
    if (paused) {
      loop.stop()
      loop.paint()
      return
    }
    loop.start()
  }, [active, paused])

  useLayoutEffect(() => {
    if (!active || !paused) return
    loopRef.current?.paint()
  }, [active, kmPerSecond, paused])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      className={cn(
        "pointer-events-none z-[20]",
        embedded
          ? "absolute inset-0 h-full w-full"
          : "fixed inset-x-0 top-(--app-header-h) h-[calc(100svh-var(--app-header-h))] w-full"
      )}
      aria-hidden
    />
  )
}
