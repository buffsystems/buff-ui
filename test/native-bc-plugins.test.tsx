// @vitest-environment jsdom
// Chat plugins on the phone (#595, #986): listed by where they are kept, each with its state;
// opened — what it draws, a switch, and an example in the app's frame.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet, type Install } from '../src/native/index.ts'
import { PluginsScreen, type PluginRow } from '../src/native/screens/buffcode/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const install: Install = {
  id: 'm',
  kind: 'machine',
  name: 'laptop',
  status: { kind: 'online' },
  attention: 0,
}
const row = (id: string, more: Partial<PluginRow> = {}): PluginRow => ({
  id,
  name: id,
  description: `Draws ${id}`,
  blocks: [id],
  origin: 'builtin',
  enabled: true,
  example: true,
  ...more,
})
const show = (props: Partial<Parameters<typeof PluginsScreen>[0]>) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <PluginsScreen install={install} status={install.status} plugins={[]} {...props} />
    </NativeProvider>,
  )

test("plugins stand in groups — the person's own before the built-in — each with its state", () => {
  show({
    plugins: [
      row('charts', { name: 'Графики' }),
      row('map', { name: 'Карта', origin: 'user', enabled: false }),
      row('broken', { name: 'Сломанный', origin: 'user', problem: 'Нет отрисовщика' }),
    ],
  })
  const text = document.body.textContent ?? ''
  expect(text.indexOf('Ваши — во всех проектах')).toBeLessThan(text.indexOf('Встроенные'))
  expect(screen.getByText('Включён')).toBeTruthy()
  expect(screen.getByText('Выключен')).toBeTruthy()
  expect(screen.getByText('Не работает')).toBeTruthy()
  expect(screen.getByText('Нет отрисовщика')).toBeTruthy()
})

test('a plugin opened: what it draws, the switch, and its example from the app', () => {
  const onToggle = vi.fn()
  show({
    plugins: [row('charts', { name: 'Графики', blocks: ['chart', 'plot'] })],
    onToggle,
    example: (plugin) => <span>frame of {plugin.id}</span>,
  })
  fireEvent.click(screen.getByText('Графики'))
  expect(screen.getByText('Рисует блоки: chart, plot')).toBeTruthy()
  expect(screen.getByText('frame of charts')).toBeTruthy()
  fireEvent.click(screen.getByText('Рисовать блоки этого плагина'))
  expect(onToggle).toHaveBeenCalledWith('charts', false)
})

test('drafts stand first; the person changes their own plugin or draft with AI, never a built-in', () => {
  const onChange = vi.fn()
  show({
    plugins: [
      row('charts', { name: 'Графики' }),
      row('map', { name: 'Карта', origin: 'user' }),
      row('making', { name: 'Новый', origin: 'draft' }),
    ],
    onChange,
  })
  const text = document.body.textContent ?? ''
  expect(text.indexOf('Черновики — ещё не сохранены')).toBeLessThan(
    text.indexOf('Ваши — во всех проектах'),
  )
  for (const [name, id] of [
    ['Карта', 'map'],
    ['Новый', 'making'],
  ] as const) {
    fireEvent.click(screen.getByText(name))
    fireEvent.click(screen.getByText('Изменить с ИИ'))
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ id }))
  }
  fireEvent.click(screen.getByText('Графики'))
  expect(screen.queryByText('Изменить с ИИ')).toBeNull()
})

test('a broken plugin says why and offers neither a switch nor an example', () => {
  show({
    plugins: [row('broken', { name: 'Сломанный', problem: 'Нет отрисовщика' })],
    example: () => <span>frame</span>,
  })
  fireEvent.click(screen.getByText('Сломанный'))
  expect(screen.queryByText('Рисовать блоки этого плагина')).toBeNull()
  expect(screen.queryByText('frame')).toBeNull()
})

test('an old machine without chat plugins says so and offers to try again', () => {
  const onRetry = vi.fn()
  show({ failed: true, onRetry })
  expect(screen.getByText('Не удалось прочитать плагины')).toBeTruthy()
  fireEvent.click(screen.getByText('Повторить'))
  expect(onRetry).toHaveBeenCalled()
})
