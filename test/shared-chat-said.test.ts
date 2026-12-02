// #1064: a turn is drawn in its order — what the agent said on its way is a piece of its own
// between the parts of its work, as the window draws it; each part of the work has its own line.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import {
  chatWords,
  foldChat,
  headlineOf,
  piecesOf,
  summaryLine,
  type MessageRec,
  type PartRec,
  type Turn,
} from '../src/shared/chat/index.ts'

const t = chatWords('ru')
const run = (id: string, at: number, took: number, done = true): PartRec => ({
  type: 'tool',
  id,
  name: 'bash',
  state: { status: done ? 'completed' : 'running', input: { command: `make ${id}` } },
  time: { created: at, ran: at, ...(done ? { completed: at + took } : {}) },
})
const said = (text: string): PartRec => ({ type: 'text', text })
const turnOf = (content: PartRec[], ended?: number): Turn => {
  const messages: MessageRec[] = [
    { type: 'user', id: 'u1', text: 'Проверь', time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content,
      time: { created: 0, ...(ended !== undefined ? { completed: ended } : {}) },
    },
    ...(ended !== undefined
      ? [
          {
            type: 'idle' as const,
            id: 'i1',
            outcome: 'succeeded' as const,
            time: { created: ended },
          },
        ]
      : []),
  ]
  const row = foldChat(messages, { running: ended === undefined, waiting: false }).find(
    (r) => r.kind === 'turn',
  )
  assert.ok(row?.kind === 'turn')
  return row.turn
}
const kinds = (turn: Turn) => piecesOf(turn).map((p) => p.kind)
const works = (turn: Turn) => piecesOf(turn).flatMap((p) => (p.kind === 'work' ? [p.turn] : []))

describe('a turn in its order', () => {
  const content = [
    said('Проверю отчёт.'),
    run('t1', 1_000, 4_000),
    run('t2', 5_000, 5_000),
    said('Похоже на стенд.'),
    run('t3', 12_000, 8_000),
  ]

  it('text, the work after it, text, the work after it', () => {
    const turn = turnOf([...content, said('Статья в порядке.')], 25_000)
    assert.deepEqual(kinds(turn), ['said', 'work', 'said', 'work'])
    const [first, second] = works(turn)
    assert.equal(first!.steps, 2)
    assert.equal(second!.steps, 1)
    // The text after the last step is the answer, not a piece.
    assert.equal(turn.answer?.text, 'Статья в порядке.')
    const texts = piecesOf(turn).flatMap((p) => (p.kind === 'said' ? [p.said.text] : []))
    assert.deepEqual(texts, ['Проверю отчёт.', 'Похоже на стенд.'])
  })

  it('each part of the work is timed by its own steps', () => {
    const turn = turnOf([...content, said('Статья в порядке.')], 25_000)
    const [first, second] = works(turn)
    assert.equal(summaryLine(first!, 0, t, 'ru'), 'Работал 10 с · 2 шага')
    // The last part ends with the turn.
    assert.equal(summaryLine(second!, 0, t, 'ru'), 'Работал 15 с · 1 шаг')
  })

  it('only the last part is at work, and its line is its step — the text is read above it', () => {
    const turn = turnOf([...content.slice(0, 4), run('t3', 12_000, 0, false)])
    const [first, second] = works(turn)
    assert.equal(first!.status, 'done')
    assert.equal(second!.status, 'running')
    assert.equal(headlineOf(second!, t).kind, 'step')
  })

  it('texts in a row are one piece; a text sent whole only in part says so', () => {
    const turn = turnOf(
      [said('Раз.'), { type: 'text', text: 'Два', clipped: true }, run('t1', 1_000, 1_000)],
      3_000,
    )
    const [piece] = piecesOf(turn)
    assert.ok(piece?.kind === 'said')
    assert.equal(piece.said.text, 'Раз.\n\nДва')
    assert.equal(piece.said.clipped, true)
    assert.equal(piece.said.message, 'a1')
  })

  it('a turn that said nothing on its way is one piece: itself', () => {
    const turn = turnOf([run('t1', 1_000, 1_000), said('Готово.')], 3_000)
    const pieces = piecesOf(turn)
    assert.equal(pieces.length, 1)
    assert.ok(pieces[0]!.kind === 'work' && pieces[0]!.turn === turn)
  })
})

describe('what a part of the work amounts to', () => {
  it('rounds of the model, its actions, and their kinds named once each', async () => {
    const { workBadges, workedLine } = await import('../src/shared/chat/index.ts')
    const messages: MessageRec[] = [
      { type: 'user', id: 'u1', text: 'Проверь', time: { created: 0 } },
      {
        type: 'assistant',
        id: 'a1',
        content: [
          { type: 'reasoning', text: 'Сначала файлы.', time: { created: 0, completed: 1_000 } },
          run('t1', 1_000, 1_000),
          run('t2', 2_000, 1_000),
        ],
        time: { created: 0, completed: 3_000 },
      },
      {
        type: 'assistant',
        id: 'a2',
        content: [
          {
            type: 'tool',
            id: 't3',
            name: 'read',
            state: { status: 'completed', input: { path: 'a.txt' } },
            time: { created: 3_000, ran: 3_000, completed: 4_000 },
          },
          run('t4', 4_000, 1_000),
        ],
        time: { created: 3_000, completed: 5_000 },
      },
      {
        type: 'assistant',
        id: 'a3',
        content: [said('Готово.')],
        time: { created: 5_000, completed: 6_000 },
      },
      { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 6_000 } },
    ]
    const row = foldChat(messages, { running: false, waiting: false }).find(
      (r) => r.kind === 'turn',
    )
    assert.ok(row?.kind === 'turn')
    assert.deepEqual(workBadges(row.turn, t, 'ru'), {
      rounds: '2 шага',
      actions: '4 действия',
      kinds: 'Команды, Чтение',
    })
    assert.equal(workedLine(row.turn, 0, t), 'Работал 6 с')
    // No actions — no pills: the line is the whole of it.
    const only = turnOf([said('Готово.')], 1_000)
    assert.equal(workBadges(only, t, 'ru'), null)
    assert.equal(workedLine(only, 0, t), null)
  })
})
