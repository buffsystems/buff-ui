// #1056: a turn that hands work to a helper is drawn in its order — the work before the helper,
// the helper's card, the work after it — each part with its own line.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import {
  chatWords,
  foldChat,
  piecesOf,
  summaryLine,
  type MessageRec,
  type ToolPartRec,
  type Turn,
} from '../src/shared/chat/index.ts'

const t = chatWords('ru')
const read = (id: string, at: number): ToolPartRec => ({
  type: 'tool',
  id,
  name: 'read',
  state: { status: 'completed', input: { path: `${id}.txt` } },
  time: { created: at, ran: at, completed: at + 500 },
})
const helper = (
  id: string,
  at: number,
  done: number,
  more: { background?: boolean; running?: boolean } = {},
): ToolPartRec => ({
  type: 'tool',
  id,
  name: 'subagent',
  state: {
    status: 'completed',
    input: { agent: 'general', description: 'Структура листов', prompt: 'Собери структуру' },
    content: [
      {
        type: 'text',
        text: '<subagent sessionID="ses_child" state="completed">\nИтог\n</subagent>',
      },
    ],
    metadata: {
      sessionID: 'ses_child',
      status: more.running ? 'running' : 'completed',
      ...(more.background ? { background: true } : {}),
    },
  },
  time: { created: at, ran: at, completed: done },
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
const asked: MessageRec = { type: 'user', id: 'u1', text: 'Собери форму', time: { created: 0 } }
const done: MessageRec = { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 70_000 } }

describe('a turn in pieces', () => {
  it('without a helper is one piece: the turn itself', () => {
    const turn = turnOf([asked, step('a1', read('r1', 1_000), 1_000), done])
    const pieces = piecesOf(turn)
    assert.equal(pieces.length, 1)
    assert.equal(pieces[0]!.kind === 'work' && pieces[0]!.turn, turn)
  })

  it('the work before a helper, its card, the work after it — in order', () => {
    const turn = turnOf([
      asked,
      step('a1', read('r1', 1_000), 1_000),
      step('a2', helper('h1', 3_000, 43_000), 3_000),
      step('a3', read('r2', 45_000), 45_000),
      step('a4', read('r3', 50_000), 50_000),
      done,
    ])
    const pieces = piecesOf(turn)
    assert.deepEqual(
      pieces.map((p) => p.kind),
      ['work', 'helper', 'work'],
    )
    const [before, card, after] = pieces
    assert.ok(before?.kind === 'work' && card?.kind === 'helper' && after?.kind === 'work')
    // Each part counts its own steps and its own time; the helper's call is no step of either.
    assert.equal(before.turn.steps, 1)
    assert.equal(after.turn.steps, 2)
    assert.equal(summaryLine(before.turn, 0, t, 'ru'), 'Работал 3 с · 1 шаг')
    assert.equal(summaryLine(after.turn, 0, t, 'ru'), 'Работал 27 с · 2 шага')
    // The first part keeps the turn's id: a turn without a helper is drawn as before.
    assert.equal(before.turn.id, turn.id)
    assert.notEqual(after.turn.id, turn.id)
    // The card: who, what, its chat and its result.
    assert.equal(card.helper.title, 'Структура листов')
    assert.equal(card.helper.agent, 'general')
    assert.equal(card.helper.session, 'ses_child')
    assert.equal(card.helper.status, 'done')
    assert.equal(card.helper.output, 'Итог')
  })

  it('only the last part carries how the turn ended; the parts before it are done', () => {
    const turn = turnOf([
      asked,
      step('a1', read('r1', 1_000), 1_000),
      step('a2', helper('h1', 3_000, 43_000), 3_000),
      step('a3', read('r2', 45_000), 45_000),
      { type: 'idle', id: 'i1', outcome: 'interrupted', time: { created: 60_000 } },
    ])
    const works = piecesOf(turn).flatMap((p) => (p.kind === 'work' ? [p.turn] : []))
    assert.deepEqual(
      works.map((w) => w.status),
      ['done', 'stopped'],
    )
  })

  it('a turn that begins with a helper has no empty part before its card', () => {
    const turn = turnOf([asked, step('a1', helper('h1', 1_000, 9_000), 1_000), done])
    assert.deepEqual(
      piecesOf(turn).map((p) => p.kind),
      ['helper'],
    )
  })

  it('while the model goes on after its helper, a running part is under the card', () => {
    const turn = turnOf([asked, step('a1', helper('h1', 1_000, 9_000), 1_000)], true)
    const pieces = piecesOf(turn)
    assert.deepEqual(
      pieces.map((p) => p.kind),
      ['helper', 'work'],
    )
    assert.equal(pieces[1]!.kind === 'work' && pieces[1]!.turn.status, 'running')
  })

  it("while the helper works, its card is the turn's live part: no «thinking» under it", () => {
    const working: ToolPartRec = {
      type: 'tool',
      id: 'h1',
      name: 'subagent',
      state: { status: 'running', input: { agent: 'general', description: 'Структура листов' } },
      time: { created: 1_000, ran: 1_000 },
    }
    const turn = turnOf([asked, step('a1', read('r1', 500), 500), step('a2', working, 1_000)], true)
    assert.deepEqual(
      piecesOf(turn).map((p) => p.kind),
      ['work', 'helper'],
    )
  })

  it('a helper sent to the background works until its result comes', () => {
    const launched = step(
      'a1',
      helper('h1', 1_000, 1_100, { background: true, running: true }),
      1_000,
    )
    const working = piecesOf(turnOf([asked, launched, done]))
    assert.equal(working[0]!.kind === 'helper' && working[0]!.helper.status, 'running')
    assert.equal(working[0]!.kind === 'helper' && working[0]!.helper.background, true)
    const result: MessageRec = {
      type: 'synthetic',
      id: 's1',
      description: 'Структура листов',
      metadata: { source: 'subagent', childID: 'ses_child' },
      time: { created: 40_000 },
    }
    const finished = piecesOf(turnOf([asked, launched, done, result]))
    assert.equal(finished[0]!.kind === 'helper' && finished[0]!.helper.status, 'done')
  })
})
