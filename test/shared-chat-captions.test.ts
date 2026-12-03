// #1072: a round of the model that said nothing shows its short thought as a caption over its
// actions; long thoughts, thoughts in a round that spoke and thoughts still written stay rows.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import {
  CAPTION_WORDS,
  foldChat,
  piecesOf,
  type MessageRec,
  type PartRec,
  type Turn,
} from '../src/shared/chat/index.ts'

const think = (text: string, at: number, streaming = false): PartRec => ({
  type: 'reasoning',
  text,
  ...(streaming
    ? { streaming: true, time: { created: at } }
    : { time: { created: at, completed: at + 500 } }),
})
const read = (id: string, at: number): PartRec => ({
  type: 'tool',
  id,
  name: 'read',
  state: { status: 'completed', input: { path: `${id}.txt` } },
  time: { created: at, ran: at, completed: at + 500 },
})
const round = (id: string, at: number, ...content: PartRec[]): MessageRec => ({
  type: 'assistant',
  id,
  content,
  time: { created: at, completed: at + 1_000 },
})
const asked: MessageRec = { type: 'user', id: 'u1', text: 'Изучи проекты', time: { created: 0 } }
const turnOf = (messages: MessageRec[], running = false): Turn => {
  const row = foldChat(messages, { running, waiting: false }).find((r) => r.kind === 'turn')
  assert.ok(row?.kind === 'turn')
  return row.turn
}
const LONG = Array.from({ length: CAPTION_WORDS }, (_, n) => `word${n}`).join(' ')
const shape = (turn: Turn) =>
  piecesOf(turn).map((p) =>
    p.kind === 'work'
      ? { caption: p.caption ?? null, entries: p.turn.entries.map((e) => e.kind) }
      : p.kind,
  )

describe('thought captions', () => {
  it('a short thought of a silent round heads its actions; the next one starts a new part', () => {
    const turn = turnOf([
      asked,
      round('a1', 1_000, think('Let me look at the projects.', 1_000), read('t1', 1_500)),
      round('a2', 3_000, read('t2', 3_000)),
      round('a3', 5_000, think('Now search.', 5_000), read('t3', 5_500)),
      { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 7_000 } },
    ])
    assert.deepEqual(shape(turn), [
      { caption: 'Let me look at the projects.', entries: ['step', 'step'] },
      { caption: 'Now search.', entries: ['step'] },
    ])
  })

  it('a long thought stays a row, and a turn without captions is one piece', () => {
    const turn = turnOf([asked, round('a1', 1_000, think(LONG, 1_000), read('t1', 1_500))])
    assert.deepEqual(shape(turn), [{ caption: null, entries: ['thought', 'step'] }])
  })

  it('a round that spoke keeps its thought as a row: its text says what it does', () => {
    const turn = turnOf([
      asked,
      round(
        'a1',
        1_000,
        think('Short.', 1_000),
        { type: 'text', text: 'Посмотрю проекты.' },
        read('t1', 1_500),
      ),
    ])
    assert.equal(
      piecesOf(turn).some((p) => p.kind === 'work' && p.caption),
      false,
    )
  })

  it('a round whose text became the answer keeps its thoughts as rows', () => {
    const turn = turnOf([
      asked,
      round('a1', 1_000, think('Short.', 1_000), read('t1', 1_500), {
        type: 'text',
        text: 'Готово',
      }),
    ])
    assert.equal(turn.answer?.text, 'Готово')
    assert.equal(
      piecesOf(turn).some((p) => p.kind === 'work' && p.caption),
      false,
    )
  })

  it('a thought still written is not a caption yet: it would flicker as it grows', () => {
    const turn = turnOf(
      [
        asked,
        {
          type: 'assistant',
          id: 'a1',
          content: [think('Let me', 1_000, true)],
          time: { created: 1_000 },
        },
      ],
      true,
    )
    assert.equal(
      piecesOf(turn).some((p) => p.kind === 'work' && p.caption),
      false,
    )
  })

  it('the running part keeps the latest caption over its live line', () => {
    const turn = turnOf(
      [
        asked,
        round('a1', 1_000, read('t1', 1_000)),
        {
          type: 'assistant',
          id: 'a2',
          content: [
            think('Now README.', 3_000),
            {
              type: 'tool',
              id: 't2',
              name: 'read',
              state: { status: 'running', input: { path: 'R.md' } },
              time: { created: 3_500, ran: 3_500 },
            },
          ],
          time: { created: 3_000 },
        },
      ],
      true,
    )
    const pieces = piecesOf(turn)
    const last = pieces.at(-1)
    assert.ok(last?.kind === 'work')
    assert.equal(last.caption, 'Now README.')
    assert.equal(last.turn.status, 'running')
  })

  it('a caption with nothing after it in a finished turn is a thought again', () => {
    const turn = turnOf([
      asked,
      round('a1', 1_000, read('t1', 1_000)),
      round('a2', 3_000, think('Done looking.', 3_000)),
      { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 5_000 } },
    ])
    assert.deepEqual(shape(turn), [{ caption: null, entries: ['step', 'thought'] }])
  })
})
