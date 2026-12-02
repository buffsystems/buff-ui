// The states of the agent's work (#1064, #1065) as chats' records: the web and the phone stories
// draw the same records through the same fold, so the two can be laid side by side.
import type { MessageRec, PartRec } from '../../src/shared/chat/index.ts'

const SEC = 1000
export type WorkState = 'running' | 'done' | 'thinking' | 'thought' | 'commands'

/** A chat's records and whether its last turn still runs; `now` is the running turn's clock. */
export interface WorkChat {
  messages: MessageRec[]
  running: boolean
  now: number
}

interface Call {
  name: string
  input: Record<string, string>
  took?: number
  output?: string
  error?: string
  running?: boolean
}

function build(
  ask: string,
  rounds: (Call | string | { think: string; took?: number; live?: boolean })[][],
  over: boolean,
): WorkChat {
  let clock = 2 * SEC
  const messages: MessageRec[] = [{ type: 'user', id: 'u1', text: ask, time: { created: 0 } }]
  rounds.forEach((round, r) => {
    const created = clock
    const content: PartRec[] = round.map((item, n) => {
      if (typeof item === 'string') return { type: 'text', text: item }
      if ('think' in item) {
        const at = clock
        clock += (item.took ?? 4) * SEC
        return {
          type: 'reasoning',
          text: item.think,
          ...(item.live
            ? { streaming: true, time: { created: at } }
            : { time: { created: at, completed: clock } }),
        }
      }
      const at = clock
      clock += (item.took ?? 2) * SEC
      return {
        type: 'tool',
        id: `t${r}_${n}`,
        name: item.name,
        state: {
          status: item.running ? 'running' : item.error ? 'error' : 'completed',
          input: item.input,
          ...(item.output ? { content: [{ type: 'text', text: item.output }] } : {}),
          ...(item.error ? { error: { message: item.error } } : {}),
        },
        time: { created: at, ran: at, ...(item.running ? {} : { completed: clock }) },
      }
    })
    const last = r === rounds.length - 1
    messages.push({
      type: 'assistant',
      id: `a${r}`,
      content,
      time: { created, ...(over || !last ? { completed: clock } : {}) },
    })
  })
  if (over)
    messages.push({ type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: clock } })
  return { messages, running: !over, now: clock + 3 * SEC }
}

const read = (path: string): Call => ({
  name: 'read',
  input: { path },
  took: 1,
  output: 'export const pdf = …',
})
const shell = (command: string, more: Partial<Call> = {}): Call => ({
  name: 'bash',
  input: { command },
  ...more,
})

const TESTS_FAILED = [
  'bun test v1.3.2',
  '',
  'src/reports/pdf.test.ts:',
  '✗ экспорт кириллицы [12.41ms]',
  '  TypeError: fontkit is not a function',
  '      at registerFont (src/reports/pdf.ts:41:9)',
  '',
  ' 11 pass',
  ' 1 fail',
].join('\n')
const TESTS_OK = [
  'bun test v1.3.2',
  '',
  ' 12 pass',
  ' 0 fail',
  'Ran 12 tests across 3 files. [1.84s]',
].join('\n')
const THOUGHT =
  'Экспорт падает только на кириллице — значит, дело в шрифте, а не в вёрстке.\n\n- проверю, зарегистрирован ли `fontkit`\n- запущу тесты отчётов\n\nЕсли пакета нет в `package.json`, поставлю и перезапущу.'

const ASK = 'Почини экспорт отчётов в PDF: кириллица превращается в квадраты'
const BEGIN = 'Посмотрю, как собирается PDF и какие шрифты подключены.'
const FOUND =
  'Нашёл причину: `fontkit` не зарегистрирован, поэтому встроенный шрифт без кириллицы. Поставлю пакет и проверю тестами.'

const LOOK: Call[] = [
  read('src/reports/pdf.ts'),
  read('src/reports/fonts.ts'),
  read('src/reports/layout.ts'),
  read('src/reports/pdf.test.ts'),
  read('package.json'),
  {
    name: 'grep',
    input: { pattern: 'registerFontkit', path: 'src' },
    took: 1,
    output: 'Совпадений нет',
  },
]

export function workChat(state: WorkState): WorkChat {
  switch (state) {
    case 'running':
      return build(
        ASK,
        [
          [BEGIN, ...LOOK.slice(0, 3)],
          [...LOOK.slice(3)],
          [FOUND, shell('bun add fontkit', { took: 4, output: 'installed fontkit@2.0.4' })],
          [shell('bun test src/reports --watch=false', { running: true })],
        ],
        false,
      )
    case 'done':
      return build(
        ASK,
        [
          [BEGIN, ...LOOK.slice(0, 3)],
          [...LOOK.slice(3)],
          [FOUND, shell('bun add fontkit', { took: 4, output: 'installed fontkit@2.0.4' })],
          [
            { name: 'edit', input: { filePath: 'src/reports/pdf.ts' }, took: 1 },
            shell('bun test src/reports', { took: 9, output: TESTS_OK }),
          ],
          [
            'Готово: подключил `fontkit` и встроил шрифт с кириллицей. Тесты отчётов зелёные — **12 из 12**.',
          ],
        ],
        true,
      )
    case 'thinking':
      return build(
        ASK,
        [[read('src/reports/pdf.ts'), read('package.json')], [{ think: THOUGHT, live: true }]],
        false,
      )
    case 'thought':
      return build(
        ASK,
        [
          [{ think: THOUGHT, took: 14 }, read('src/reports/pdf.ts')],
          [shell('bun test src/reports', { took: 9, output: TESTS_OK })],
          ['Тесты зелёные, шрифт подключён.'],
        ],
        true,
      )
    case 'commands':
      return build(
        ASK,
        [
          [
            shell('bun test src/reports', {
              took: 8,
              output: TESTS_FAILED,
              error: 'Команда завершилась с кодом 1',
            }),
          ],
          [shell('bun add fontkit', { took: 4, output: 'installed fontkit@2.0.4' })],
          [shell('bun test src/reports --watch=false', { running: true })],
        ],
        false,
      )
  }
}
