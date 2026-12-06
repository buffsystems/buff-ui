// The agent's work in words (#969, plan §2.2–2.4): the summary line per state, plurals, step
// verbs, folded runs — in Russian and English.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import { chatWords } from '../src/shared/chat/dictionary.ts'
import {
  clock,
  failedNote,
  groupLabel,
  span,
  stepsNote,
  stepWords,
  summaryLine,
  workedLine,
} from '../src/shared/chat/words.ts'
import type { Step, Turn } from '../src/shared/chat/turns.ts'

const ru = chatWords('ru')
const en = chatWords('en')
const turn = (more: Partial<Turn>): Turn => ({
  id: 't',
  entries: [],
  files: [],
  memory: [],
  status: 'done',
  startedAt: 0,
  endedAt: 21_000,
  steps: 9,
  failedSteps: 0,
  thoughtMs: 0,
  ...more,
})
const step = (more: Partial<Step>): Step => ({
  kind: 'step',
  id: 's',
  message: 'm',
  family: 'read',
  tool: 'read',
  status: 'done',
  ...more,
})

describe('time', () => {
  it('a clock for what runs', () => {
    assert.deepEqual([0, 9_400, 42_000, 725_000, 3_723_000].map(clock), [
      '0:00',
      '0:09',
      '0:42',
      '12:05',
      '1:02:03',
    ])
  })
  it('a span for what is over', () => {
    assert.deepEqual(
      [400, 21_000, 72_000, 120_000, 3_900_000].map((ms) => span(ms, ru)),
      ['1 с', '21 с', '1 мин 12 с', '2 мин', '1 ч 5 мин'],
    )
    assert.equal(span(72_000, en), '1m 12s')
  })
})

