import { useWindowDimensions } from 'react-native'
import { useFrameWidth } from './theme.tsx'

/*
  A tablet is not a stretched phone (#972: FF-02…FF-04, FF-08, IA-06). Two widths decide:
  from WIDE_FROM the screen's content keeps a reading width in the middle instead of running
  edge to edge; from TWO_PANE_FROM a chat shows what it opens — a file, the changes — beside
  the transcript instead of in its place.
*/

/** From this width a screen's content is a column in the middle. */
export const WIDE_FROM = 700
/** The reading width of that column. */
export const COLUMN = 720
/** From this width a chat has room for a second pane. */
export const TWO_PANE_FROM = 900

/** The window as the layout reads it. */
export function useWide(): { wide: boolean; twoPane: boolean } {
  const window = useWindowDimensions().width
  // A showcase draws a device inside a larger window: the device's width is what counts.
  const width = useFrameWidth() ?? window
  return { wide: width >= WIDE_FROM, twoPane: width >= TWO_PANE_FROM }
}

/** A column in the middle on a wide window; nothing on a phone. */
export const column = (wide: boolean) =>
  wide ? ({ alignSelf: 'center', width: '100%', maxWidth: COLUMN } as const) : null
