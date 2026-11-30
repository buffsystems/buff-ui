// @vitest-environment jsdom
// A cloud machine's projects are the person's to manage from the phone (#972: PR-01…PR-03);
// made and described like the market's leaders do (#1008).
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import {
  DeleteProjectSheet,
  InstructionsSheet,
  ProjectActionsSheet,
  ProjectFormSheet,
  projectFormChanges,
  ProjectRow,
  ProjectsScreen,
  SessionsScreen,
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

test('a new project takes a name, a description, instructions and a colour', () => {
  const onSave = vi.fn()
  wrap(<ProjectFormSheet creating onSave={onSave} />)
  expect(screen.getByText(/папка для чатов об одном деле/)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Создать' }).getAttribute('aria-disabled')).toBe('true')
  fireEvent.change(screen.getByLabelText('Над чем вы работаете?'), {
    target: { value: ' Магазин ' },
  })
  fireEvent.change(screen.getByLabelText('Чего вы хотите достичь?'), {
    target: { value: 'Запустить продажи к весне ' },
  })
  fireEvent.change(screen.getByLabelText('Инструкции'), { target: { value: 'Пиши кратко' } })
  fireEvent.click(screen.getByRole('radio', { name: 'Синий' }))
  fireEvent.click(screen.getByRole('button', { name: 'Создать' }))
  expect(onSave).toHaveBeenCalledWith({
    name: 'Магазин',
    description: 'Запустить продажи к весне',
    instructions: 'Пиши кратко',
    color: 'blue',
  })
})

test('a new project waits for a starting machine: filled, «Создать» comes once it answers', () => {
  wrap(<ProjectFormSheet creating waiting />)
  fireEvent.change(screen.getByLabelText('Над чем вы работаете?'), { target: { value: 'Шоп' } })
  expect(
    screen.getByRole('button', { name: 'Машина запускается…' }).getAttribute('aria-disabled'),
  ).toBe('true')
})

test('«Изменить сведения» has no instructions box and saves only a change', () => {
  const onSave = vi.fn()
  wrap(
    <ProjectFormSheet
      initial={{ name: 'Магазин', description: 'Продажи', color: 'green' }}
      onSave={onSave}
    />,
  )
  expect(screen.getByText('Изменить сведения')).toBeTruthy()
  expect(screen.queryByLabelText('Инструкции')).toBeNull()
  const save = () => screen.getByRole('button', { name: 'Сохранить' })
  expect(save().getAttribute('aria-disabled')).toBe('true')
  expect(screen.getByRole('radio', { name: 'Зелёный' }).getAttribute('aria-checked')).toBe('true')
  fireEvent.change(screen.getByLabelText('Чего вы хотите достичь?'), { target: { value: '' } })
  fireEvent.click(save())
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Магазин', description: '' }))
})

test('project.update is asked only for what changed; an emptied description clears it', () => {
  const was = { name: 'Магазин', description: 'Продажи', color: 'green' as const }
  expect(projectFormChanges(was, was)).toEqual({})
  expect(projectFormChanges(was, { ...was, name: '  ' })).toEqual({})
  expect(projectFormChanges(was, { ...was, name: ' Лавка ', description: '' })).toEqual({
    name: 'Лавка',
    description: '',
  })
  expect(projectFormChanges(was, { ...was, color: 'red' })).toEqual({ color: 'red' })
})

test('the instructions sheet saves the text whole, only once it changed', () => {
  const onSave = vi.fn()
  wrap(
    <InstructionsSheet
      title="Инструкции"
      text="Пиши кратко"
      placeholder="Укажите, как вести себя"
      label="Инструкции проекта"
      onSave={onSave}
    />,
  )
  const save = () => screen.getByRole('button', { name: 'Сохранить' })
  expect(save().getAttribute('aria-disabled')).toBe('true')
  fireEvent.change(screen.getByLabelText('Инструкции проекта'), { target: { value: '' } })
  fireEvent.click(save())
  expect(onSave).toHaveBeenCalledWith('')
})

test('the project’s menu offers only what the host can do', () => {
  const onDelete = vi.fn()
  const onDetails = vi.fn()
  wrap(<ProjectActionsSheet name="Магазин" onDetails={onDetails} onDelete={onDelete} />)
  expect(screen.queryByText('Инструкции…')).toBeNull()
  fireEvent.click(screen.getByText('Изменить сведения…'))
  expect(onDetails).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByText('Удалить проект…'))
  expect(onDelete).toHaveBeenCalledTimes(1)
})

const project = {
  id: 'p',
  name: 'Магазин',
  path: '/w/shop',
  sessions: 0,
  description: 'Запустить продажи к весне',
}
const machine = {
  id: 'm',
  name: 'Ноутбук',
  kind: 'machine' as const,
  status: { kind: 'online' as const },
  attention: 0,
}

test('a project’s page: what it is about opens its details; instructions are offered', () => {
  const onDetails = vi.fn()
  const onInstructions = vi.fn()
  wrap(
    <SessionsScreen
      install={machine}
      status={{ kind: 'online' }}
      project={project}
      sessions={[]}
      instructions=""
      onDetails={onDetails}
      onInstructions={onInstructions}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: /Запустить продажи к весне/ }))
  expect(onDetails).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'Добавить инструкции' }))
  expect(onInstructions).toHaveBeenCalledTimes(1)
  // No chat yet: said so, with no search over nothing.
  expect(screen.getByText('Чатов пока нет')).toBeTruthy()
  expect(screen.queryByPlaceholderText(/Поиск/)).toBeNull()
})

test('a project with no description asks for one; unknown instructions get no row', () => {
  wrap(
    <SessionsScreen
      install={machine}
      status={{ kind: 'online' }}
      project={{ ...project, description: undefined }}
      sessions={[]}
      onDetails={() => undefined}
      onInstructions={() => undefined}
    />,
  )
  expect(screen.getByText('Добавить пояснение')).toBeTruthy()
  expect(screen.queryByText('Добавить инструкции')).toBeNull()
})

test('a projects row says what the project is about, the counts under it', () => {
  wrap(<ProjectRow project={{ ...project, sessions: 2, lastActive: 'вчера' }} />)
  expect(screen.getByText('Запустить продажи к весне')).toBeTruthy()
  expect(screen.getByText('чатов: 2 · вчера')).toBeTruthy()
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

test('a cloud machine still starting: its projects are on the way, a new one can be begun', () => {
  const onNewProject = vi.fn()
  wrap(
    <ProjectsScreen
      install={{ ...machine, cloud: true, status: { kind: 'connecting' } }}
      status={{ kind: 'connecting' }}
      projects={[]}
      onNewProject={onNewProject}
    />,
  )
  expect(screen.getByText('Машина запускается…')).toBeTruthy()
  for (const button of screen.getAllByRole('button', { name: 'Новый проект' }))
    fireEvent.click(button)
  expect(onNewProject).toHaveBeenCalledTimes(2)
})

test('a project’s page has its «…» in the top bar', () => {
  const onProjectMore = vi.fn()
  wrap(
    <SessionsScreen
      install={machine}
      status={{ kind: 'online' }}
      project={project}
      sessions={[]}
      onProjectMore={onProjectMore}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ещё' }))
  expect(onProjectMore).toHaveBeenCalledOnce()
})
