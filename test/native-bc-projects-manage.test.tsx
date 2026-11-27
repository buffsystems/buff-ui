// @vitest-environment jsdom
// A cloud machine's projects are the person's to manage from the phone (#972: PR-01…PR-03).
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import {
  DeleteProjectSheet,
  ProjectActionsSheet,
  ProjectNameSheet,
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

test('a new project is named and created; a rename saves only a changed name', () => {
  const onSave = vi.fn()
  wrap(<ProjectNameSheet creating onSave={onSave} />)
  expect(screen.getByText(/папка для чатов об одном деле/)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Создать' }).getAttribute('aria-disabled')).toBe('true')
  fireEvent.change(screen.getByLabelText('Название проекта'), { target: { value: ' Магазин ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Создать' }))
  expect(onSave).toHaveBeenCalledWith('Магазин')
  cleanup()
  wrap(<ProjectNameSheet name="Магазин" onSave={onSave} />)
  expect(screen.getByRole('button', { name: 'Сохранить' }).getAttribute('aria-disabled')).toBe(
    'true',
  )
})

test('the project’s menu offers only what the host can do', () => {
  const onDelete = vi.fn()
  wrap(<ProjectActionsSheet name="Магазин" onDelete={onDelete} />)
  expect(screen.queryByText('Переименовать')).toBeNull()
  fireEvent.click(screen.getByText('Удалить проект…'))
  expect(onDelete).toHaveBeenCalledTimes(1)
})

test('deleting a project says the folder goes and asks what to do with its chats', () => {
  const onDeleteChats = vi.fn()
  const onConfirm = vi.fn()
  wrap(
    <DeleteProjectSheet
      name="Магазин"
      folder="projects/shop"
      chatsText="В проекте 3 чата. Что с ними сделать?"
      confirmLabel="Удалить проект"
      deleteChats={false}
      onDeleteChats={onDeleteChats}
      onConfirm={onConfirm}
    />,
  )
  expect(screen.getByText(/Папка projects\/shop и все файлы в ней будут удалены/)).toBeTruthy()
  fireEvent.click(screen.getByRole('radio', { name: 'Удалить чаты проекта' }))
  expect(onDeleteChats).toHaveBeenCalledWith(true)
  fireEvent.click(screen.getByRole('button', { name: 'Удалить проект' }))
  expect(onConfirm).toHaveBeenCalledTimes(1)
})
