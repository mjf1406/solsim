/**
 * Layout size of an element in CSS pixels. Unlike `getBoundingClientRect()`,
 * this ignores ancestor CSS transforms such as the export preview scale.
 */
export function getLayoutCssSize(el: HTMLElement): {
  width: number
  height: number
} {
  return { width: el.clientWidth, height: el.clientHeight }
}

function layoutScale(el: HTMLElement): { x: number; y: number } {
  const rect = el.getBoundingClientRect()
  return {
    x: rect.width > 0 ? el.clientWidth / rect.width : 1,
    y: rect.height > 0 ? el.clientHeight / rect.height : 1,
  }
}

/**
 * Viewport `clientX` / `clientY` to element-local **layout CSS pixels** (the
 * element’s content box, top-left = 0,0). Converts through ancestor transforms
 * so hit-testing still matches a canvas whose layout size is larger than its
 * on-screen box.
 */
export function getCanvasLocalCssPoint(
  el: HTMLElement,
  clientX: number,
  clientY: number
): { x: number; y: number } {
  const rect = el.getBoundingClientRect()
  const scale = layoutScale(el)
  return {
    x: (clientX - rect.left) * scale.x,
    y: (clientY - rect.top) * scale.y,
  }
}

/** Screen-pixel drag delta to layout CSS pixels under ancestor transforms. */
export function screenDeltaToLayoutCss(
  el: HTMLElement,
  dx: number,
  dy: number
): { x: number; y: number } {
  const scale = layoutScale(el)
  return { x: dx * scale.x, y: dy * scale.y }
}
