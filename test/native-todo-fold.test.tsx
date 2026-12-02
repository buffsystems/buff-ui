// @vitest-environment jsdom
// The phone's to-do card folds (#1055), as the web's and the window's do (#1043): its line is a
// button, the list is open at first, a tap folds it and the next one opens it again.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { TodoCard } from '../src/native/screens/buffcode/tool-parts.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

test('open at first; a tap on the line folds the list, the next one opens it', () => {
  render(
    <NativeProvider icons={icons} locale="ru">
      <TodoCard
        items={[
          { content: 'Собрать данные', status: 'completed' },
          { content: 'Написать отчёт', status: 'in_progress' },
          { content: 'Проверить ссылки', status: 'pending' },
        ]}
      />
    </NativeProvider>,
  )
  const head = screen.getByRole('button', { name: /^Дела: / })
  expect(screen.getByText('Проверить ссылки')).toBeTruthy()
  fireEvent.click(head)
  expect(screen.queryByText('Проверить ссылки')).toBeNull()
  // The line still says where the work is.
  expect(head.textContent).toContain('Написать отчёт')
  fireEvent.click(head)
  expect(screen.getByText('Проверить ссылки')).toBeTruthy()
})
