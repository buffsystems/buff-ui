// @vitest-environment jsdom
// #1066: the pages the one menu leads to on the phone — «Результаты», the computer's settings,
// and the cloud's «Файлы» as a page of the menu.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ICON_NAMES,
  MachineSettingsScreen,
  NativeProvider,
  ProjectFilesScreen,
  ResultsScreen,
  type IconSet,
  type Install,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)
const online = { kind: 'online' } as const
const cloud: Install = {
  id: 'c',
  kind: 'machine',
  name: 'Облако Buff',
  status: online,
  attention: 0,
  cloud: true,
}

test('a result opens its file and leads to its chat; a deleted one says so and does not open', () => {
  const did: string[] = []
  render(
    wrap(
      <ResultsScreen
        install={cloud}
        status={online}
        items={[
          { id: 'a', name: 'menu.png', meta: 'PNG · 312 КБ · 30 нояб.', chat: 'Меню на осень' },
          { id: 'b', name: 'old.md', meta: 'MD · 2 КБ · 1 нояб.', chat: 'Отчёт', missing: true },
        ]}
        more
        onOpen={(item) => did.push(`open:${item.id}`)}
        onChat={(item) => did.push(`chat:${item.id}`)}
        onMore={() => did.push('more')}
      />,
    ),
  )
  fireEvent.click(screen.getByText('menu.png'))
  fireEvent.click(screen.getByText('Из чата «Меню на осень»'))
  fireEvent.click(screen.getByText('old.md'))
  fireEvent.click(screen.getByText('Показать ещё'))
  expect(screen.getByText('Файл удалён · MD · 2 КБ · 1 нояб.')).toBeTruthy()
  expect(did).toEqual(['open:a', 'chat:a', 'more'])
})

test('no results yet, and a list that did not come', () => {
  const view = render(wrap(<ResultsScreen install={cloud} status={online} items={[]} />))
  expect(screen.getByText(/Здесь появятся файлы/)).toBeTruthy()
  let again = 0
  view.rerender(
    wrap(
      <ResultsScreen install={cloud} status={online} items={[]} failed onRetry={() => again++} />,
    ),
  )
  fireEvent.click(screen.getByText('Повторить'))
  expect(again).toBe(1)
})

test('the settings of the menu hold the machine’s pages and the way to the app’s settings', () => {
  const did: string[] = []
  render(
    wrap(
      <MachineSettingsScreen
        install={cloud}
        status={online}
        pages={['memory', 'connections', 'plugins', 'import', 'setup']}
        onOpen={(page) => did.push(page)}
        onApp={() => did.push('app')}
        onSuggest={() => did.push('suggest')}
      />,
    ),
  )
  for (const name of ['Память', 'Подключения', 'Плагины чатов', 'Импорт чатов', 'Самонастройка'])
    fireEvent.click(screen.getByText(name))
  fireEvent.click(screen.getByText('Настройки приложения'))
  fireEvent.click(screen.getByText('Отзыв или предложение'))
  expect(did).toEqual(['memory', 'connections', 'plugins', 'import', 'setup', 'app', 'suggest'])
})

test('the files as a page of the menu: its own name, the hamburger, no project line', () => {
  let menu = 0
  render(
    wrap(
      <ProjectFilesScreen
        install={cloud}
        status={online}
        project=""
        folder=""
        title="Файлы"
        entries={[{ name: 'reports', kind: 'dir' }]}
        onMenu={() => menu++}
      />,
    ),
  )
  expect(screen.getByText('Файлы')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Открыть меню' }))
  expect(menu).toBe(1)
})
