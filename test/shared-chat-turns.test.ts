// The chat folded into turns (#969, #972) — the fold every client draws from. The long suite
// over a fake machine's chats runs in the clients' repository; here are the fold's own rules.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import { foldChat, type MessageRec, type Turn } from '../src/shared/chat/index.ts'

const user = (id: string, text: string, at: number): MessageRec => ({
  type: 'user',
  id,
  text,
  time: { created: at },
})
const tool = (id: string, name: string, status: 'completed' | 'error' | 'running') => ({
  type: 'tool' as const,
  id,
  name,
  state: { status, input: { path: 'a.txt' } },
  time: { created: 0, ran: 1000, completed: 3000 },
})
const turns = (messages: MessageRec[], running = false): Turn[] =>
  foldChat(messages, { running, waiting: false }).flatMap((r) =>
    r.kind === 'turn' ? [r.turn] : [],
  )

describe('a chat folded into turns', () => {
  it('one question and what the agent did in answer is one turn', () => {
    const [turn, ...rest] = turns([
      user('u1', 'прочитай', 0),
      {
        type: 'assistant',
        id: 'a1',
        content: [tool('t1', 'read', 'completed'), { type: 'text', text: 'Готово' }],
        time: { created: 1, completed: 5000 },
      },
      { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 5000 } },
    ])
    assert.equal(rest.length, 0)
    assert.equal(turn!.status, 'done')
    assert.equal(turn!.steps, 1)
    assert.equal(turn!.answer?.text, 'Готово')
    assert.equal(turn!.user?.text, 'прочитай')
  })

  it('the last turn of a running chat runs; a stopped one says so', () => {
    const asked = [user('u1', 'сделай', 0)]
    assert.equal(turns(asked, true)[0]!.status, 'running')
    const stopped = turns([
      ...asked,
      { type: 'idle', id: 'i1', outcome: 'interrupted', time: { created: 9 } },
    ])
    assert.equal(stopped[0]!.status, 'stopped')
  })

  it('a step that failed is counted, and the turn that recovered is still done', () => {
    const [turn] = turns([
      user('u1', 'почини', 0),
      {
        type: 'assistant',
        id: 'a1',
        content: [
          tool('t1', 'shell', 'error'),
          tool('t2', 'shell', 'completed'),
          { type: 'text', text: 'Починил' },
        ],
        time: { created: 1, completed: 9000 },
      },
      { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 9000 } },
    ])
    assert.equal(turn!.status, 'done')
    assert.equal(turn!.steps, 2)
    assert.equal(turn!.failedSteps, 1)
  })

  it('two questions are two turns', () => {
    const all = turns([
      user('u1', 'раз', 0),
      {
        type: 'assistant',
        id: 'a1',
        content: [{ type: 'text', text: 'один' }],
        time: { created: 1, completed: 2 },
      },
      { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 2 } },
      user('u2', 'два', 3),
    ])
    assert.deepEqual(
      all.map((t) => t.user?.id),
      ['u1', 'u2'],
    )
  })
})
