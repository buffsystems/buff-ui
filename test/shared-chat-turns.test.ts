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
    assert.equal(stopped[0]!.idled, undefined)
    // Nothing happened for long and the engine interrupted it (#1106): stopped, not by the person.
    const idled = turns([
      ...asked,
      {
        type: 'idle',
        id: 'i1',
        outcome: 'interrupted',
        reason: 'inactivity',
        time: { created: 9 },
      },
    ])
    assert.equal(idled[0]!.status, 'stopped')
    assert.equal(idled[0]!.idled, true)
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

  // #1022: a goal goes on after the turn's end with a service message, not the person's: the
  // work that follows is the same turn, and it is running again — not «done» with failed steps.
  it('work after the turn ended keeps the turn going', () => {
    const [turn, ...rest] = turns(
      [
        user('u1', 'цель', 0),
        {
          type: 'assistant',
          id: 'a1',
          content: [{ type: 'text', text: 'первая итерация' }],
          time: { created: 1, completed: 2 },
        },
        { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 2 } },
        {
          type: 'synthetic',
          id: 's1',
          metadata: { source: 'buff-goal' },
          time: { created: 3 },
        },
        {
          type: 'assistant',
          id: 'a2',
          content: [tool('t1', 'shell', 'running')],
          time: { created: 4 },
        },
      ],
      true,
    )
    assert.equal(rest.length, 0)
    assert.equal(turn!.status, 'running')
    assert.equal(turn!.failedSteps, 0)
    assert.equal(turn!.endedAt, undefined)
  })
})

// #1003: the card of a subagent showed the wrapper its parent model reads the result in.
describe("a subagent's result", () => {
  it('is its text, without the wrapper; a cut one loses only the opening tag', async () => {
    const { subagentResult } = await import('../src/shared/chat/index.ts')
    assert.equal(
      subagentResult(
        '<subagent sessionID="ses_1" state="completed">\nВердикт: FAIL.\n\nДетали\n</subagent>',
      ),
      'Вердикт: FAIL.\n\nДетали',
    )
    assert.equal(
      subagentResult('<subagent sessionID="ses_1" state="completed">\nНачало…'),
      'Начало…',
    )
    assert.equal(subagentResult('Просто текст'), 'Просто текст')
  })

  it("is the subagent step's output in the turn", () => {
    const [turn] = turns([
      user('u1', 'проверь', 0),
      {
        type: 'assistant',
        id: 'a1',
        content: [
          {
            ...tool('t1', 'subagent', 'completed'),
            state: {
              status: 'completed',
              input: { description: 'Ревью' },
              content: [
                {
                  type: 'text',
                  text: '<subagent sessionID="s" state="completed">\nИтог\n</subagent>',
                },
              ],
            },
          },
        ],
        time: { created: 1, completed: 5000 },
      },
    ])
    const step = turn!.entries.find((e) => e.kind === 'step')
    assert.equal(step?.kind === 'step' && step.output, 'Итог')
  })
})
