import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import { momentWords } from '../../src/shared/chat/index.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

/**
 * When the agent last spoke or did something (autonomous-dev/cloud-front#1223): under the part of
 * the work the chat ends with, or beside its last answer.
 */
const meta = {
  title: 'Mobile/BuffCode/Last moment',
  decorators: [withPhone],
  parameters: { layout: 'fullscreen' },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const NOW = new Date(2026, 11, 22, 11, 5).getTime()
const asked = { kind: 'user', id: 'u', text: 'Проверь сборку', when: '40 минут назад' } as const

export const UnderWork: Story = {
  render: () => (
    <SessionScreen
      {...base}
      working={{ since: Date.now() - 1666_000 }}
      lastMoment={momentWords(NOW - 28 * 60_000, NOW, 'ru')}
      items={[
        asked,
        {
          kind: 'assistant',
          id: 's',
          said: true,
          markdown: 'Мои тесты прошли, полный прогон идёт.',
        },
        {
          kind: 'activity',
          id: 'w',
          state: 'running',
          line: 'Работает',
          doing: 'Выполняет make test',
          badges: ['1 шаг', '1 действие'],
          kinds: 'Команды',
          rows: [],
        },
      ]}
    />
  ),
}

export const BesideAnswer: Story = {
  render: () => (
    <SessionScreen
      {...base}
      running={false}
      onBranchMessage={() => {}}
      lastMoment={momentWords(new Date(2026, 11, 19, 14, 2).getTime(), NOW, 'ru')}
      items={[
        { ...asked, when: '3 дня назад' },
        { kind: 'assistant', id: 'a', markdown: 'Сборка прошла.', model: 'Сбалансированная' },
      ]}
    />
  ),
}
