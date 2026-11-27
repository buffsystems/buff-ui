// @vitest-environment jsdom
// #972 (C1-26): a sheet that holds text not saved yet asks before it closes — by «✕», by the
// scrim or by «back» alike — instead of dropping what was typed.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { AccessibilityInfo, Animated, Platform } from 'react-native'
import {
  Button,
  ICON_NAMES,
  NativeProvider,
  Sheet,
  Text,
  type IconSet,
} from '../src/native/index.ts'
import { pullCloses, useSheetMotion } from '../src/native/Sheet.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const show = (unsaved: boolean, onClose: () => void) =>
  render(
    <NativeProvider icons={icons} locale="ru">
      <Sheet
        title="Инструкции"
        unsaved={unsaved}
        onClose={onClose}
        footer={<Button>Сохранить</Button>}
      >
        <Text>текст</Text>
      </Sheet>
    </NativeProvider>,
  )

test('nothing typed — the sheet closes at once', () => {
  const onClose = vi.fn()
  show(false, onClose)
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('with unsaved text every way out asks, and «Сохранить» stays in reach', () => {
  const onClose = vi.fn()
  show(true, onClose)
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  expect(onClose).not.toHaveBeenCalled()
  expect(screen.getByText('Изменения не сохранены.')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Сохранить' })).toBeTruthy()
  // Asked once, the next press on «✕» does not slip through (C2-06).
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  expect(onClose).not.toHaveBeenCalled()
})

test('«не сохранять» closes; once saved, the question goes', () => {
  const onClose = vi.fn()
  const { rerender } = show(true, onClose)
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  rerender(
    <NativeProvider icons={icons} locale="ru">
      <Sheet title="Инструкции" onClose={onClose}>
        <Text>текст</Text>
      </Sheet>
    </NativeProvider>,
  )
  expect(screen.queryByText('Изменения не сохранены.')).toBeNull()
  cleanup()
  show(true, onClose)
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  fireEvent.click(screen.getByRole('button', { name: 'Не сохранять' }))
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('the question stands over the sheet’s own actions', () => {
  show(true, vi.fn())
  expect(screen.queryByText('Изменения не сохранены.')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  const question = screen.getByText('Изменения не сохранены.')
  const save = screen.getByRole('button', { name: 'Сохранить' })
  expect(question.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

// C3-12: where there is no live region (iOS) the question is said aloud.
test('on iOS the question is announced', () => {
  const was = Platform.OS
  const say = vi.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {})
  Platform.OS = 'ios'
  try {
    show(true, vi.fn())
    expect(say).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
    expect(say).toHaveBeenCalledWith('Изменения не сохранены.')
  } finally {
    Platform.OS = was
    say.mockRestore()
  }
})

// C3-01, C4-08: a pull that does not close the sheet — it only asked, or another responder took
// the gesture over — ends with the sheet back up.
test('a pull closes when far or fast enough', () => {
  expect(pullCloses(97, 0)).toBe(true)
  expect(pullCloses(10, 1.2)).toBe(true)
  expect(pullCloses(40, 0.3)).toBe(false)
})

test('a pull that is taken over springs the sheet back', () => {
  const spring = vi.spyOn(Animated, 'spring')
  const motion = renderHook(() => useSheetMotion(vi.fn()))
  const handle = motion.result.current.handle as {
    onResponderTerminate?: (e: unknown) => void
  }
  handle.onResponderTerminate?.({ nativeEvent: {}, touchHistory: { touchBank: [] } })
  expect(spring).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 0 }))
  spring.mockRestore()
})
