// @vitest-environment jsdom
// The sidebar's lists, the usage indicator and the file rows (#969).
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'
import { useState } from 'react'
import {
  ChatRow,
  CommandDialog,
  Drawer,
  DrawerBody,
  FileList,
  FilePreview,
  FilePreviewPage,
  FileRow,
  Meter,
  ShortcutList,
  SidebarGroup,
  ResultCard,
  UsageMeter,
  UsageWindows,
} from '../src/react/index.ts'
import './jsdom-shims.ts'

afterEach(cleanup)

// R5-02 (WCAG 2.4.3): leaving the edit with Enter or Escape hands the focus back to the row's link —
// not to the page, nor to the drawer around it, nor to the «…» whose tooltip would take the next Escape.
function Renamed({ inDrawer = false }: { inDrawer?: boolean }) {
  const [editing, setEditing] = useState(true)
  const row = (
    <ChatRow
      title="Старое"
      editing={editing}
      renameLabel="Название чата"
      onRename={() => setEditing(false)}
      onCancelRename={() => setEditing(false)}
      menu={<button type="button">Действия</button>}
    >
      <a href="/c/ses_1" />
    </ChatRow>
  )
  return inDrawer ? (
    <Drawer open onOpenChange={() => {}} title="Боковая панель">
      <DrawerBody>{row}</DrawerBody>
    </Drawer>
  ) : (
    row
  )
}

test.each([
  ['Escape', '{Escape}', false],
  ['Enter', 'Новое{Enter}', false],
  ['Escape inside a drawer', '{Escape}', true],
  ['Enter inside a drawer', '{Enter}', true],
])('%s: the focus returns to the row', async (_name, keys, inDrawer) => {
  render(<Renamed inDrawer={inDrawer} />)
  await new Promise((done) => setTimeout(done, 80))
  const field = screen.getByRole('textbox', { name: 'Название чата' })
  expect(document.activeElement).toBe(field)
  await userEvent.type(field, keys)
  await new Promise((done) => setTimeout(done, 20))
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Старое' }))
})

test('leaving the field by a click elsewhere keeps the focus where it went', async () => {
  render(
    <>
      <Renamed />
      <button type="button">Другое</button>
    </>,
  )
  await new Promise((done) => setTimeout(done, 80))
  const other = screen.getByRole('button', { name: 'Другое' })
  await userEvent.click(other)
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(document.activeElement).toBe(other)
})

test('a chat row is a real link, named by its title, with its state said aloud', () => {
  render(
    <ChatRow title="Отчёт за октябрь" current status="running" statusLabel="Работает">
      <a href="/c/ses_1" />
    </ChatRow>,
  )
  const link = screen.getByRole('link', { name: 'Отчёт за октябрь' })
  expect(link.getAttribute('href')).toBe('/c/ses_1')
  expect(link.getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('img', { name: 'Работает' })).toBeTruthy()
})

test('renaming happens in the row: Enter keeps the name, Escape drops the edit', async () => {
  const rename = vi.fn()
  const cancel = vi.fn()
  render(
    <ChatRow
      title="Старое"
      editing
      renameLabel="Название чата"
      onRename={rename}
      onCancelRename={cancel}
    >
      <a href="/c/ses_1" />
    </ChatRow>,
  )
  expect(screen.queryByRole('link')).toBeNull()
  const field = screen.getByRole('textbox', { name: 'Название чата' }) as HTMLInputElement
  expect(field.value).toBe('Старое')
  // The field takes the focus and selects the old name once the menu that asked has closed.
  await new Promise((done) => setTimeout(done, 80))
  expect(document.activeElement).toBe(field)
  await userEvent.clear(field)
  await userEvent.type(field, 'Новое{Enter}')
  expect(rename).toHaveBeenCalledWith('Новое')
  await userEvent.type(field, '{Escape}')
  expect(cancel).toHaveBeenCalled()
})

