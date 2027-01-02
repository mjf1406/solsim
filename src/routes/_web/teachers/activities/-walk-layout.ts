/**
 * Pack Walk the Solar System stop cards onto as few portrait sheets as
 * possible. Cards are placed tallest first; numbers stay in walk order.
 */

import { PAPER_PRINT_MARGIN_MM } from "@/lib/solar-system/scale/paper-formats"

import {
  MIN_DISK_MM,
  MIN_DOT_MM,
  walkPaperSize,
  type WalkPaperId,
  type WalkStop,
} from "./-walk-math"

export const CARD_GAP_MM = 3
export const CARD_PAD_MM = 2
export const CARD_LABEL_MM = 16
export const CARD_NOTE_MM = 7
export const LOCATOR_RING_MM = 8
export const EDGE_CARD_HEIGHT_MM = 52
export const CARD_HEADER_MM = 28
export const CARD_FOOTER_MM = 12
export const MIN_CARD_WIDTH_MM = 34

export type WalkCardKind = "disk" | "dot" | "tiny" | "edge"

export type WalkCard = {
  stop: WalkStop
  kind: WalkCardKind
  widthMm: number
  heightMm: number
}

export type PackedWalkCard = WalkCard & {
  xMm: number
  yMm: number
}

export type WalkCardPage = {
  pageNumber: number
  cards: PackedWalkCard[]
}

export type WalkCardLayout = {
  pages: WalkCardPage[]
  paperId: WalkPaperId
  sheetWidthMm: number
  sheetHeightMm: number
  packWidthMm: number
  packHeightMm: number
  packLeftMm: number
  packTopMm: number
}

export function walkCardKind(
  diameterMm: number,
  maxDiskMm: number
): WalkCardKind {
  if (diameterMm > maxDiskMm) return "edge"
  if (diameterMm >= MIN_DISK_MM) return "disk"
  if (diameterMm >= MIN_DOT_MM) return "dot"
  return "tiny"
}

export function walkCardSize(
  kind: WalkCardKind,
  diameterMm: number,
  packWidthMm: number
): { widthMm: number; heightMm: number } {
  const textBlock = CARD_LABEL_MM + CARD_NOTE_MM
  if (kind === "edge") {
    return { widthMm: packWidthMm, heightMm: EDGE_CARD_HEIGHT_MM }
  }
  if (kind === "disk") {
    const inner = Math.max(diameterMm, MIN_CARD_WIDTH_MM - 2 * CARD_PAD_MM)
    return {
      widthMm: inner + 2 * CARD_PAD_MM,
      heightMm: CARD_PAD_MM + diameterMm + textBlock + CARD_PAD_MM,
    }
  }
  return {
    widthMm: MIN_CARD_WIDTH_MM,
    heightMm: CARD_PAD_MM + LOCATOR_RING_MM + textBlock + CARD_PAD_MM,
  }
}

export function walkCardsFromStops(
  stops: readonly WalkStop[],
  packWidthMm: number,
  maxDiskMm: number
): WalkCard[] {
  return stops.map((stop) => {
    const kind = walkCardKind(stop.sizeMm, maxDiskMm)
    const size = walkCardSize(kind, stop.sizeMm, packWidthMm)
    return { stop, kind, ...size }
  })
}

export function packWalkCards(
  cards: readonly WalkCard[],
  packWidthMm: number,
  packHeightMm: number
): WalkCardPage[] {
  const sorted = [...cards].sort((a, b) => {
    if (b.heightMm !== a.heightMm) return b.heightMm - a.heightMm
    return a.stop.stopNumber - b.stop.stopNumber
  })

  const pages: WalkCardPage[] = []
  let pageCards: PackedWalkCard[] = []
  let cursorX = 0
  let cursorY = 0
  let rowHeight = 0

  const flushPage = () => {
    if (pageCards.length === 0) return
    pages.push({ pageNumber: pages.length + 1, cards: pageCards })
    pageCards = []
    cursorX = 0
    cursorY = 0
    rowHeight = 0
  }

  for (const card of sorted) {
    const width = Math.min(card.widthMm, packWidthMm)
    const height = Math.min(card.heightMm, packHeightMm)

    const fitsRow = cursorX === 0 || cursorX + width <= packWidthMm + 1e-6
    if (!fitsRow) {
      cursorX = 0
      cursorY += rowHeight + CARD_GAP_MM
      rowHeight = 0
    }

    if (cursorY + height > packHeightMm + 1e-6) {
      flushPage()
    }

    pageCards.push({
      ...card,
      widthMm: width,
      heightMm: height,
      xMm: cursorX,
      yMm: cursorY,
    })
    cursorX += width + CARD_GAP_MM
    rowHeight = Math.max(rowHeight, height)
  }

  flushPage()
  return pages
}

export function layoutWalkCards(
  stops: readonly WalkStop[],
  paperId: WalkPaperId
): WalkCardLayout {
  const paper = walkPaperSize(paperId)
  const packLeftMm = PAPER_PRINT_MARGIN_MM
  const packTopMm = PAPER_PRINT_MARGIN_MM + CARD_HEADER_MM
  const packWidthMm = paper.widthMm - 2 * PAPER_PRINT_MARGIN_MM
  const packHeightMm =
    paper.heightMm - 2 * PAPER_PRINT_MARGIN_MM - CARD_HEADER_MM - CARD_FOOTER_MM
  const maxDiskMm = Math.min(packWidthMm, packHeightMm) - CARD_LABEL_MM
  const cards = walkCardsFromStops(stops, packWidthMm, maxDiskMm)
  return {
    pages: packWalkCards(cards, packWidthMm, packHeightMm),
    paperId,
    sheetWidthMm: paper.widthMm,
    sheetHeightMm: paper.heightMm,
    packWidthMm,
    packHeightMm,
    packLeftMm,
    packTopMm,
  }
}

export function cardsOverlap(a: PackedWalkCard, b: PackedWalkCard): boolean {
  return !(
    a.xMm + a.widthMm <= b.xMm + 1e-6 ||
    b.xMm + b.widthMm <= a.xMm + 1e-6 ||
    a.yMm + a.heightMm <= b.yMm + 1e-6 ||
    b.yMm + b.heightMm <= a.yMm + 1e-6
  )
}

export function cardFitsPack(
  card: PackedWalkCard,
  packWidthMm: number,
  packHeightMm: number
): boolean {
  return (
    card.xMm >= -1e-6 &&
    card.yMm >= -1e-6 &&
    card.xMm + card.widthMm <= packWidthMm + 1e-6 &&
    card.yMm + card.heightMm <= packHeightMm + 1e-6
  )
}
