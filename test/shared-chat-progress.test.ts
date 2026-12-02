// #1016: a running turn shows, with its line closed, how far it got and what the model thinks.
import { describe, expect, it } from 'vitest'
import { chatWords, progressOf, type Entry, type Turn } from '../src/shared/chat/index.ts'

const t = chatWords('ru')
const turn = (entries: Entry[], over: Partial<Turn> = {}): Turn => ({
  id: 'turn',
  entries,
  files: [],
  memory: [],
  status: 'running',
  startedAt: 0,
  steps: entries.filter((e) => e.kind === 'step').length,
  failedSteps: 0,
  thoughtMs: 0,
  ...over,
})
const step = (id: string, status: 'running' | 'done', target: string): Entry => ({
  kind: 'step',
  id,
  message: 'm',
  family: 'shell',
  tool: 'bash',
  target,
  status,
})
const thought = (id: string, text: string): Entry => ({
  kind: 'thought',
  id,
  message: 'm1',
  text,
  streaming: true,
})

const note = (id: string, text: string): Entry => ({ kind: 'note', id, message: 'm1', text })

describe('the progress of a running turn', () => {
  it('counts the steps; the step the line itself names is not said twice (#1024)', () => {
    const p = progressOf(
      turn([step('s1', 'done', 'npm ci'), step('s2', 'running', 'npm test')]),
      t,
      'ru',
    )
    expect(p?.steps).toBe('2 шага')
    expect(p?.latest).toBeNull()
    expect(p?.thinking).toBeNull()
  })
  it('under the model’s sentence: the step under way, else the one done last (#1024)', () => {
    const said = [note('n1', 'Зависимости стоят. Запускаю тесты.')]
    const now = progressOf(
      turn([step('s1', 'done', 'npm ci'), ...said, step('s2', 'running', 'npm test')]),
      t,
      'ru',
    )
    expect(now?.steps).toBe('2 шага')
    expect(now?.latest).toMatchObject({ family: 'shell', running: true, target: 'npm test' })
    const between = progressOf(turn([...said, step('s1', 'done', 'npm ci')]), t, 'ru')
    expect(between?.latest).toMatchObject({ running: false, target: 'npm ci' })
  })
  it('while the model thinks after a step: its words', () => {
    const p = progressOf(
      turn([step('s1', 'done', 'npm ci'), thought('r1', 'Тесты упали, смотрю лог')]),
      t,
      'ru',
    )
    expect(p?.thinking).toEqual({ id: 'r1', text: 'Тесты упали, смотрю лог' })
    expect(p?.steps).toBe('1 шаг')
  })
  it('thinking before any step: no count yet', () => {
    const p = progressOf(turn([thought('r1', 'Сначала прочитаю задачу')]), t, 'ru')
    expect(p).toMatchObject({ steps: null, latest: null })
  })
  it('nothing while the answer is written, nothing yet, or once the turn is over', () => {
    expect(
      progressOf(
        turn([thought('r1', 'x')], {
          answer: { id: 'a', text: 'О', streaming: true, clipped: false, at: 1 },
        }),
        t,
        'ru',
      ),
    ).toBeNull()
    expect(progressOf(turn([]), t, 'ru')).toBeNull()
    expect(progressOf(turn([step('s1', 'done', 'ls')], { status: 'done' }), t, 'ru')).toBeNull()
  })
})
