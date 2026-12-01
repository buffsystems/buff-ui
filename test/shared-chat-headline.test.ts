// #1024: the plate of a running turn carries the latest understandable step — the model's own
// interim sentence, else the action in words — never a bare «думает» once there is one.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import {
  chatWords,
  foldChat,
  headlineOf,
  noteLine,
  plainLine,
  summaryLine,
  type MessageRec,
  type PartRec,
  type Turn,
} from '../src/shared/chat/index.ts'

const ru = chatWords('ru')
const tool = (
  id: string,
  status: 'completed' | 'running',
  command = 'python3 read.py',
): PartRec => ({
  type: 'tool',
  id,
  name: 'bash',
  state: { status, input: { command } },
  time: { created: 0, ran: 1000, ...(status === 'completed' ? { completed: 3000 } : {}) },
})
const text = (words: string): PartRec => ({ type: 'text', text: words })
/** A running chat: one request and the parts the model has sent so far. */
const running = (...content: PartRec[]): Turn => {
  const messages: MessageRec[] = [
    { type: 'user', id: 'u1', text: 'Разбери почту', time: { created: 0 } },
    { type: 'assistant', id: 'a1', content, time: { created: 1 } },
  ]
  const row = foldChat(messages, { running: true, waiting: false }).find((r) => r.kind === 'turn')
  if (row?.kind !== 'turn') throw new Error('no turn')
  return row.turn
}

describe('the plate of a running turn', () => {
  it('says the model’s latest interim sentence between its steps, not «думает»', () => {
    const turn = running(
      text('Список получен — 71 письмо. Читаю партиями.'),
      tool('t1', 'completed'),
      text('Партия 4 готова. Читаю 17–18 ноября.'),
      tool('t2', 'completed'),
    )
    assert.equal(summaryLine(turn, 42_000, ru, 'ru'), 'Партия 4 готова. Читаю 17–18 ноября. · 0:42')
  })
  it('the sentence stays while the next step runs: the step goes under the line', () => {
    const turn = running(text('Читаю 17–18 ноября.'), tool('t1', 'running'))
    assert.deepEqual(headlineOf(turn, ru), { kind: 'note', text: 'Читаю 17–18 ноября.' })
  })
  it('without a sentence: the step under way, then the step done last', () => {
    assert.deepEqual(headlineOf(running(tool('t1', 'running', 'npm test')), ru), {
      kind: 'step',
      text: 'Выполняет npm test',
    })
    assert.deepEqual(headlineOf(running(tool('t1', 'completed', 'npm test')), ru), {
      kind: 'step',
      text: 'Выполнил команду npm test',
    })
    assert.equal(
      headlineOf(running(tool('t1', 'running', 'python3 - <<EOF\nprint(1)\nEOF')), ru).text,
      'Выполняет python3 - <<EOF print(1) EOF',
    )
  })
  it('nothing readable yet: «Думает»; the text after the last step: «Пишет ответ»', () => {
    assert.deepEqual(headlineOf(running(), ru), { kind: 'thinking', text: 'Думает' })
    const thinks = running({ type: 'reasoning', text: 'Сначала список', streaming: true })
    assert.equal(headlineOf(thinks, ru).kind, 'thinking')
    const writes = running(text('Читаю.'), tool('t1', 'completed'), text('Готово: 71 письмо'))
    assert.deepEqual(headlineOf(writes, ru), { kind: 'writing', text: 'Пишет ответ' })
    assert.equal(headlineOf(writes, chatWords('en')).text, 'Writing the answer')
  })
  it('a turn that waits for the person says so', () => {
    const turn = { ...running(text('Читаю.'), tool('t1', 'running')), status: 'waiting' as const }
    assert.deepEqual(headlineOf(turn, ru), { kind: 'waiting', text: 'Ждёт вашего ответа' })
  })
  it('once the turn is over the sentences are rows of its chain and the last text is the answer', () => {
    const messages: MessageRec[] = [
      { type: 'user', id: 'u1', text: 'Разбери почту', time: { created: 0 } },
      {
        type: 'assistant',
        id: 'a1',
        content: [text('Читаю партиями.'), tool('t1', 'completed'), text('Готово: 71 письмо.')],
        time: { created: 1, completed: 21_000 },
      },
      { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 21_000 } },
    ]
    const row = foldChat(messages, { running: false, waiting: false })[0]!
    assert.ok(row.kind === 'turn')
    assert.equal(row.turn.answer?.text, 'Готово: 71 письмо.')
    assert.deepEqual(
      row.turn.entries.map((e) => e.kind),
      ['note', 'step'],
    )
    assert.equal(summaryLine(row.turn, 0, ru, 'ru'), 'Работал 21 с · 1 шаг')
  })
})