describe('the summary line', () => {
  it('done with steps', () => {
    assert.equal(summaryLine(turn({}), 0, ru, 'ru'), 'Работал 21 с · 9 шагов')
    assert.equal(summaryLine(turn({}), 0, en, 'en'), 'Worked for 21s · 9 steps')
  })
  it('Russian plurals: 1 шаг, 3 шага, 5 шагов, 21 шаг, 12 шагов', () => {
    const line = (steps: number) => summaryLine(turn({ steps }), 0, ru, 'ru')!.split(' · ')[1]
    assert.deepEqual([1, 3, 5, 21, 12, 22].map(line), [
      '1 шаг',
      '3 шага',
      '5 шагов',
      '21 шаг',
      '12 шагов',
      '22 шага',
    ])
    assert.equal(summaryLine(turn({ steps: 1 }), 0, en, 'en'), 'Worked for 21s · 1 step')
  })
  it('done, reasoning only: the reasoning’s own time when the engine sent it', () => {
    const thought = { kind: 'thought' as const, id: 'r', message: 'm1', text: '…', ms: 6_000 }
    const only = turn({ steps: 0, entries: [thought], thoughtMs: 6_000 })
    assert.equal(summaryLine(only, 0, ru, 'ru'), 'Думал 6 с')
    assert.equal(summaryLine(only, 0, en, 'en'), 'Thought for 6s')
    const untimed = turn({ steps: 0, entries: [{ ...thought, ms: undefined }], thoughtMs: 0 })
    assert.equal(summaryLine(untimed, 0, ru, 'ru'), 'Думал 21 с')
  })
  it('done with neither steps nor reasoning: no line at all', () => {
    assert.equal(summaryLine(turn({ steps: 0 }), 0, ru, 'ru'), null)
  })
  it('running: what is being done now and a clock', () => {
    const running = turn({
      status: 'running',
      endedAt: undefined,
      steps: 1,
      entries: [step({ status: 'running', target: '/home/user/site/a.txt' })],
    })
    assert.equal(summaryLine(running, 42_000, ru, 'ru'), 'Читает a.txt · 0:42')
    assert.equal(summaryLine(running, 42_000, en, 'en'), 'Reading a.txt · 0:42')
  })
  it('running always says what is happening: thinking, the step done last, writing', () => {
    const base = { status: 'running' as const, endedAt: undefined, steps: 0 }
    assert.equal(summaryLine(turn(base), 9_000, ru, 'ru'), 'Думает · 0:09')
    const between = turn({ ...base, steps: 1, entries: [step({ status: 'done' })] })
    assert.equal(summaryLine(between, 9_000, ru, 'ru'), 'Прочитал файл · 0:09')
    const drawing = turn({ ...base, entries: [step({ family: 'draw', status: 'running' })] })
    assert.equal(summaryLine(drawing, 9_000, ru, 'ru'), 'Рисует картинку · 0:09')
    const thinking = turn({
      ...base,
      entries: [{ kind: 'thought', id: 'r', message: 'm1', text: '…' }],
    })
    assert.equal(summaryLine(thinking, 9_000, ru, 'ru'), 'Думает · 0:09')
    const writing = turn({
      ...base,
      answer: { id: 'a', text: 'Пишу', streaming: true, clipped: false, at: 0 },
    })
    assert.equal(summaryLine(writing, 9_000, en, 'en'), 'Writing the answer · 0:09')
  })
  it('a long command is cut in the running line', () => {
    const running = turn({
      status: 'running',
      endedAt: undefined,
      entries: [
        step({ family: 'shell', status: 'running', target: 'python3 build.py ' + 'x'.repeat(80) }),
      ],
    })
    const line = summaryLine(running, 1_000, ru, 'ru')!
    assert.ok(line.length < 80)
    assert.equal(line.endsWith('… · 0:01'), true)
  })
  it('waiting, stopped and failed', () => {
    assert.equal(
      summaryLine(turn({ status: 'waiting', endedAt: undefined }), 0, ru, 'ru'),
      'Ждёт вашего ответа',
    )
    assert.equal(
      summaryLine(turn({ status: 'stopped', endedAt: 9_000, steps: 3 }), 0, ru, 'ru'),
      'Остановлено вами · 9 с · 3 шага',
    )
    assert.equal(
      summaryLine(turn({ status: 'stopped', endedAt: 9_000, steps: 0 }), 0, en, 'en'),
      'Stopped by you · 9s',
    )
    // Interrupted after nothing happened for long (#1106): not the person's doing.
    assert.equal(
      summaryLine(
        turn({ status: 'stopped', idled: true, endedAt: 3_600_000, steps: 2 }),
        0,
        ru,
        'ru',
      ),
      'Прервано: долго не было ответа · 1 ч · 2 шага',
    )
    assert.equal(
      workedLine(turn({ status: 'stopped', idled: true, endedAt: 3_600_000, steps: 2 }), 0, en),
      'Stopped: no reply for long · 1h',
    )
    assert.equal(
      summaryLine(turn({ status: 'failed' }), 0, ru, 'ru'),
      'Не завершено · 21 с · 9 шагов',
    )
    assert.equal(
      summaryLine(turn({ status: 'failed' }), 0, en, 'en'),
      'Didn’t finish · 21s · 9 steps',
    )
  })
})

describe('failed steps the agent got past', () => {
  it('are a quiet note, with plurals', () => {
    assert.equal(failedNote(turn({ failedSteps: 0 }), ru, 'ru'), null)
    assert.equal(failedNote(turn({ failedSteps: 1 }), ru, 'ru'), '1 шаг не удался')
    assert.equal(failedNote(turn({ failedSteps: 2 }), ru, 'ru'), '2 шага не удались')
    assert.equal(failedNote(turn({ failedSteps: 5 }), ru, 'ru'), '5 шагов не удались')
    assert.equal(failedNote(turn({ failedSteps: 2 }), en, 'en'), '2 steps failed')
  })
})