test('a finger held on a row opens its menu and the release is not a visit', () => {
  vi.useFakeTimers()
  onTestFinished(() => void vi.useRealTimers())
  const held = vi.fn()
  const visit = vi.fn((e: { preventDefault(): void }) => e.preventDefault())
  render(
    <ChatRow title="Чат" onLongPress={held}>
      <a href="/c/ses_1" onClick={visit} />
    </ChatRow>,
  )
  const row = screen.getByRole('link').parentElement!
  fireEvent.pointerDown(row, { pointerType: 'touch', clientX: 10, clientY: 10 })
  vi.advanceTimersByTime(600)
  expect(held).toHaveBeenCalledTimes(1)
  fireEvent.pointerUp(row, { pointerType: 'touch' })
  fireEvent.click(screen.getByRole('link'))
  expect(visit).not.toHaveBeenCalled()
  // A finger that moves is scrolling.
  fireEvent(row, new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }))
  fireEvent(row, new MouseEvent('pointermove', { bubbles: true, clientX: 10, clientY: 40 }))
  vi.advanceTimersByTime(600)
  expect(held).toHaveBeenCalledTimes(1)
})

test('a part of the sidebar folds under its heading', async () => {
  const change = vi.fn()
  const { rerender } = render(
    <SidebarGroup title="Проекты" open onOpenChange={change}>
      <p>Сайт</p>
    </SidebarGroup>,
  )
  const toggle = screen.getByRole('button', { name: 'Проекты' })
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByText('Сайт')).toBeTruthy()
  await userEvent.click(toggle)
  expect(change).toHaveBeenCalledWith(false)
  rerender(
    <SidebarGroup title="Проекты" open={false} onOpenChange={change}>
      <p>Сайт</p>
    </SidebarGroup>,
  )
  expect(screen.queryByText('Сайт')).toBeNull()
})

test('the usage indicator is a button with the figure; in a rail it is named whole', () => {
  render(<UsageMeter value={82} label="5 часов" figure="82 %" tone="warn" />)
  expect(screen.getByRole('button').textContent).toBe('5 часов82 %')
  cleanup()
  render(<UsageMeter rail value={82} label="5 часов" figure="82 %" />)
  expect(screen.getByRole('button', { name: '5 часов: 82 %' })).toBeTruthy()
})

test('in a rail, a calm use is a gauge mark, not a ring a spinner could be mistaken for', () => {
  const { container } = render(<UsageMeter rail value={6} label="5 часов" figure="6 %" />)
  expect(container.querySelector('.ui-progress-ring')).toBeNull()
  expect(container.querySelector('.ui-usage-ring__gauge')).not.toBeNull()
  cleanup()
  const warn = render(<UsageMeter rail value={82} label="5 часов" figure="82 %" tone="warn" />)
  expect(warn.container.querySelector('.ui-progress-ring')).not.toBeNull()
})

test('a meter is a progress bar clamped to 0–100', () => {
  render(<Meter value={140} label="Диск" />)
  expect(screen.getByRole('progressbar', { name: 'Диск' }).getAttribute('aria-valuenow')).toBe(
    '100',
  )
})

test('usage windows name each bar and say when it starts over', () => {
  render(
    <UsageWindows
      windows={[
        { id: '5h', title: 'Пять часов', percent: 82, used: '82 %', resets: 'Обновится в 15:39' },
        { id: 'week', title: 'Неделя', percent: 41, used: '41 %' },
      ]}
    />,
  )
  expect(screen.getAllByRole('progressbar').map((bar) => bar.getAttribute('aria-label'))).toEqual([
    'Пять часов',
    'Неделя',
  ])
  expect(screen.getByText('Обновится в 15:39')).toBeTruthy()
})

test('a shortcut list pairs what is done with its keys', () => {
  render(<ShortcutList items={[{ id: 'k', label: 'Поиск', keys: ['Ctrl', 'K'] }]} />)
  expect(screen.getByText('Поиск').tagName).toBe('DT')
  expect([...document.querySelectorAll('kbd')].map((key) => key.textContent)).toEqual(['Ctrl', 'K'])
})

test('a folder row says whether it is open; a file row opens on a press', async () => {
  const open = vi.fn()
  render(
    <FileList label="Файлы">
      <FileRow name="pictures" kind="directory" open onOpen={open}>
        <FileList nested>
          <FileRow name="circle.png" kind="file" size="12 КБ" current onOpen={open} />
        </FileList>
      </FileRow>
    </FileList>,
  )
  expect(screen.getByRole('button', { name: /pictures/ }).getAttribute('aria-expanded')).toBe(
    'true',
  )
  const file = screen.getByRole('button', { name: /circle\.png/ })
  expect(file.getAttribute('aria-current')).toBe('true')
  await userEvent.click(file)
  expect(open).toHaveBeenCalledTimes(1)
})

