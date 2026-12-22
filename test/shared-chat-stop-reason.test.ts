// Why a step failed and why the turn stopped (#1205): a failed step always says it.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import {
  activityOf,
  chatWords,
  foldChat,
  stepDetails,
  type MessageRec,
  type Step,
  type Turn,
} from '../src/shared/chat/index.ts'

const t = chatWords('ru')
const HOUR = 3_600_000

/** A turn that ran one `execute` over the connection «nx», as the engine records it. */
function turnOf(
  call: Record<string, unknown>,
  state: Record<string, unknown>,
  idle: Record<string, unknown>,
): Turn {
  const messages = [
    { type: 'user', id: 'u1', text: 'сделай', time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content: [
        {
          type: 'tool',
          id: 't1',
          name: 'execute',
          state: { input: { code: 'x' }, metadata: { toolCalls: [call] }, ...state },
          time: { created: 0, ran: 0, completed: HOUR },
        },
      ],
      time: { created: 0, completed: HOUR },
    },
    { type: 'idle', id: 'i1', time: { created: HOUR }, ...idle },
  ] as unknown as MessageRec[]
  const row = foldChat(messages, { running: false, waiting: false })[0]!
  assert.equal(row.kind, 'turn')
  return (row as { turn: Turn }).turn
}
const why = (turn: Turn) =>
  stepDetails(
    turn.entries.find((e): e is Step => e.kind === 'step')!,
    t,
  ).find((d) => d.label === 'Почему не удалось')?.text

const nx = { tool: 'nx.call', input: { tool: 'render' } }
const cut = { status: 'error', error: { type: 'aborted', message: 'Tool execution interrupted' } }

describe('why a step failed', () => {
  it('a connection that went silent: the step and the turn say so', () => {
    const turn = turnOf({ ...nx, status: 'running' }, cut, {
      outcome: 'interrupted',
      reason: 'inactivity',
    })
    assert.equal(why(turn), 'Действие долго не отвечало, и работа была остановлена.')
    const item = activityOf(turn, t, 'ru', new Set(), true)!
    assert.equal(item.retry, true)
    assert.equal(item.reason, 'Прервано: долго не было ответа')
  })
  it('a call marked failed by the interruption is cut off just the same', () => {
    const turn = turnOf({ ...nx, status: 'error' }, cut, { outcome: 'interrupted', reason: 'user' })
    assert.equal(why(turn), 'Работу остановили раньше, чем действие закончилось.')
    assert.equal(activityOf(turn, t, 'ru', new Set(), true)!.reason, undefined)
  })
  it("the call's own reason wins; without one the outer call's is said", () => {
    const failed = { status: 'error', error: { message: 'outer' } }
    const end = { outcome: 'succeeded' }
    assert.equal(
      why(turnOf({ ...nx, status: 'error', error: 'NX is not running' }, failed, end)),
      'NX is not running',
    )
    assert.equal(why(turnOf({ ...nx, status: 'error' }, failed, end)), 'outer')
    assert.equal(why(turnOf({ ...nx, status: 'completed' }, failed, end)), undefined)
  })
  it('a failure nobody explained is said to be so, never left empty', () => {
    const turn = turnOf(
      { ...nx, status: 'error' },
      { status: 'completed' },
      { outcome: 'succeeded' },
    )
    assert.equal(why(turn), 'Причина не указана.')
  })
})