describe('step rows', () => {
  it('a verb per family and the target', () => {
    assert.deepEqual(stepWords(step({ target: 'a.txt' }), ru, false), {
      verb: 'Прочитал файл',
      target: 'a.txt',
    })
    assert.equal(stepWords(step({ family: 'shell', target: 'ls' }), en, false).verb, 'Ran command')
    assert.equal(stepWords(step({ family: 'create' }), ru, false).verb, 'Создал файл')
  })
  it('a running step speaks in the present', () => {
    assert.equal(stepWords(step({ status: 'running' }), ru, false).verb, 'Читает файл')
    assert.equal(stepWords(step({ status: 'running' }), en, false).verb, 'Reading a file')
  })
  it('a connection names its service and call; drawing goes by its own name', () => {
    const call = step({
      family: 'connection',
      tool: 'github.search_issues',
      server: 'github',
      call: 'search_issues',
    })
    // The call in words, not its id; what it was asked is the target.
    assert.deepEqual(stepWords({ ...call, target: 'меню' }, ru, false), {
      verb: 'Подключение «github»: search issues',
      target: 'меню',
    })
    assert.equal(stepWords(call, en, false).verb, 'Connection “github”: search issues')
    assert.equal(
      stepWords({ ...call, call: 'askWikiQuestion' }, en, false).verb,
      'Connection “github”: ask wiki question',
    )
    assert.equal(stepWords(call, ru, true).code, 'github.search_issues')
    assert.equal(
      stepWords(step({ family: 'draw', tool: 'draw.draw_image' }), ru, false).verb,
      'Нарисовал картинку',
    )
  })
  it('a skill is named in the verb', () => {
    assert.deepEqual(stepWords(step({ family: 'skill', target: 'pdf' }), ru, false), {
      verb: 'Применил навык «pdf»',
    })
  })
  it('an unknown tool shows its id only in the detailed view', () => {
    const odd = step({ family: 'other', tool: 'lsp_hover' })
    assert.deepEqual(stepWords(odd, ru, false), { verb: 'Выполнил действие' })
    assert.deepEqual(stepWords(odd, ru, true), { verb: 'Шаг: lsp_hover', code: 'lsp_hover' })
    assert.equal(stepWords(step({ target: 'a.txt' }), ru, true).code, 'read')
  })
})

describe('a folded run', () => {
  const group = (n: number, family: Step['family'] = 'read', server?: string) => ({
    kind: 'group' as const,
    id: 'g',
    family,
    ...(server ? { server } : {}),
    steps: Array.from({ length: n }, () => step({ family })),
  })
  it('counts with plurals', () => {
    assert.equal(groupLabel(group(12), ru, 'ru'), 'Прочитал 12 файлов')
    assert.equal(groupLabel(group(4), ru, 'ru'), 'Прочитал 4 файла')
    assert.equal(groupLabel(group(21), ru, 'ru'), 'Прочитал 21 файл')
    assert.equal(groupLabel(group(12), en, 'en'), 'Read 12 files')
    assert.equal(groupLabel(group(5, 'shell'), ru, 'ru'), 'Выполнил 5 команд')
    assert.equal(
      groupLabel(group(4, 'connection', 'bank'), ru, 'ru'),
      'Подключение «bank»: 4 вызова',
    )
  })
})

describe('a folder looked into', () => {
  it('is named as a folder, with and without its name', () => {
    assert.deepEqual(stepWords(step({ family: 'folder', tool: 'read' }), ru, false), {
      verb: 'Посмотрел папку',
    })
    assert.deepEqual(
      stepWords(step({ family: 'folder', tool: 'read', target: 'docs' }), en, false),
      {
        verb: 'Looked into folder',
        target: 'docs',
      },
    )
    assert.equal(
      groupLabel(
        { kind: 'group', id: 'g', family: 'folder', steps: Array(5).fill(step({})) },
        ru,
        'ru',
      ),
      'Посмотрел 5 папок',
    )
  })
})

describe('the note over the opened steps', () => {
  it('names the thinking only when it took long enough to matter, then the failed steps', () => {
    assert.equal(stepsNote(turn({ thoughtMs: 1_000 }), ru, 'ru', false), null)
    assert.equal(stepsNote(turn({ thoughtMs: 14_000 }), ru, 'ru', false), 'Думал 14 с')
    assert.equal(
      stepsNote(turn({ thoughtMs: 14_000, failedSteps: 2 }), en, 'en', false),
      'Thought for 14s · 2 steps failed',
    )
  })
  it('with the reasoning itself in sight, its time is not repeated', () => {
    assert.equal(stepsNote(turn({ thoughtMs: 14_000 }), ru, 'ru', true), null)
    assert.equal(
      stepsNote(turn({ thoughtMs: 14_000, failedSteps: 1 }), ru, 'ru', true),
      '1 шаг не удался',
    )
  })
})
