import type { Meta, StoryObj } from '@storybook/react-vite'
import { ImportScreen } from '../../src/native/screens/buffcode/index.ts'
import type { ImportView } from '../../src/shared/import-model.ts'
import { machine } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Import of chats from other AI services (#973): the screen empty, while an archive uploads and
 * while the chats come over, with finished and failed imports — in both languages.
 */
const meta = {
  title: 'Mobile/BuffCode/Import',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const locale = (context: { globals: Record<string, unknown> }) =>
  context.globals.locale === 'en' ? 'en' : 'ru'
const online = { kind: 'online' } as const
const cloud = { ...machine, name: 'Buff Cloud', cloud: true }
const prompt =
  'Я перехожу на другого ассистента и хочу забрать с собой то, что ты обо мне знаешь. Выпиши всё, что у тебя сохранено обо мне…'
const when = (ms: number) =>
  new Date(ms).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })

const done: ImportView = {
  id: 'i1',
  source: 'chatgpt',
  file: 'chatgpt-export.zip',
  state: 'done',
  started: Date.UTC(2026, 10, 28, 11, 5),
  total: 342,
  passed: 342,
  imported: 340,
  skipped: 2,
  personal: 301,
  projects: [
    { id: 'p1', name: 'ChatGPT — проект 1', chats: 27, created: true, unnamed: true },
    { id: 'p2', name: 'Диплом', chats: 12, created: true, unnamed: false },
  ],
  memory: 3,
  missing: { pictures: 4, files: 1 },
}
const failed: ImportView = {
  ...done,
  id: 'i2',
  source: null,
  file: 'notes.json',
  state: 'failed',
  started: Date.UTC(2026, 10, 27, 9, 0),
  imported: 0,
  projects: [],
  memory: 0,
  error: 'Это не выгрузка переписок ChatGPT, Claude, DeepSeek или Grok',
}
const running: ImportView = {
  ...done,
  id: 'i3',
  source: 'claude',
  state: 'running',
  passed: 120,
  total: 480,
  projects: [],
}

export const Empty: Story = {
  render: (_args, context) => (
    <ImportScreen
      install={cloud}
      status={online}
      locale={locale(context)}
      imports={[]}
      when={when}
      memoryPrompt={prompt}
      onChoose={() => undefined}
    />
  ),
}
export const Uploading: Story = {
  render: (_args, context) => (
    <ImportScreen
      install={cloud}
      status={online}
      locale={locale(context)}
      imports={[done]}
      uploading={{ name: 'chatgpt-export.zip', progress: 0.42 }}
      when={when}
    />
  ),
}
export const Running: Story = {
  render: (_args, context) => (
    <ImportScreen
      install={cloud}
      status={online}
      locale={locale(context)}
      imports={[running, done]}
      when={when}
    />
  ),
}
export const History: Story = {
  render: (_args, context) => (
    <ImportScreen
      install={cloud}
      status={online}
      locale={locale(context)}
      imports={[done, failed]}
      when={when}
      onChoose={() => undefined}
    />
  ),
}
