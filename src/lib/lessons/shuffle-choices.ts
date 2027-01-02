import type { LessonStep } from "./types"

function shuffleCopy<T>(items: readonly T[], random: () => number): T[] {
  const next = [...items]
  for (let index = next.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1))
    const current = next[index]!
    next[index] = next[swapIndex]!
    next[swapIndex] = current
  }
  return next
}

export function shuffleChoiceOptions(
  steps: LessonStep[],
  random: () => number = Math.random
): LessonStep[] {
  return steps.map((step) => {
    if (step.task.type !== "choice") return step
    return {
      ...step,
      task: {
        ...step.task,
        options: shuffleCopy(step.task.options, random),
      },
    }
  })
}
