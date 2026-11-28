// @vitest-environment jsdom
// The first web search of a chat on the phone (#1000): the machine may ask only whether to search —
// then «allow» is open and says who will search; when it asks which provider, the providers are picked.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { WebSearchDock } from '../src/native/screens/buffcode/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const show = (props: Parameters<typeof WebSearchDock>[0]) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <WebSearchDock {...props} />
    </NativeProvider>,
  )

test('asked only whether to search: «allow» is open and names who will search', () => {
  const onEnable = vi.fn()
  show({ request: { providers: [], via: 'Exa, Parallel' }, onEnable })
  expect(screen.getByText('Поиск через Exa, Parallel')).toBeTruthy()
  expect(screen.queryByText('Провайдеров поиска нет')).toBeNull()
  fireEvent.click(screen.getByText('Разрешить поиск'))
  expect(onEnable).toHaveBeenCalledWith('any')
})

test('no provider at all: says so and «allow» stays shut', () => {
  const onEnable = vi.fn()
  show({ request: { providers: [] }, onEnable })
  expect(screen.getByText('Провайдеров поиска нет')).toBeTruthy()
  fireEvent.click(screen.getByText('Разрешить поиск'))
  expect(onEnable).not.toHaveBeenCalled()
})
