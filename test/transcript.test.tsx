// @vitest-environment jsdom
// The transcript's parts (#969): a message's actions are one tab stop, the activity line opens
// its steps, a long message folds, a code block wraps and copies, a path opens in place.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Copy, Pencil, RotateCcw, Wrench } from 'lucide-react'
import { afterEach, expect, test, vi } from 'vitest'
import {
  ActivityList,
  ActivityStep,
  ActivitySummary,
  AttachmentChips,
  FileCard,
  Markdown,
  MessageActions,
  ScrollToEnd,
  UserMessage,
} from '../src/react/index.ts'
import './jsdom-shims.ts'

afterEach(cleanup)

const actions = (onSelect = () => {}) => [
  { id: 'copy', icon: Copy, label: 'Copy', onSelect },
  { id: 'retry', icon: RotateCcw, label: 'Retry', onSelect, disabled: true },
  { id: 'edit', icon: Pencil, label: 'Edit', onSelect },
]

test('the actions of a message are one tab stop; arrows, Home and End move inside', async () => {
  render(<MessageActions label="Answer actions" items={actions()} />)
  const buttons = screen.getAllByRole('button')
  expect(screen.getByRole('toolbar', { name: 'Answer actions' })).toBeTruthy()
  expect(buttons.map((b) => b.tabIndex)).toEqual([0, -1, -1])
  buttons[0]!.focus()
  await userEvent.keyboard('{ArrowRight}')
  expect(document.activeElement).toBe(buttons[1])
  expect(buttons.map((b) => b.tabIndex)).toEqual([-1, 0, -1])
  await userEvent.keyboard('{End}')
  expect(document.activeElement).toBe(buttons[2])
  await userEvent.keyboard('{ArrowRight}')
  expect(document.activeElement).toBe(buttons[0])
  await userEvent.keyboard('{ArrowLeft}')
  expect(document.activeElement).toBe(buttons[2])
  await userEvent.keyboard('{Home}')
  expect(document.activeElement).toBe(buttons[0])
})

test('an action that cannot run stays reachable and does nothing', async () => {
  const onSelect = vi.fn()
  render(<MessageActions label="Answer actions" items={actions(onSelect)} />)
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(onSelect).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Copy' }))
  expect(onSelect).toHaveBeenCalledOnce()
})

test('the activity line is a button only where there are steps to open', async () => {
  const onOpenChange = vi.fn()
  const { rerender } = render(
    <ActivitySummary state="done" icon={Wrench} label="Worked for 21s · 9 steps" />,
  )
  expect(screen.queryByRole('button')).toBeNull()
  rerender(
    <ActivitySummary
      state="done"
      icon={Wrench}
      label="Worked for 21s · 9 steps"
      onOpenChange={onOpenChange}
    >
      <ActivityList label="Steps">
        <ActivityStep icon={Wrench} verb="Read file" target="a.txt" />
      </ActivityList>
    </ActivitySummary>,
  )
  const line = screen.getByRole('button', { name: 'Worked for 21s · 9 steps' })
  expect(line.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByRole('list')).toBeNull()
  await userEvent.click(line)
  expect(onOpenChange).toHaveBeenCalledWith(true)
})

test('a failed step says so in words, and a step with details opens them', async () => {
  const onOpenChange = vi.fn()
  render(
    <ActivityList label="Steps" note="1 step failed">
      <ActivityStep
        icon={Wrench}
        verb="Read file"
        target="b.txt"
        status="error"
        statusLabel="failed"
        onOpenChange={onOpenChange}
      >
        details
      </ActivityStep>
    </ActivityList>,
  )
  expect(screen.getByRole('list', { name: 'Steps' })).toBeTruthy()
  const row = screen.getByRole('button')
  expect(row.textContent).toContain('failed')
  await userEvent.click(row)
  expect(onOpenChange).toHaveBeenCalledWith(true)
})

