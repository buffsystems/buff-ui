// The transcript's scroll rule (#969, CH-06, R2-06/07/09). Pure: the screen feeds it scroll positions and
// «the content grew», and does the move it answers with. The newest turn keeps a window's room
// under itself (the design system's `.ui-turn--last`), so «to the end» right after a send puts
// the new message at the top of the window.
export interface Follow {
  /** The view sticks to the end as the answer grows. */
  following: boolean
  /** The end is out of sight: the «to the newest» button shows. */
  away: boolean
  /** Something arrived below while the reader was away. */
  fresh: boolean
  /** The last scroll position heard. */
  top: number
  /**
   * The view was left at the start of an answer that outgrew the window: it stays there until
   * the reader moves it. The screen's own moves (it scrolls to that start) do not count.
   */
  parked?: boolean
}

export type FollowEvent =
  | {
      type: 'scrolled'
      top: number
      /** Pixels between the view's bottom and the end. */ fromEnd: number
      /** The screen moved the view itself — not the reader. Absent: taken as the reader's. */
      auto?: boolean
    }
  /** The transcript grew by itself; `fits` — the newest exchange still fits its room. */
  | { type: 'grew'; fits?: boolean }
  /** The person opened or closed something: the view stays put; how far the end is now. */
  | { type: 'own'; fromEnd: number }
  | { type: 'sent' }
  /** Another chat in the same view: where the reader stood in the last one says nothing of it. */
  | { type: 'opened' }
  /** The screen put the view at a place inside the transcript (a found message). */
  | { type: 'placed' }
  | { type: 'toEnd' }

export type Move = 'toEnd' | 'toEndSmooth'

/** Closer to the end than this is «at the end». */
export const NEAR_END = 64

export const FOLLOWING: Follow = { following: true, away: false, fresh: false, top: 0 }

export function follow(state: Follow, event: FollowEvent): { state: Follow; move?: Move } {
  switch (event.type) {
    case 'opened':
      return { state: FOLLOWING, move: 'toEnd' }
    case 'sent':
    case 'toEnd':
      return {
        state: { ...state, following: true, away: false, fresh: false, parked: false },
        move: 'toEndSmooth',
      }
    case 'placed':
      // What the list drew before it was placed is not news.
      return { state: { ...state, following: false, away: true, parked: true, fresh: false } }
    case 'grew':
      if (!state.following) return { state: { ...state, fresh: true } }
      // An answer taller than the window is read from its top: following stops there.
      if (event.fits === false)
        return { state: { ...state, following: false, away: true, fresh: true, parked: true } }
      return { state, move: 'toEnd' }
    case 'own': {
      const near = event.fromEnd <= NEAR_END
      return {
        state: { ...state, following: near, away: !near, fresh: near ? false : state.fresh },
      }
    }
    case 'scrolled': {
      // Parked at an answer's start, the screen's own move there must not read as «the reader
      // came back to the end» — the answer may be only a little taller than the window.
      if (state.parked && event.auto) return { state: { ...state, top: event.top } }
      const near = event.fromEnd <= NEAR_END
      // Only a move UP is the reader leaving; the end running away (content grew) is not.
      const left = event.top < state.top - 1 && !near
      const following = near ? true : left ? false : state.following
      return {
        state: {
          following,
          away: !near && !following,
          fresh: near ? false : state.fresh,
          top: event.top,
          parked: false,
        },
      }
    }
  }
}
