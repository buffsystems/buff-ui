// @vitest-environment jsdom
// Making a project as easily as the market's leaders do (#999): «+ Новый проект» and «Открыть
// папку» stand over the project picker, even while it is empty; an existing folder is walked to.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import {
  FolderSheet,
  PickerSheet,
  SessionActionsSheet,
} from '../src/native/screens/buffcode/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (node: React.ReactNode) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      {node}
    </NativeProvider>,
  )

test('the picker offers its actions over the list, even with no project yet', () => {
  const onAction = vi.fn()
  const onSelect = vi.fn()
  wrap(
    <PickerSheet
      title="Выберите проект"
      icon="folderGit"
      items={[]}
      emptyTitle="Проектов нет"
      emptyText="—"
      actions={[
        { id: 'new', title: 'Новый проект', icon: 'plus' },
        { id: 'open', title: 'Открыть папку', icon: 'folderOpen' },
      ]}
      onAction={onAction}
      onSelect={onSelect}
    />,
  )
  expect(screen.getByText('Проектов нет')).toBeTruthy()
  fireEvent.click(screen.getByText('Новый проект'))
  fireEvent.click(screen.getByText('Открыть папку'))
  expect(onAction.mock.calls).toEqual([['new'], ['open']])
  expect(onSelect).not.toHaveBeenCalled()
})

test('a folder is walked to and taken; the home itself cannot be taken', () => {
  const onOpen = vi.fn()
  const onUp = vi.fn()
  const onChoose = vi.fn()
  const { rerender } = wrap(
    <FolderSheet
      path=""
      folders={['notes', 'work']}
      onOpen={onOpen}
      onUp={onUp}
      onChoose={onChoose}
    />,
  )
  expect(screen.getByText('Домашняя папка')).toBeTruthy()
  expect(screen.queryByText('На уровень выше')).toBeNull()
  fireEvent.click(screen.getByText('Выберите папку'))
  expect(onChoose).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('work'))
  expect(onOpen).toHaveBeenCalledWith('work')
  rerender(
    <NativeProvider icons={icons} locale="ru">
      <FolderSheet path="work/shop" folders={[]} onOpen={onOpen} onUp={onUp} onChoose={onChoose} />
    </NativeProvider>,
  )
  expect(screen.getByText('~/work/shop')).toBeTruthy()
  fireEvent.click(screen.getByText('На уровень выше'))
  expect(onUp).toHaveBeenCalled()
  fireEvent.click(screen.getByText('Открыть «shop» как проект'))
  expect(onChoose).toHaveBeenCalled()
})

test('a chat is moved to a project from its menu', () => {
  const onMove = vi.fn()
  wrap(
    <SessionActionsSheet
      session={{ id: 's', title: 'Черновик', updated: 1 } as never}
      onMove={onMove}
    />,
  )
  fireEvent.click(screen.getByText('Перенести в проект'))
  expect(onMove).toHaveBeenCalled()
})
