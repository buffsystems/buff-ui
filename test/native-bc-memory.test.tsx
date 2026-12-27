// @vitest-environment jsdom
// The agent's memory on the phone (#972: PR-05, PR-06): instructions and notes of the account
// and of a project, switched, written and removed; «Сохранено в память» in the chat with an undo.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet, type Install } from '../src/native/index.ts'
import { MemoryScreen, type MemoryScopeView } from '../src/native/screens/buffcode/index.ts'
import { TimelinePart } from '../src/native/screens/buffcode/timeline-parts.tsx'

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
const scope = (more: Partial<MemoryScopeView> = {}): MemoryScopeView => ({
  enabled: true,
  notes: [{ id: 'n1', text: 'Отвечать коротко', when: 'вчера' }],
  instructions: '',
  ...more,
})
const show = (props: Partial<Parameters<typeof MemoryScreen>[0]>) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <MemoryScreen
        install={install}
        status={install.status}
        enabled
        account={scope()}
        {...props}
      />
    </NativeProvider>,
  )

test('memory as a whole and each scope are switched; a project may take the account’s notes', () => {
  const onEnabled = vi.fn()
  const onScopeEnabled = vi.fn()
  const onUseAccount = vi.fn()
  show({
    project: scope({ notes: [] }),
    projectName: 'shop',
    useAccount: false,
    onEnabled,
    onScopeEnabled,
    onUseAccount,
  })
  fireEvent.click(screen.getByRole('checkbox', { name: 'Память включена' }))
  expect(onEnabled).toHaveBeenCalledWith(false)
  fireEvent.click(screen.getAllByRole('checkbox', { name: 'Давать заметки чатам' })[1]!)
  expect(onScopeEnabled).toHaveBeenCalledWith('project', false)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Использовать память аккаунта' }))
  expect(onUseAccount).toHaveBeenCalledWith(true)
  expect(screen.getByText('Память проекта «shop»')).toBeTruthy()
})

test('a note is added, changed and removed after a confirmation', () => {
  const onSaveNote = vi.fn()
  const onRemoveNote = vi.fn()
  show({ onSaveNote, onRemoveNote })
  fireEvent.click(screen.getByText('Добавить заметку'))
  fireEvent.change(screen.getByLabelText('Заметка'), { target: { value: ' Писать по-русски ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(onSaveNote).toHaveBeenLastCalledWith('account', 'Писать по-русски', undefined)
  fireEvent.click(screen.getByText('Отвечать коротко'))
  fireEvent.change(screen.getByLabelText('Заметка'), { target: { value: 'Отвечать подробно' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(onSaveNote).toHaveBeenLastCalledWith('account', 'Отвечать подробно', 'n1')
  fireEvent.click(screen.getByRole('button', { name: 'Удалить заметку' }))
  expect(onRemoveNote).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  expect(onRemoveNote).toHaveBeenCalledWith('account', 'n1')
})

test('the instructions are read in their row and written in a sheet; they may be emptied', () => {
  const onSaveInstructions = vi.fn()
  show({ account: scope({ instructions: 'Зови меня Аня' }), onSaveInstructions })
  fireEvent.click(screen.getByText('Зови меня Аня'))
  fireEvent.change(screen.getByLabelText('Текст инструкций'), { target: { value: '' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(onSaveInstructions).toHaveBeenCalledWith('account', '')
})

test('memory that cannot be read says so; «Сохранено в память» in a chat can be taken back', () => {
  const onRetry = vi.fn()
  show({ failed: true, onRetry })
  expect(screen.getByText('Память недоступна')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(onRetry).toHaveBeenCalledTimes(1)
  cleanup()
  const onForgetMemory = vi.fn()
  const item = {
    kind: 'memory',
    id: 'm:1',
    text: 'Аня любит чай',
    scope: 'account',
    status: 'saved',
  } as const
  const { rerender } = render(
    <NativeProvider icons={icons} locale="ru">
      <TimelinePart item={item} onForgetMemory={onForgetMemory} />
    </NativeProvider>,
  )
  expect(screen.getByText('Сохранено в память')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Удалить заметку: Аня любит чай' }))
  expect(onForgetMemory).toHaveBeenCalledWith('m:1')
  rerender(
    <NativeProvider icons={icons} locale="ru">
      <TimelinePart item={{ ...item, status: 'removed' }} onForgetMemory={onForgetMemory} />
    </NativeProvider>,
  )
  expect(screen.getByText('Убрано из памяти')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Удалить заметку/ })).toBeNull()
})

// #1292: a page has no message to wait for the internet — it says it updates by itself.
test('with no internet a page without a box says it updates once it is back', () => {
  show({ install: { ...install, cloud: true, noInternet: true } })
  expect(screen.getByText('Нет интернета — обновим, когда он появится')).toBeTruthy()
})
