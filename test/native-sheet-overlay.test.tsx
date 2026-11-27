// @vitest-environment jsdom
// A sheet for a person who does not see it (#972: AX-01, R1-07, R7-01, R8-03): the focus goes
// back to the control that opened it; Android's «back» closes it.
import { afterEach, expect, test, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { BackHandler } from 'react-native'
import { Button, ICON_NAMES, NativeProvider, Sheet, type IconSet } from '../src/native/index.ts'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

function Page() {
  const [open, setOpen] = useState(false)
  return (
    <NativeProvider icons={icons} locale="ru">
      <Button onPress={() => setOpen(true)}>Первая</Button>
      <Button onPress={() => setOpen(true)}>Открыть</Button>
      {open && (
        <Sheet title="Лист" onClose={() => setOpen(false)}>
          <Button onPress={() => setOpen(false)}>Готово</Button>
        </Sheet>
      )}
    </NativeProvider>
  )
}

test('closing a sheet returns the focus to the control that opened it, not to the page’s top', () => {
  render(<Page />)
  const opener = screen.getByRole('button', { name: 'Открыть' })
  fireEvent.click(opener)
  expect(screen.getByText('Лист')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  expect(screen.queryByText('Лист')).toBeNull()
  expect(document.activeElement).toBe(opener)
})

test('Android «back» closes the sheet and is taken, so the screen under it stays', () => {
  let back: (() => boolean | null | undefined) | undefined
  vi.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    back = handler as () => boolean | null | undefined
    return { remove: () => (back = undefined) }
  })
  render(<Page />)
  fireEvent.click(screen.getByRole('button', { name: 'Открыть' }))
  let taken: boolean | null | undefined
  act(() => void (taken = back?.()))
  expect(taken).toBe(true)
  expect(screen.queryByText('Лист')).toBeNull()
  expect(back).toBeUndefined()
})

// Found on a phone (#972): a menu's row opens a confirmation in the menu's place. The row is gone
// with the menu — the confirmation returns the focus to what opened the menu.
test('a sheet opened from another sheet returns the focus to the first one’s opener', () => {
  function Chain() {
    const [step, setStep] = useState<'menu' | 'confirm' | null>(null)
    return (
      <NativeProvider icons={icons} locale="ru">
        <Button onPress={() => setStep('menu')}>Ещё</Button>
        {step === 'menu' && (
          <Sheet title="Действия" onClose={() => setStep(null)}>
            <Button onPress={() => setStep('confirm')}>Удалить</Button>
          </Sheet>
        )}
        {step === 'confirm' && (
          <Sheet title="Удалить чат?" onClose={() => setStep(null)}>
            <Button onPress={() => setStep(null)}>Да</Button>
          </Sheet>
        )}
      </NativeProvider>
    )
  }
  render(<Chain />)
  const opener = screen.getByRole('button', { name: 'Ещё' })
  fireEvent.click(opener)
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  expect(screen.getByText('Удалить чат?')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Да' }))
  expect(document.activeElement).toBe(opener)
})

// Found on a phone (#972): a row opened the sheet that deleted that very row.
test('a sheet whose opener is gone by the time it closes returns the focus nowhere', () => {
  function Page() {
    const [rows, setRows] = useState(['wiki'])
    const [open, setOpen] = useState(false)
    return (
      <NativeProvider icons={icons} locale="ru">
        {rows.map((row) => (
          <Button key={row} onPress={() => setOpen(true)}>
            {row}
          </Button>
        ))}
        {open && (
          <Sheet title="Подключение" onClose={() => setOpen(false)}>
            <Button onPress={() => (setRows([]), setOpen(false))}>Удалить</Button>
          </Sheet>
        )}
      </NativeProvider>
    )
  }
  render(<Page />)
  const row = screen.getByRole('button', { name: 'wiki' })
  const focus = vi.spyOn(row, 'focus')
  fireEvent.click(row)
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  expect(screen.queryByText('Подключение')).toBeNull()
  expect(focus).not.toHaveBeenCalled()
})
