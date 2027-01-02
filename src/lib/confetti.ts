import confetti from "canvas-confetti"

export function burstConfetti({ x, y }: { x: number; y: number }) {
  const width = window.innerWidth
  const height = window.innerHeight
  if (width <= 0 || height <= 0) return
  void confetti({
    particleCount: 80,
    spread: 70,
    origin: {
      x: x / width,
      y: y / height,
    },
    disableForReducedMotion: true,
  })
}