test('a very long message is folded and opens whole', async () => {
  render(<UserMessage text={'строка\n'.repeat(400)} />)
  const more = screen.getByRole('button', { name: 'Показать полностью' })
  expect(more.getAttribute('aria-expanded')).toBe('false')
  await userEvent.click(more)
  expect(screen.getByRole('button', { name: 'Свернуть' }).getAttribute('aria-expanded')).toBe(
    'true',
  )
  cleanup()
  render(<UserMessage text="коротко" />)
  expect(screen.queryByRole('button')).toBeNull()
})

test('a code block wraps on demand and keeps the choice while the answer streams', async () => {
  const { rerender, container } = render(<Markdown source={'```sh\necho 1\n```'} />)
  const wrap = screen.getByRole('button', { name: 'Переносить строки' })
  await userEvent.click(wrap)
  expect(container.querySelector('.ui-codeblock')?.getAttribute('data-wrap')).toBe('true')
  expect(wrap.getAttribute('aria-pressed')).toBe('true')
  rerender(<Markdown source={'```sh\necho 1\necho 2\n```\n\nдальше'} />)
  expect(container.querySelector('.ui-codeblock')?.getAttribute('data-wrap')).toBe('true')
  expect(container.querySelector('pre')?.textContent).toContain('echo 2')
  expect(
    screen.getByRole('button', { name: 'Переносить строки' }).getAttribute('aria-pressed'),
  ).toBe('true')
})

test('«copy» puts the block’s text on the clipboard and says so', async () => {
  const writeText = vi.fn(() => Promise.resolve())
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  render(<Markdown source={'```\nalpha\n```'} />)
  fireEvent.click(screen.getByRole('button', { name: 'Копировать' }))
  expect(writeText).toHaveBeenCalledWith('alpha\n')
  expect(await screen.findByText('Скопировано')).toBeTruthy()
})

test('a path the app knows opens in place; with Ctrl it is left to the browser', async () => {
  const onPath = vi.fn()
  render(
    <Markdown
      source="Файл `/home/user/a.txt` готов."
      pathHref={(p) => `#file=${p}`}
      onPath={onPath}
    />,
  )
  const link = screen.getByRole('link')
  expect(link.getAttribute('href')).toBe('#file=/home/user/a.txt')
  fireEvent.click(link, { ctrlKey: true })
  expect(onPath).not.toHaveBeenCalled()
  fireEvent.click(link)
  expect(onPath).toHaveBeenCalledWith('/home/user/a.txt')
})

test('a file card is a link that opens in place; a deleted file opens nothing', async () => {
  const onOpen = vi.fn()
  const { rerender } = render(
    <FileCard name="report.pdf" meta="PDF · 1 MB" href="/files/report.pdf" onOpen={onOpen} />,
  )
  await userEvent.click(screen.getByRole('link', { name: /report\.pdf/ }))
  expect(onOpen).toHaveBeenCalledOnce()
  rerender(<FileCard name="report.pdf" missing="File deleted" />)
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.getByText('File deleted')).toBeTruthy()
})

test('attached files name their remove buttons; the way down shows only when asked', async () => {
  const onRemove = vi.fn()
  render(
    <AttachmentChips
      label="Attached files"
      removeLabel="Remove {name}"
      onRemove={onRemove}
      items={[{ id: 'a', name: 'a.csv', kind: 'file', state: 'failed', problem: 'over 20 MB' }]}
    />,
  )
  expect(screen.getByText('over 20 MB')).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Remove a.csv' }))
  expect(onRemove).toHaveBeenCalledWith('a')
  cleanup()
  const { rerender } = render(
    <ScrollToEnd visible={false} label="To the newest" onClick={() => {}} />,
  )
  expect(screen.queryByRole('button')).toBeNull()
  rerender(<ScrollToEnd visible label="To the newest" onClick={() => {}} />)
  expect(screen.getByRole('button', { name: 'To the newest' })).toBeTruthy()
})

// #1002: the person's message — and a subagent's task, written by a model — reads as Markdown.
test('a message is Markdown with its own line breaks', () => {
  const { container } = render(<UserMessage text={'1. **Воронка:** 90 дней\nвторая строка'} />)
  expect(container.querySelector('.ui-msg__text strong')?.textContent).toBe('Воронка:')
  expect(container.querySelector('.ui-msg__text br')).not.toBeNull()
  expect(container.textContent).not.toContain('**')
})
