/** Gap between compact card badges. Matches the `gap-1` class on the row. */
export const DISK_ART_BADGE_ROW_GAP_PX = 4

function rowWidth(
  widths: readonly number[],
  gap = DISK_ART_BADGE_ROW_GAP_PX
): number {
  if (widths.length === 0) return 0
  return (
    widths.reduce((sum, width) => sum + width, 0) + gap * (widths.length - 1)
  )
}

/**
 * How many badges fit on one compact card row.
 * When some badges do not fit, room is kept for the overflow `+x` badge.
 */
export function visibleDiskArtBadgeCount(
  badgeWidths: readonly number[],
  overflowBadgeWidth: number,
  availableWidth: number,
  gap = DISK_ART_BADGE_ROW_GAP_PX
): number {
  if (badgeWidths.length === 0 || availableWidth <= 0) return 0
  if (rowWidth(badgeWidths, gap) <= availableWidth) return badgeWidths.length

  for (let count = badgeWidths.length - 1; count >= 0; count--) {
    const shown = rowWidth(badgeWidths.slice(0, count), gap)
    const needed =
      count === 0 ? overflowBadgeWidth : shown + gap + overflowBadgeWidth
    if (needed <= availableWidth) return count
  }
  return 0
}
