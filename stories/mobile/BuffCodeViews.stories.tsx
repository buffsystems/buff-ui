import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  SessionScreen,
  SessionDetailsSheet,
  ViewMenu,
  type SessionScreenProps,
} from '../../src/native/screens/buffcode/index.ts'
import { ExportSheet } from '../../src/native/screens/cabinet/index.ts'
import '../../src/native/screens/share/index.ts'
import {
  changes,
  details,
  files,
  machine,
  offline,
  projects,
  sessions,
  terminal,
  timeline,
  usage,
} from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/** Виды сессии: изменения, файлы, терминал, расход — и меню «…» с «О сессии». */
const meta = {
  title: 'Mobile/BuffCode/Views',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const base: SessionScreenProps = {
  install: machine,
  status: { kind: 'online' },
  session: sessions[0],
  project: projects[0],
  items: timeline,
  changes,
  nodes: files,
  terminal,
  usage,
}

export const Changes: Story = { render: () => <SessionScreen {...base} view="changes" /> }
export const ChangesEmpty: Story = {
  render: () => <SessionScreen {...base} view="changes" changes={[]} />,
}
export const Files: Story = { render: () => <SessionScreen {...base} view="files" /> }
/** #936: Markdown читается как документ; «Текст» — исходник, который выделяется целиком. */
export const FileMarkdown: Story = {
  render: () => (
    <SessionScreen
      {...base}
      view="files"
      onCopyFile={() => undefined}
      openFile={{
        path: 'README.md',
        language: 'markdown',
        content:
          "# notes-api\n\nСервис заметок: **поиск**, теги и напоминания.\n\n## Запуск\n\n1. `npm install`\n2. `npm test`\n\n> Поиск не зависит от регистра.\n\n| Метод | Путь |\n| --- | --- |\n| GET | `/notes` |\n| GET | `/search` |\n\n```js\nsearch(notes, 'молоко')\n```\n",
      }}
    />
  ),
}
export const FileOpen: Story = {
  render: () => (
    <SessionScreen
      {...base}
      view="files"
      openFile={{
        path: 'src/reports/export.ts',
        language: 'ts',
        content:
          "import { renderToBuffer } from '@react-pdf/renderer'\nimport { Report } from './Report'\n\nexport async function exportReport(id: string) {\n  return renderToBuffer(<Report id={id} />)\n}",
      }}
    />
  ),
}
/** Страница (#808): по умолчанию отрисованной, «Код» — исходник. В приложении страницу рисует WebView. */
const PAGE =
  '<!doctype html>\n<html>\n  <body>\n    <h1>Отчёт за неделю</h1>\n    <p>Сборок: 42</p>\n  </body>\n</html>'
export const HtmlPage: Story = {
  render: () => (
    <SessionScreen
      {...base}
      view="files"
      openFile={{
        path: 'out/report.html',
        language: 'html',
        content: PAGE,
        page: (
          <iframe
            title="report.html"
            srcDoc={PAGE}
            sandbox=""
            style={{ border: 0, width: '100%', height: '100%', background: '#fff' }}
          />
        ),
      }}
    />
  ),
}
/** #1282: файл с компьютера — «Сохранить» и меню; часть файла докачивается или ждёт связи. */
const STEP = `ISO-10303-21;\nHEADER;\n${Array.from({ length: 40 }, (_, i) => `#${i + 10}=CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(#${i + 62},#${i + 176});`).join('\n')}`
const step = { path: 'work/поиск корпуса DTN085/Корпус DTN085 с крышкой.step', content: STEP }
const handing = {
  onSaveFile: () => undefined,
  onShareFile: () => undefined,
  onCopyFile: () => undefined,
  onAddFileToChat: () => undefined,
}
export const FileSave: Story = {
  render: () => <SessionScreen {...base} {...handing} view="files" openFile={step} />,
}
export const FileFetching: Story = {
  render: () => (
    <SessionScreen
      {...base}
      {...handing}
      view="files"
      openFile={{
        ...step,
        partial: true,
        fetching: { done: 1.2 * 1024 * 1024, total: 4.8 * 1024 * 1024, eta: 9 },
      }}
    />
  ),
}
export const FilePartOffline: Story = {
  render: () => (
    <SessionScreen
      {...base}
      {...handing}
      status={{ kind: 'offline', since: '20:12' }}
      view="files"
      openFile={{ ...step, partial: true }}
    />
  ),
}
/** Файл в пути (#809): сколько пришло из скольких и сколько ещё ждать. */
export const FileDownloading: Story = {
  render: () => (
    <SessionScreen
      {...base}
      view="files"
      openFile={{
        path: 'docs/presentation.pdf',
        content: '',
        loading: true,
        progress: { done: 3.6 * 1024 * 1024, total: 9.4 * 1024 * 1024, eta: 14 },
      }}
    />
  ),
}
export const Terminal: Story = { render: () => <SessionScreen {...base} view="terminal" /> }
export const Usage: Story = { render: () => <SessionScreen {...base} view="usage" /> }
export const Menu: Story = {
  render: () => (
    <>
      <SessionScreen {...base} />
      <ViewMenu />
    </>
  ),
}
/** #1122: the open chat's «…» with everything a live chat offers — export among them. */
export const MenuFull: Story = {
  render: () => (
    <>
      <SessionScreen {...base} />
      <ViewMenu
        onUsage={() => {}}
        onDetails={() => {}}
        onCompact={() => {}}
        onUndo={() => {}}
        onRename={() => {}}
        onShare={() => {}}
        onExport={() => {}}
      />
    </>
  ),
}
/** #1122: the chat as a file — made on the machine, the agent's work on request. */
export const ChatExport: Story = {
  render: () => (
    <>
      <SessionScreen {...base} />
      <ExportSheet
        title="Экспорт чата"
        work={false}
        onWork={() => {}}
        onPdf={() => {}}
        onMarkdown={() => {}}
      />
    </>
  ),
}
export const Details: Story = {
  render: () => (
    <>
      <SessionScreen {...base} />
      <SessionDetailsSheet details={details} />
    </>
  ),
}
/** The work mode (#894): Work, Plan, Setup as one switch on top of the session's settings. */
export const DetailsWorkMode: Story = {
  render: () => (
    <>
      <SessionScreen {...base} work="setup" />
      <SessionDetailsSheet
        details={details}
        model="Buff Large"
        onModel={() => {}}
        mode="Спрашивать"
        onMode={() => {}}
        work="setup"
        onWork={() => {}}
      />
    </>
  ),
}
/** The session's settings with the thinking mode (#759): the model's variant, changed from here. */
export const DetailsThinkingMode: Story = {
  render: () => (
    <>
      <SessionScreen {...base} variant="high" />
      <SessionDetailsSheet
        details={details}
        model="DeepSeek V4"
        onModel={() => undefined}
        variant="high"
        onVariant={() => undefined}
        mode="Править самому"
        onMode={() => undefined}
      />
    </>
  ),
}
/** The session's settings with the context window (#839): the cap beside the thinking mode. */
export const DetailsContextWindow: Story = {
  render: () => (
    <>
      <SessionScreen {...base} variant="high" />
      <SessionDetailsSheet
        details={details}
        model="DeepSeek V4"
        onModel={() => undefined}
        variant="high"
        onVariant={() => undefined}
        context={200_000}
        modelWindow={400_000}
        onContext={() => undefined}
        mode="Править самому"
        onMode={() => undefined}
      />
    </>
  ),
}
export const ChangesOffline: Story = {
  render: () => <SessionScreen {...base} status={offline} view="changes" />,
}
export const TerminalOffline: Story = {
  render: () => <SessionScreen {...base} status={offline} view="terminal" />,
}
