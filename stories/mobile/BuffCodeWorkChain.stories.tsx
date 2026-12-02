import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  SessionScreen,
  type ActivityStep,
  type TimelineItem,
} from '../../src/native/screens/buffcode/index.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

/**
 * A long turn in its order (#1064), as the window draws it: what the agent said on its way is
 * read as text, and what it did after each text is a line of its own that opens its steps —
 * text, actions, text, actions. The last line is the one at work.
 */
const meta = {
  title: 'Mobile/BuffCode/WorkChain',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const shell = (id: string, target: string, more: Partial<ActivityStep> = {}): ActivityStep => ({
  kind: 'step',
  id,
  icon: 'shell',
  verb: 'Выполнил команду',
  target,
  status: 'done',
  ...more,
})
const read = (id: string, target: string, targetTail: string): ActivityStep => ({
  kind: 'step',
  id,
  icon: 'read',
  verb: 'Прочитал файл',
  target,
  targetTail,
  status: 'done',
})

const FIRST =
  'Проверю не только балл, а из чего Lighthouse собрал LCP: элемент, задержка отрисовки, шрифты и поздние запросы.'
const SECOND =
  'Похоже на стенд, а не на статью: в отчёте Lighthouse LCP-элемент — заголовок статьи, и его **наблюдаемая** отрисовка 1,3–2,4 с, а не 13 с. Проверю контрольным ручным запуском.'
const THIRD =
  'Контроль подтвердил ошибку метода: ручной холодный запуск дал **53/46/47** (медиана 47), а не 25–28. Проверю тем же способом главную и статью на десктопе.'

const chain: TimelineItem[] = [
  { kind: 'user', id: 'u', text: 'Почему у статьи балл Lighthouse упал до 25?', when: '14:02' },
  { kind: 'assistant', id: 'a:x0', markdown: FIRST, said: true },
  {
    kind: 'activity',
    id: 'u:activity',
    state: 'done',
    line: 'Работал 48 с · 5 шагов',
    rows: [
      shell('t1', 'npx lighthouse https://stand/article --preset=perf', { duration: '38 с' }),
      read('t2', 'report/', 'article-mobile.json'),
      shell('t3', 'jq ".audits" report/article-mobile.json'),
      read('t4', 'report/', 'article-mobile.trace.json'),
      shell('t5', 'jq ".audits" report/article-mobile.json'),
    ],
  },
  { kind: 'assistant', id: 'a:x6', markdown: SECOND, said: true },
  {
    kind: 'activity',
    id: 'u:t7:activity',
    state: 'done',
    line: 'Работал 2 мин 15 с · 4 шага',
    rows: [
      shell('t7', 'rm -rf /tmp/profile && chrome --headless', { duration: '6 с' }),
      {
        kind: 'group',
        id: 'g1',
        icon: 'shell',
        label: 'Выполнил 3 команды',
        duration: '2 мин 3 с',
        steps: [shell('t8', 'npx lighthouse https://stand/article')],
      },
      {
        kind: 'thoughts',
        id: 'r1',
        label: 'Думал 6 с',
        markdown: 'Три запуска подряд дают разброс в семь баллов — сравнивать надо медианы.',
      },
    ],
  },
  { kind: 'assistant', id: 'a:x12', markdown: THIRD, said: true },
]

/** At work: each text is followed by the line of what was done after it; the last line runs. */
export const Running: Story = {
  render: () => (
    <SessionScreen
      {...base}
      working={{ elapsed: '3:42' }}
      items={[
        ...chain,
        {
          kind: 'activity',
          id: 'u:t13:activity',
          state: 'running',
          line: 'Работает',
          doing: 'Выполняет команду sleep 120; npx lighthouse https://stand/article',
          progress: { steps: '2 шага' },
          rows: [
            shell('t13', 'npx lighthouse https://stand/', { duration: '39 с' }),
            shell('t14', 'sleep 120; npx lighthouse https://stand/article', {
              verb: 'Выполняет команду',
              status: 'running',
              statusLabel: 'выполняется',
            }),
          ],
        },
      ]}
    />
  ),
}

/** Over: the same order stays; the text after the last step is the answer, with its actions. */
export const Finished: Story = {
  render: () => (
    <SessionScreen
      {...base}
      running={false}
      items={[
        ...chain,
        {
          kind: 'activity',
          id: 'u:t13:activity',
          state: 'done',
          line: 'Работал 1 мин 20 с · 2 шага',
          rows: [
            shell('t13', 'npx lighthouse https://stand/', { duration: '39 с' }),
            shell('t14', 'npx lighthouse https://stand/article --preset=desktop'),
          ],
        },
        {
          kind: 'assistant',
          id: 'a',
          markdown:
            'Статья не деградировала: балл 25 — артефакт стандартного запуска Lighthouse на стенде. Ручной запуск даёт медиану **47** на телефоне и **92** на десктопе.',
        },
      ]}
    />
  ),
}
