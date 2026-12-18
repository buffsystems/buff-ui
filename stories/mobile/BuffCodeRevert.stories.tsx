import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { timeline } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Откат и ответвление на телефоне (#1159): под сообщением человека — «Откатить сюда», под ответом —
 * «Ответвить отсюда»; перед откатом — тот же вопрос, что в окне и вебе; после — полоса
 * «Вернуть как было» над полем ввода.
 */
const meta = {
  title: 'Mobile/BuffCode/Revert',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const idle = {
  ...base,
  running: false,
  items: timeline.slice(0, 5),
  onRevertMessage: () => {},
  onBranchMessage: () => {},
  onRevertChoice: () => {},
  onBringBack: () => {},
}

/** Под каждым сообщением его действия: копировать, поделиться, откатить или ответвить. */
export const Actions: Story = { render: () => <SessionScreen {...idle} /> }

/** Папка не под git: прежний вид файлов не хранится — откатится только переписка. */
export const AskNoGit: Story = {
  render: () => <SessionScreen {...idle} revert={{ snapshots: false, files: [] }} />,
}

/** После сообщения файлы не менялись: только переписка. */
export const AskChatOnly: Story = {
  render: () => <SessionScreen {...idle} revert={{ snapshots: true, files: [] }} />,
}

/** Откат вернёт и файлы: они названы, можно откатить только переписку. */
export const AskWithFiles: Story = {
  render: () => (
    <SessionScreen
      {...idle}
      revert={{
        snapshots: true,
        files: [
          { path: 'src/lib/pdf.ts', added: 42, removed: 3, status: 'modified' },
          { path: 'src/routes/reports.ts', added: 18, status: 'added' },
        ],
      }}
    />
  ),
}

/** Файл потом правили вне чата: он помечен, откат затрёт эти правки — кнопка опасная. */
export const AskOverwrites: Story = {
  render: () => (
    <SessionScreen
      {...idle}
      revert={{
        snapshots: true,
        files: [
          { path: 'src/lib/pdf.ts', added: 42, removed: 3, status: 'modified', external: true },
          { path: 'src/routes/reports.ts', added: 18, status: 'added' },
        ],
      }}
    />
  ),
}

/** После отката: полоса над полем ввода, откат можно вернуть, пока не отправлено новое. */
export const Reverted: Story = {
  render: () => (
    <SessionScreen {...idle} reverted={{ files: 2 }} prompt="Сделай экспорт отчётов в PDF" />
  ),
}