test('a previewed page is framed without access to the app', () => {
  render(
    <FilePreview name="index.html">
      <FilePreviewPage src="blob:x" title="index.html" />
    </FilePreview>,
  )
  const frame = document.querySelector('iframe')!
  expect(frame.getAttribute('sandbox')).toBe('allow-scripts')
  expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
  cleanup()
  // The page's own text needs no address at all.
  render(<FilePreviewPage html="<p>hi</p>" title="index.html" />)
  const inline = document.querySelector('iframe')!
  expect(inline.getAttribute('srcdoc')).toBe('<p>hi</p>')
  expect(inline.getAttribute('src')).toBeNull()
  expect(inline.getAttribute('sandbox')).toBe('allow-scripts')
})

test('the palette is a dialog with the search field in focus', async () => {
  const pick = vi.fn()
  render(
    <CommandDialog
      open
      onOpenChange={() => {}}
      title="Поиск"
      items={[{ value: 'new', label: 'Новый чат' }]}
      onSelect={pick}
    />,
  )
  expect(screen.getByRole('dialog', { name: 'Поиск' })).toBeTruthy()
  const field = screen.getByRole('combobox', { name: 'Поиск' })
  expect(document.activeElement).toBe(field)
  await userEvent.type(field, '{Enter}')
  expect(pick).toHaveBeenCalledWith(expect.objectContaining({ value: 'new' }))
})

test('a result card shows a text file’s first lines, or says its preview did not load', () => {
  const { container } = render(
    <ResultCard name="menu.md" excerpt={'# Меню\nПонедельник'} meta="MD · 1 КБ" />,
  )
  expect(container.querySelector('.ui-result__excerpt')?.textContent).toBe('# Меню\nПонедельник')
  cleanup()
  const failed = render(<ResultCard name="circle.png" thumbNote="Превью не загрузилось" />)
  expect(screen.getByText('Превью не загрузилось')).toBeTruthy()
  // The picture place never adds to the link's name.
  expect(failed.container.querySelector('.ui-result__thumb')?.getAttribute('aria-hidden')).toBe(
    'true',
  )
})

test('a project row shows where a dragged chat may land, and the one it would land on', () => {
  const { container } = render(
    <>
      <ChatRow title="Сайт" drop="ready">
        <a href="/p/1" />
      </ChatRow>
      <ChatRow title="Отчёт" drop="over">
        <a href="/p/2" />
      </ChatRow>
      <ChatRow title="Меню" dragging>
        <a href="/c/1" />
      </ChatRow>
    </>,
  )
  const rows = [...container.querySelectorAll('.ui-chat-row')].map((r) => r.className)
  expect(rows).toEqual([
    'ui-chat-row ui-chat-row--drop-ready',
    'ui-chat-row ui-chat-row--drop-over',
    'ui-chat-row ui-chat-row--dragging',
  ])
})

test('a result card’s link is named by what it shows, after what a press does', () => {
  render(<ResultCard name="menu.md" meta="MD · 1 КБ" openLabel="Открыть" open={<a href="/f" />} />)
  expect(screen.getByRole('link').textContent).toBe('Открыть menu.mdMD · 1 КБ')
  expect(screen.getByRole('link').getAttribute('aria-label')).toBeNull()
})

// #1068: a project's folder is its state — closed or open; no chevron says the same beside it.
test('a project row has no chevron: its folder shows the state, and the state is still told', () => {
  const view = render(
    <SidebarGroup title="Проекты" open onOpenChange={() => {}}>
      <SidebarGroup
        nested
        title="Сайт кофейни"
        icon={<svg data-icon="folder" />}
        open={false}
        onOpenChange={() => {}}
      />
    </SidebarGroup>,
  )
  const project = screen.getByRole('button', { name: 'Сайт кофейни' })
  expect(project.getAttribute('aria-expanded')).toBe('false')
  expect(project.querySelector('.ui-side-group__chevron')).toBeNull()
  expect(project.querySelector('[data-icon="folder"]')).not.toBeNull()
  // A group that has no icon of its own keeps the chevron: nothing else shows its state.
  const heading = screen.getByRole('button', { name: 'Проекты' })
  expect(heading.querySelector('.ui-side-group__chevron')).not.toBeNull()
  view.unmount()
})
