// A long chat at work is folded at every piece of the answer (#1303): with a memory of what is
// finished the fold says the same as without it, and works out again only what moves.
import { describe, expect, it } from 'vitest'
import {
  activityOf,
  chatWords,
  foldChat,
  foldMemo,
  piecesOf,
  type FoldMemo,
  type MessageRec,
} from '../src/shared/chat/index.ts'

type Assistant = Extract<MessageRec, { type: 'assistant' }>
const user = (id: string, at: number): MessageRec => ({
  type: 'user',
  id,
  text: id,
  time: { created: at },
})
const call = (id: string, status: 'completed' | 'error' | 'running', over = {}) => ({
  type: 'tool' as const,
  id,
  name: 'shell',
  state: { status, input: { command: `echo ${id}` } },
  time: { created: 0, ran: 0, ...(status === 'running' ? {} : { completed: 2000 }) },
  ...over,
})
const thought = (text: string, streaming = false) => ({
  type: 'reasoning' as const,
  text,
  streaming,
  time: { created: 0, ...(streaming ? {} : { completed: 6000 }) },
})
const answer = (id: string, at: number, content: Assistant['content'], done = true): Assistant => ({
  type: 'assistant',
  id,
  content,
  time: { created: at, ...(done ? { completed: at + 5 } : {}) },
})
const long = 'слово '.repeat(40)

/** A chat as it grows, push after push: a changed message is a new object, the rest are the same. */
function* growing(): Generator<{ messages: MessageRec[]; running: boolean }> {
  let messages: MessageRec[] = [user('u1', 0)]
  const put = (m: MessageRec) => {
    messages = [...messages.filter((x) => x.id !== m.id), m]
  }
  yield { messages, running: true }
  for (let n = 1; n < 9; n++) {
    const at = n * 10
    // Every third round is silent under a brief thought: it captions the round's actions.
    const said = n % 3 ? [{ type: 'text' as const, text: `шаг ${n}` }] : []
    const why = n % 3 ? long : 'смотрю почему'
    put(answer(`a${n}`, at, [thought(why.slice(0, 8), true)], false))
    yield { messages, running: true }
    put(answer(`a${n}`, at, [thought(why), ...said], false))
    yield { messages, running: true }
    put(answer(`a${n}`, at, [thought(why), ...said, call(`t${n}`, 'running')], false))
    yield { messages, running: true }
    put(
      answer(`a${n}`, at, [thought(why), ...said, call(`t${n}`, n === 4 ? 'error' : 'completed')]),
    )
    yield { messages, running: true }
  }
  const helper = call('h1', 'completed', {
    name: 'subagent',
    state: {
      status: 'completed',
      input: { description: 'помощь', background: true },
      metadata: { sessionID: 'child', status: 'running' },
    },
  })
  put(answer('a9', 95, [helper]))
  yield { messages, running: true }
  put({
    type: 'synthetic',
    id: 's1',
    metadata: { source: 'subagent', childID: 'child' },
    time: { created: 96 },
  } as MessageRec)
  yield { messages, running: true }
  put(answer('a10', 97, [call('t10', 'running')], false))
  yield { messages, running: true }
  // Cut off: the step left running is said to be stopped, and only while the turn is over.
  put({ type: 'idle', id: 'i1', outcome: 'interrupted', time: { created: 99 } })
  yield { messages, running: false }
  put(user('u2', 100))
  put(answer('b1', 101, [call('t11', 'completed'), { type: 'text', text: 'Готово' }]))
  yield { messages, running: true }
  yield { messages, running: false }
}

const words = chatWords('ru')
const drawn = (messages: MessageRec[], running: boolean, memo?: FoldMemo) =>
  foldChat(messages, { running, waiting: false }, memo).flatMap((row) =>
    row.kind === 'turn'
      ? piecesOf(row.turn).map((p) =>
          p.kind === 'work' ? activityOf(p.turn, words, 'ru', new Set(), true, memo) : p,
        )
      : [],
  )

describe('a fold with a memory', () => {
  it('says at every push what a fold without one says', () => {
    const memo = foldMemo()
    let pushes = 0
    for (const { messages, running } of growing()) {
      expect(foldChat(messages, { running, waiting: false }, memo)).toEqual(
        foldChat(messages, { running, waiting: false }),
      )
      expect(drawn(messages, running, memo)).toEqual(drawn(messages, running))
      pushes++
    }
    expect(pushes).toBeGreaterThan(30)
  })

  it('hands finished work on as it was', () => {
    const memo = foldMemo()
    const states = [...growing()]
    const [a, b] = [states[21]!, states[22]!].map((s) => drawn(s.messages, s.running, memo))
    const work = a!.filter((x) => x && x.kind === 'activity' && x.state === 'done')
    expect(work.length).toBeGreaterThan(3)
    for (const item of work) expect(b).toContain(item)
  })

  it('speaks another language when asked in it', () => {
    const memo = foldMemo()
    const { messages } = [...growing()].at(-1)!
    drawn(messages, false, memo)
    const turn = foldChat(messages, { running: false, waiting: false }, memo).at(-1)!
    if (turn.kind !== 'turn') throw new Error('no turn')
    const line = activityOf(turn.turn, chatWords('en'), 'en', new Set(), true, memo)!.line
    expect(line).toMatch(/[a-z]/i)
    expect(line).not.toMatch(/[а-я]/i)
  })
})
