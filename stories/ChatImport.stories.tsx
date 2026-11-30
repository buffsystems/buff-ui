import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChatImport } from '../src/react/index.ts'
import type { ImportView } from '../src/shared/import-model.ts'

/** Import of chats (#973) as the web client's and the window's settings section. */
const meta = {
  title: 'Settings/ChatImport',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const locale = (context: { globals: Record<string, unknown> }) =>
  context.globals.locale === 'en' ? 'en' : 'ru'
const when = (ms: number) =>
  new Date(ms).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
const prompt =
  'Я перехожу на другого ассистента и хочу забрать с собой то, что ты обо мне знаешь. Выпиши всё, что у тебя сохранено обо мне или что ты надёжно узнал из наших разговоров.'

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
const frame = { maxWidth: 640 }
const noop = () => undefined

export const History: Story = {
  render: (_args, context) => (
    <div style={frame}>
      <ChatImport
        locale={locale(context)}
        imports={[done, failed]}
        memoryPrompt={prompt}
        when={when}
        onChoose={noop}
        onOpenLink={noop}
        onOpenProject={noop}
        onRenameProject={noop}
        onRemove={noop}
        onMemoryAdd={async () => 2}
      />
    </div>
  ),
}
export const Running: Story = {
  render: (_args, context) => (
    <div style={frame}>
      <ChatImport
        locale={locale(context)}
        imports={[running, done]}
        memoryPrompt={prompt}
        when={when}
      />
    </div>
  ),
}
