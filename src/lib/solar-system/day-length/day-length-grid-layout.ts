/** Smallest picture before the grid scrolls instead of shrinking further. */
export const DAY_LENGTH_MIN_DISK_PX = 72

/** Gap between cards. Matches the `gap-2` class on the grid. */
export const DAY_LENGTH_GRID_GAP_PX = 8

/**
 * Name, period, the parent line, the rotation count, and one badge row.
 * The period can wrap to two lines. Used only to choose a column count.
 */
export const DAY_LENGTH_CAPTION_PX = 136

export type DayLengthGridLayout = {
  columns: number
  scroll: boolean
}

/** Column count that makes each picture as large as possible inside the window. */
export function dayLengthGridLayout(
  count: number,
  width: number,
  height: number,
  gap = DAY_LENGTH_GRID_GAP_PX,
  captionPx = DAY_LENGTH_CAPTION_PX,
  minDiskPx = DAY_LENGTH_MIN_DISK_PX
): DayLengthGridLayout {
  if (count <= 0 || width <= 0 || height <= 0) {
    return { columns: 1, scroll: false }
  }

  let bestColumns = 1
  let bestDisk = Number.NEGATIVE_INFINITY
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns)
    const cellWidth = (width - gap * (columns - 1)) / columns
    const cellHeight = (height - gap * (rows - 1)) / rows
    const disk = Math.min(cellWidth, cellHeight - captionPx)
    if (disk > bestDisk) {
      bestDisk = disk
      bestColumns = columns
    }
  }

  if (bestDisk >= minDiskPx) {
    return { columns: bestColumns, scroll: false }
  }

  const maxColumns = Math.max(1, Math.floor((width + gap) / (minDiskPx + gap)))
  return { columns: Math.min(count, maxColumns), scroll: true }
}
