// Pictures in a chat (#1033): a picture the agent made or the person sent is shown as a small
// preview of itself — a tile of one height that keeps the picture's proportions, several in a
// wrapping row; a press opens the whole picture. What cannot be shown small stays a file's card.
// One rule for the web client, the desktop window and the phone. Pure.

/** A tile's height (px): on a wide screen and on a phone. */
export const PICTURE_TILE = { height: 160, compact: 128 } as const
/** A tile is never narrower or wider than this many heights: a strip is cut to fit. */
export const PICTURE_RATIO = { min: 0.6, max: 2, unknown: 4 / 3 } as const
/** A picture smaller than this on both sides (an icon) is shown as it is, not stretched over a tile. */
export const PICTURE_SMALL = 96

/** An icon-sized picture: it sits in the middle of its tile at its own size. */
export const isSmallPicture = (width: number, height: number): boolean =>
  width > 0 && height > 0 && width < PICTURE_SMALL && height < PICTURE_SMALL

/** How long a preview may take (ms) before its tile gives the place to the file's card (#1038). */
export const PICTURE_WAIT_MS = 20_000
/** A picture the machine cannot make small (an SVG) is read whole only up to this size. */
export const PICTURE_WHOLE_MAX = 512 * 1024
/** A machine that makes no previews yet: pictures up to this size are read whole, as before. */
export const PICTURE_OLD_MAX = 3 * 1024 * 1024

export const isPicture = (file: { mime?: string }): boolean =>
  Boolean(file.mime?.startsWith('image/'))

/** Width to height as a tile shows it; unknown or broken numbers — the placeholder's. */
export function tileRatio(width?: number, height?: number): number {
  if (!width || !height || !(width > 0) || !(height > 0)) return PICTURE_RATIO.unknown
  return Math.min(PICTURE_RATIO.max, Math.max(PICTURE_RATIO.min, width / height))
}

/** A tile's box for a picture of this ratio: one height, the width its proportions give. */
export function tileBox(ratio: number, height: number): { width: number; height: number } {
  return { width: Math.round(height * ratio), height }
}

/**
 * The files of one answer as they are shown: pictures together as tiles, everything else as
 * cards, each kind in its own order. A picture named in `asCards` (it did not load, it is too
 * heavy to read) is a card like any other file.
 */
export function splitSent<F extends { id: string; mime?: string }>(
  files: readonly F[],
  asCards: ReadonlySet<string> = new Set(),
): { pictures: F[]; cards: F[] } {
  const pictures: F[] = []
  const cards: F[] = []
  for (const file of files) (isPicture(file) && !asCards.has(file.id) ? pictures : cards).push(file)
  return { pictures, cards }
}

/**
 * After the machine refused a preview: is the file itself light enough to stand in for it?
 * `old` — the machine does not know previews at all (an earlier engine).
 */
export function readWholeInstead(bytes: number, old: boolean): boolean {
  return bytes > 0 && bytes <= (old ? PICTURE_OLD_MAX : PICTURE_WHOLE_MAX)
}

/** A preview's bytes as the address an image shows. */
export const pictureUri = (mime: string, base64: string): string => `data:${mime};base64,${base64}`
