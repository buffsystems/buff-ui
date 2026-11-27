// The transcript's scroll rule (#969, CH-06): a send takes the view to the new message and the
// view follows the answer until the person scrolls up; back at the end, it follows again.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import { follow, FOLLOWING, type Follow } from '../src/shared/follow.ts'

const at = (top: number, fromEnd: number) => ({ type: 'scrolled' as const, top, fromEnd })
const run = (state: Follow, ...events: Parameters<typeof follow>[1][]) =>
  events.reduce((s, e) => follow(s, e).state, state)

describe('follow', () => {
  it('a chat opens at its end and follows', () => {
    assert.partialDeepStrictEqual(follow(FOLLOWING, { type: 'grew' }), { move: 'toEnd' })
  })
  it('scrolling up stops the following: growth moves nothing and the way down shows', () => {
    const up = run(FOLLOWING, at(900, 0), at(600, 300))
    assert.partialDeepStrictEqual(up, { following: false, away: true })
    const grown = follow(up, { type: 'grew' })
    assert.equal(grown.move, undefined)
    assert.equal(grown.state.fresh, true)
  })
  it('a small move near the end is not «scrolled up»', () => {
    assert.partialDeepStrictEqual(run(FOLLOWING, at(900, 0), at(880, 20)), {
      following: true,
      away: false,
    })
  })
  it('the view growing under a following reader does not read as their scroll', () => {
    // Content grew: the same top, farther from the end — then the follow brings it down.
    const s = run(FOLLOWING, at(900, 0), at(900, 240))
    assert.equal(s.following, true)
  })
  it('back at the end by hand, it follows again and the mark is gone', () => {
    const s = run(FOLLOWING, at(900, 0), at(600, 300), { type: 'grew' }, at(1_190, 10))
    assert.partialDeepStrictEqual(s, { following: true, away: false, fresh: false })
  })
  it('sending always goes to the end and follows, wherever the reader was', () => {
    const up = run(FOLLOWING, at(900, 0), at(100, 800))
    const sent = follow(up, { type: 'sent' })
    assert.partialDeepStrictEqual(sent, {
      move: 'toEndSmooth',
      state: { following: true, fresh: false },
    })
  })
  it('the button takes the reader down', () => {
    const up = run(FOLLOWING, at(900, 0), at(100, 800))
    assert.partialDeepStrictEqual(follow(up, { type: 'toEnd' }), {
      move: 'toEndSmooth',
      state: { following: true },
    })
  })
  it('an answer taller than the window stops the following at its top and shows the way down', () => {
    const s = follow(FOLLOWING, { type: 'grew', fits: false })
    assert.equal(s.move, undefined)
    assert.partialDeepStrictEqual(s.state, { following: false, away: true, fresh: true })
  })
  it('what the person opens is not news: no move, no «new below» mark', () => {
    const opened = follow(FOLLOWING, { type: 'own', fromEnd: 400 })
    assert.equal(opened.move, undefined)
    assert.partialDeepStrictEqual(opened.state, { following: false, away: true, fresh: false })
    assert.partialDeepStrictEqual(follow(opened.state, { type: 'own', fromEnd: 0 }).state, {
      following: true,
      away: false,
    })
  })
})

// #972: parked at the start of an answer that outgrew the window, the view is the reader's to
// move — the screen's own scroll to that start is not «back at the end».
it('a parked view ignores the screen’s own moves and yields to the reader’s', () => {
  const sent = follow(FOLLOWING, { type: 'sent' }).state
  const parked = follow(sent, { type: 'grew', fits: false }).state
  assert.equal(parked.parked, true)
  assert.equal(parked.following, false)
  const own = follow(parked, { type: 'scrolled', top: 900, fromEnd: 10, auto: true }).state
  assert.deepEqual([own.following, own.parked, own.top], [false, true, 900])
  const reader = follow(own, { type: 'scrolled', top: 910, fromEnd: 0 }).state
  assert.deepEqual([reader.following, reader.away, reader.parked], [true, false, false])
})

it('a view put at a place has nothing «new» below until something arrives', () => {
  const drawn = follow({ ...FOLLOWING, following: false, away: true }, { type: 'grew' }).state
  assert.equal(drawn.fresh, true)
  const placed = follow(drawn, { type: 'placed' }).state
  assert.deepEqual([placed.fresh, placed.away, placed.following], [false, true, false])
  assert.equal(follow(placed, { type: 'grew' }).state.fresh, true)
})
