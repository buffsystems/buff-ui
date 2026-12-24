// @vitest-environment jsdom
// A chat's own icon in the window and on the web (#1241): in the row, in the picker, in the filter.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { ChatIconFilter, ChatIconPicker, ChatRow } from '../src/react/index.ts'
import type { ChatIcon, ChatIconChoices } from '../src/shared/sidebar/menu.ts'
import './jsdom-shims.ts'

afterEach(cleanup)

const choices: ChatIconChoices = {
  emoji: [
    { title: 'Предметы', items: [{ id: '🚀', words: 'ракета rocket' }] },
    { title: 'Природа', items: [{ id: '🍂', words: 'листья осень' }] },
  ],
  icons: [
    { id: 'Bug', words: 'жук ошибка bug' },
    { id: 'Rocket', words: 'ракета rocket' },
  ],
}

test('a row wears the emoji, its state in words beside the link', () => {
  render(
    <ChatRow
      title="Меню"
      state="waiting"
      stateLabel="Ждёт вашего ответа"
      icon={{ type: 'emoji', emoji: '🍂' }}
    >
      <a href="#/c" />
    </ChatRow>,
  )
  expect(screen.getByText('🍂')).toBeTruthy()
  expect(screen.getByRole('link').textContent).toContain('Меню')
  expect(screen.getByRole('img', { name: 'Ждёт вашего ответа' })).toBeTruthy()
})

test('a row with no icon stays bare while the chat rests and says a state that matters', () => {
  const row = (state: 'done' | 'running') => (
    <ChatRow title="Меню" state={state} icon={{ type: 'none' }}>
      <a href="#/c" />
    </ChatRow>
  )
  const { container, rerender } = render(row('done'))
  expect(container.querySelectorAll('svg')).toHaveLength(0)
  rerender(row('running'))
  expect(container.querySelector('.ui-chat-row svg, .ui-chat-row [class*=spinner]')).toBeTruthy()
})

test('an emoji is found by its words and picked with a press', async () => {
  const onPick = vi.fn()
  render(<ChatIconPicker choices={choices} onPick={onPick} />)
  await userEvent.type(screen.getByRole('textbox', { name: 'Найти эмодзи' }), 'раке')
  expect(screen.queryByRole('button', { name: '🍂' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: '🚀' }))
  expect(onPick).toHaveBeenCalledWith({ type: 'emoji', emoji: '🚀' }, true)
})

test('an icon is picked in the colour chosen; a colour alone repaints the one that stands', async () => {
  const onPick = vi.fn()
  const value: ChatIcon = { type: 'lucide', name: 'Rocket', color: 'purple' }
  render(<ChatIconPicker value={value} choices={choices} onPick={onPick} />)
  await userEvent.click(screen.getByRole('button', { name: 'Красный' }))
  expect(onPick).toHaveBeenLastCalledWith({ ...value, color: 'red' }, false)
  await userEvent.click(screen.getByRole('button', { name: 'Bug' }))
  expect(onPick).toHaveBeenLastCalledWith({ type: 'lucide', name: 'Bug', color: 'red' }, true)
})

test('«Без иконки» and the way back to the stock one', () => {
  const onPick = vi.fn()
  render(<ChatIconPicker value={{ type: 'emoji', emoji: '🚀' }} onPick={onPick} />)
  expect(screen.getByText('Загрузка…')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Без иконки' }))
  expect(onPick).toHaveBeenLastCalledWith({ type: 'none' }, true)
  fireEvent.click(screen.getByRole('button', { name: 'Вернуть обычную' }))
  expect(onPick).toHaveBeenLastCalledWith(undefined, true)
})

test('the filter is there once an icon is in use; the same press on it shows every chat', async () => {
  const onChange = vi.fn()
  const used = [
    { key: 'emoji:🚀', icon: { type: 'emoji', emoji: '🚀' } as const, count: 2 },
    { key: 'emoji:🍂', icon: { type: 'emoji', emoji: '🍂' } as const, count: 1 },
  ]
  const { rerender } = render(<ChatIconFilter used={[]} value={null} onChange={onChange} />)
  expect(screen.queryByRole('button')).toBeNull()
  rerender(<ChatIconFilter used={used} value={null} onChange={onChange} />)
  await userEvent.click(screen.getByRole('button', { name: 'Найти по иконке' }))
  await userEvent.click(screen.getByRole('button', { name: '🚀, 2' }))
  expect(onChange).toHaveBeenLastCalledWith('emoji:🚀')
  rerender(<ChatIconFilter used={used} value="emoji:🚀" onChange={onChange} />)
  await userEvent.click(screen.getByRole('button', { name: 'Найти по иконке' }))
  await userEvent.click(screen.getByRole('button', { name: '🚀, 2' }))
  expect(onChange).toHaveBeenLastCalledWith(null)
})

// #1263: what was picked lately stands first, each tab its own, until a search.
test('the icons picked lately come first, each in its colour; a search puts them away', async () => {
  const onPick = vi.fn()
  const recent: ChatIcon[] = [
    { type: 'lucide', name: 'Rocket', color: 'green' },
    { type: 'emoji', emoji: '🍂' },
    { type: 'lucide', name: 'Bug', color: 'red' },
  ]
  render(<ChatIconPicker choices={choices} recent={recent} onPick={onPick} />)
  const names = () =>
    within(screen.getByRole('region', { name: 'Недавние' }))
      .getAllByRole('button')
      .map((el) => el.getAttribute('aria-label'))
  expect(names()).toEqual(['🍂'])
  expect(screen.getAllByRole('region')[0]?.getAttribute('aria-label')).toBe('Недавние')
  await userEvent.click(screen.getByRole('button', { name: 'Иконки' }))
  expect(names()).toEqual(['Rocket', 'Bug'])
  await userEvent.click(
    within(screen.getByRole('region', { name: 'Недавние' })).getByRole('button', { name: 'Bug' }),
  )
  expect(onPick).toHaveBeenLastCalledWith(recent[2], true)
  await userEvent.type(screen.getByRole('textbox', { name: 'Найти иконку' }), 'жук')
  expect(screen.queryByRole('region', { name: 'Недавние' })).toBeNull()
})

test('nothing picked lately — no section', () => {
  render(<ChatIconPicker choices={choices} recent={[]} onPick={vi.fn()} />)
  expect(screen.queryByText('Недавние')).toBeNull()
})
