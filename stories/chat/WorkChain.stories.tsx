import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChatHostProvider, TranscriptRows, useLocale } from '../../src/react/index.ts'
import {
  chatWords,
  foldChat,
  type Locale,
  type MessageRec,
  type PartRec,
} from '../../src/shared/chat/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import { ChatDemo, DemoComposer } from './TranscriptDemo.tsx'

/**
 * A long turn in its order (#1064), drawn by the real turn from a chat's records: what the agent
 * said on its way is read as text, and what it did after each text is a line of its own that
 * opens its steps — text, actions, text, actions. The last line is the one at work; the text
 * after the last step is the answer, with the answer's actions.
 */
const meta = {
  title: 'Chat/Work chain',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const WORDS = {
  ru: {
    ask: 'Почему у статьи на телефоне балл Lighthouse упал до 25?',
    first:
      'Проверю не только балл, а из чего Lighthouse собрал LCP: элемент, задержка отрисовки, шрифты и поздние запросы. Если это баннер, согласие или реклама, то это артефакт холодного профиля, а не деградация статьи.',
    second:
      'Похоже на стенд, а не на статью: в отчёте Lighthouse LCP-элемент — заголовок статьи, и его **наблюдаемая** отрисовка 1,3–2,4 с, а не 13 с. 13 с — это уже смоделированная оценка. Проверю контрольным ручным запуском с чистым профилем.',
    third:
      'Контроль подтвердил ошибку метода: ручной холодный запуск статьи на телефоне дал **53/46/47** (медиана 47), а не 25–28; наблюдаемый LCP — 0,4–0,5 с. Проверю тем же способом главную на телефоне и статью на десктопе.',
    thought:
      'Три запуска подряд дают разброс в семь баллов — значит, сравнивать надо медианы, а не отдельные прогоны.',
    answer:
      'Статья не деградировала: балл 25 — артефакт стандартного запуска Lighthouse на стенде. Ручной холодный запуск даёт медиану **47** на телефоне и **92** на десктопе, наблюдаемый LCP — 0,4–0,5 с.',
  },
  en: {
    ask: 'Why did the article’s Lighthouse score on the phone drop to 25?',
    first:
      'I will check not only the score but what Lighthouse built the LCP from: the element, the render delay, the fonts and the late requests. If it is a banner, a consent box or an ad, it is an artefact of a cold profile, not the article getting worse.',
    second:
      'It looks like the stand, not the article: in the report the LCP element is the article’s heading, and its **observed** render is 1.3–2.4 s, not 13 s. The 13 s is a simulated estimate. I will check with a manual run on a clean profile.',
    third:
      'The control run confirmed the method is at fault: a manual cold run of the article on the phone gave **53/46/47** (median 47), not 25–28; the observed LCP is 0.4–0.5 s. I will check the home page on the phone and the article on the desktop the same way.',
    thought:
      'Three runs in a row differ by seven points, so medians are what to compare, not single runs.',
    answer:
      'The article did not get worse: the score of 25 is an artefact of the standard Lighthouse run on the stand. A manual cold run gives a median of **47** on the phone and **92** on the desktop; the observed LCP is 0.4–0.5 s.',
  },
} satisfies Record<Locale, Record<string, string>>

const SEC = 1000
let clock = 0
const tool = (name: string, input: Record<string, string>, took = 4, done = true): PartRec => {
  const at = clock
  clock += took * SEC
  return {
    type: 'tool',
    id: `t${at}`,
    name,
    state: { status: done ? 'completed' : 'running', input },
    time: { created: at, ran: at, ...(done ? { completed: clock } : {}) },
  }
}
const shell = (command: string, took?: number, done?: boolean) =>
  tool('bash', { command }, took, done)
const read = (path: string) => tool('read', { path }, 1)
const said = (text: string): PartRec => ({ type: 'text', text })

type State = 'running' | 'finished' | 'long'

function partsOf(state: State, w: (typeof WORDS)[Locale]): PartRec[] {
  clock = 2 * SEC
  const work: PartRec[] = [
    said(w.first),
    shell('npx lighthouse https://stand/article --preset=perf --output=json', 38),
    read('report/article-mobile.json'),
    shell('jq ".audits[\\"largest-contentful-paint-element\\"]" report/article-mobile.json'),
    read('report/article-mobile.trace.json'),
    shell('jq ".audits[\\"render-blocking-resources\\"]" report/article-mobile.json'),
    said(w.second),
    shell('rm -rf /tmp/profile && chrome --user-data-dir=/tmp/profile --headless', 6),
    shell('npx lighthouse https://stand/article --throttling-method=devtools', 41),
    shell('npx lighthouse https://stand/article --throttling-method=devtools', 40),
    shell('npx lighthouse https://stand/article --throttling-method=devtools', 42),
    { type: 'reasoning', text: w.thought, time: { created: clock, completed: (clock += 6 * SEC) } },
    said(w.third),
    shell('npx lighthouse https://stand/ --throttling-method=devtools', 39),
  ]
  if (state === 'long') {
    const steps = Array.from({ length: 30 }, (_, i): PartRec[] => [
      {
        type: 'reasoning',
        text: `${w.thought} ${w.thought}`,
        time: { created: clock, completed: (clock += 6 * SEC) },
      },
      shell(`npx lighthouse https://stand/article-${i}`, 20),
    ])
    return [said(w.first), ...steps.flat(), said(w.answer)]
  }
  return state === 'running'
    ? [...work, shell('sleep 120; npx lighthouse https://stand/article --preset=desktop', 9, false)]
    : [...work, shell('npx lighthouse https://stand/article --preset=desktop', 37), said(w.answer)]
}

function Chain({ state }: { state: State }) {
  const locale = useLocale()
  const w = WORDS[locale]
  const over = state !== 'running'
  const content = partsOf(state, w)
  const ended = clock + 4 * SEC
  const messages: MessageRec[] = [
    { type: 'user', id: 'u1', text: w.ask, time: { created: 0 } },
    {
      type: 'assistant',
      id: 'a1',
      content,
      time: { created: 1, ...(over ? { completed: ended } : {}) },
    },
    ...(over
      ? [
          {
            type: 'idle' as const,
            id: 'i1',
            outcome: 'succeeded' as const,
            time: { created: ended },
          },
        ]
      : []),
  ]
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />}>
        <ChatHostProvider host={{ t: chatWords(locale), locale }}>
          <TranscriptRows
            rows={foldChat(messages, { running: !over, waiting: false })}
            density="normal"
            now={clock}
            busy={!over}
            actions={{}}
            links={null}
            summaryOf={null}
          />
        </ChatHostProvider>
      </ChatDemo>
    </ShellDemo>
  )
}

/** At work: each text is followed by the line of what was done after it; the last line runs. */
export const Running: Story = { render: () => <Chain state="running" /> }
/** Over: the same order stays; the text after the last step is the answer. */
export const Finished: Story = { render: () => <Chain state="finished" /> }
/** A long list read from its middle (#1216): the turn's line stays at the top and folds it. */
export const LongList: Story = { render: () => <Chain state="long" /> }
