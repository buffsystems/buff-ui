// #1093: the agent's questions stay in the transcript once answered — a card between the turn's
// work: what it did before it asked, what the person answered, what it did after.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import {
  questionsOf,
  foldChat,
  piecesOf,
  type MessageRec,
  type ToolPartRec,
  type Turn,
} from '../src/shared/chat/index.ts'

const read = (id: string, at: number): ToolPartRec => ({
  type: 'tool',
  id,
  name: 'read',
  state: { status: 'completed', input: { path: `${id}.txt` } },
  time: { created: at, ran: at, completed: at + 500 },
})
const QUESTIONS = [
  {
    header: 'Стек',
    question: 'На чём делать бэкенд?',
    multiple: false,
    options: [
      { label: 'Node.js (Recommended)', description: 'как остальные службы' },
      { label: 'Go', description: 'быстрее' },
    ],
  },
  {
    header: 'Тесты',
    question: 'Какие тесты нужны?',
    multiple: true,
    options: [
      { label: 'Модульные', description: '' },
      { label: 'Сквозные', description: '' },
    ],
  },
]
const question = (
  id: string,
  at: number,
  state: { status: 'running' | 'completed' | 'error'; answers?: string[][] },
): ToolPartRec => ({
  type: 'tool',
  id,
  name: 'question',
  state: {
    status: state.status,
    input: { questions: QUESTIONS },
    ...(state.answers ? { metadata: { answers: state.answers } } : {}),
    ...(state.status === 'error' ? { error: { message: 'The user dismissed this question' } } : {}),
  },
  time: { created: at, ran: at, ...(state.status === 'running' ? {} : { completed: at + 30_000 }) },
})
const step = (id: string, part: ToolPartRec, at: number): MessageRec => ({
  type: 'assistant',
  id,
  content: [part],
  time: { created: at, completed: at + 1_000 },
})
const turnOf = (messages: MessageRec[], running = false): Turn => {
  const row = foldChat(messages, { running, waiting: false }).find((r) => r.kind === 'turn')
  assert.ok(row?.kind === 'turn')
  return row.turn
}
const user: MessageRec = { type: 'user', id: 'u1', text: 'Сделай службу', time: { created: 0 } }
const done: MessageRec = { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 90_000 } }

describe('the agent’s questions', () => {
  it('answered: each question with what was picked, without the model’s «recommended» mark', () => {
    const call = questionsOf(
      question('q1', 1_000, {
        status: 'completed',
        answers: [['Node.js (Recommended)'], ['Модульные', 'Сквозные']],
      }),
    )
    assert.equal(call.status, 'answered')
    assert.deepEqual(call.items, [
      { header: 'Стек', question: 'На чём делать бэкенд?', answer: ['Node.js'] },
      { header: 'Тесты', question: 'Какие тесты нужны?', answer: ['Модульные', 'Сквозные'] },
    ])
    assert.equal(call.from, 1_000)
    assert.equal(call.to, 31_000)
  })

  it('an answer in the person’s own words is marked as theirs; an empty one is unanswered', () => {
    const call = questionsOf(
      question('q1', 1_000, { status: 'completed', answers: [['Rust, как в ядре'], []] }),
    )
    assert.deepEqual(call.items[0], {
      header: 'Стек',
      question: 'На чём делать бэкенд?',
      answer: ['Rust, как в ядре'],
      own: true,
    })
    assert.deepEqual(call.items[1]!.answer, [])
  })

  it('waiting while the dock asks; dismissed when the person closed the questions', () => {
    assert.equal(questionsOf(question('q1', 1_000, { status: 'running' })).status, 'waiting')
    assert.equal(questionsOf(question('q1', 1_000, { status: 'error' })).status, 'dismissed')
  })

  it('broken off, not skipped, when the turn stopped before the person answered (#1312)', () => {
    const cut = question('q1', 1_000, { status: 'error' })
    cut.state.error = { type: 'aborted', message: 'Tool execution interrupted' }
    assert.equal(questionsOf(cut).status, 'broken')
  })

  it('is a card between the work before and the work after it, in order', () => {
    const turn = turnOf([
      user,
      step('a1', read('r1', 500), 500),
      step(
        'a2',
        question('q1', 1_000, { status: 'completed', answers: [['Go'], ['Модульные']] }),
        1_000,
      ),
      step('a3', read('r2', 40_000), 40_000),
      done,
    ])
    const pieces = piecesOf(turn)
    assert.deepEqual(
      pieces.map((p) => p.kind),
      ['work', 'asked', 'work'],
    )
    const [before, card, after] = pieces
    assert.ok(before?.kind === 'work' && card?.kind === 'asked' && after?.kind === 'work')
    assert.equal(before.turn.steps, 1)
    assert.equal(before.turn.endedAt, 1_000)
    assert.equal(card.asked.status, 'answered')
    assert.equal(card.asked.items[0]!.answer[0], 'Go')
    // The work after it is timed from the answer.
    assert.equal(after.turn.startedAt, 31_000)
    assert.equal(after.turn.steps, 1)
  })

  it('while it waits for the answer, its card is what the turn is doing', () => {
    const turn = turnOf(
      [
        user,
        step('a1', read('r1', 500), 500),
        step('a2', question('q1', 1_000, { status: 'running' }), 1_000),
      ],
      true,
    )
    assert.deepEqual(
      piecesOf(turn).map((p) => p.kind),
      ['work', 'asked'],
    )
  })
})