describe('a sentence of the model as one plain line', () => {
  it('drops the Markdown marks and joins the lines', () => {
    assert.equal(
      plainLine('**Партия 4** готова (`NOC-29448`).\nЧитаю [письма](https://x.y/z) *дальше*.'),
      'Партия 4 готова (NOC-29448). Читаю письма дальше.',
    )
    assert.equal(plainLine('- первое\n- [x] второе\n1. третье'), 'первое; второе; третье')
    assert.equal(plainLine('~~старое~~ и __новое__ и _курсив_'), 'старое и новое и курсив')
    assert.equal(plainLine('snake_case_name и 2 * 3 * 4'), 'snake_case_name и 2 * 3 * 4')
  })
  it('takes the first paragraph of prose: a code block or a table says nothing at a glance', () => {
    assert.equal(
      plainLine('```sh\nnpm test\n```\n\nТесты прошли.\n\nДальше — сборка.'),
      'Тесты прошли.',
    )
    assert.equal(plainLine('| a | b |\n|---|---|\n| 1 | 2 |\n\nТаблица выше.'), 'Таблица выше.')
    assert.equal(plainLine('```\ncode\n```'), '')
  })
  it('as a row of the chain it is as plain and whole; one that is only code keeps its first line', () => {
    const long = `**Итог:** ${'слово '.repeat(60)}`
    assert.equal(noteLine(long), `Итог: ${'слово '.repeat(60).trim()}`)
    assert.equal(noteLine('```sh\nnpm test\n```'), '```sh')
  })
  it('code is kept as it is written: what looks like emphasis there is not', () => {
    assert.equal(
      plainLine('Правлю `__init__.py` и __main__.py'),
      'Правлю __init__.py и __main__.py',
    )
    assert.equal(plainLine('Ищу *.ts файлы и `a * b`'), 'Ищу *.ts файлы и a * b')
  })
  it('a heading alone gives way to the text under it; alone in the message, it is the line', () => {
    assert.equal(plainLine('## Итог\n\nВсё прочитано'), 'Всё прочитано')
    assert.equal(plainLine('## Итог'), 'Итог')
    assert.equal(plainLine('~~~sh\nnpm test\n~~~\n\nA | B\n--- | ---\n1 | 2\n\nГотово'), 'Готово')
  })
  it('as a row of the chain: every paragraph of its prose', () => {
    assert.equal(
      noteLine('Готово.\n\n```sh\nnpm test\n```\n\nТеперь читаю **17–18 ноября**.'),
      'Готово. Теперь читаю 17–18 ноября.',
    )
  })
  it('cuts a long one on a word’s end', () => {
    const long = plainLine('слово '.repeat(60))
    assert.ok(long.length <= 140)
    assert.ok(long.endsWith('слово…'))
  })
  it('a sentence that is only code is passed over for the one before it', () => {
    const turn = running(
      text('Читаю партиями.'),
      tool('t1', 'completed'),
      text('```\nlog\n```'),
      tool('t2', 'completed'),
    )
    assert.equal(headlineOf(turn, ru).text, 'Читаю партиями.')
  })
})
