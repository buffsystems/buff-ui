// @vitest-environment jsdom
// «Больше не спрашивать» на телефоне и в вебе (#1157): под ответами вопроса о длинном чате — два
// взаимоисключающих флажка; выбранный уходит вместе с ответом.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { LongChatDock } from '../src/native/screens/buffcode/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const question = {
  text: 'Этот разговор длинный.',
  options: [
    { value: 'compress', label: 'Сократить и продолжить' },
    { value: 'continue', label: 'Продолжить как есть' },
  ],
}

const mount = () => {
  const onReply = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <LongChatDock question={question} onReply={onReply} />
    </NativeProvider>,
  )
  return onReply
}

test('without a tick the answer is sent for this time only', () => {
  const onReply = mount()
  fireEvent.click(screen.getByText('Продолжить как есть'))
  fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
  expect(onReply).toHaveBeenCalledWith('continue', 'once')
})

test('the two ticks are one choice, and «everywhere» says where to undo it', () => {
  const onReply = mount()
  const here = screen.getByRole('checkbox', { name: 'Больше не спрашивать в этом чате' })
  const always = screen.getByRole('checkbox', { name: 'Больше не спрашивать' })
  fireEvent.click(here)
  fireEvent.click(always)
  expect(here.getAttribute('aria-checked')).toBe('false')
  expect(always.getAttribute('aria-checked')).toBe('true')
  expect(screen.getByText(/Настройки → Экспериментальное/)).toBeTruthy()
  fireEvent.click(here)
  expect(screen.queryByText(/Настройки → Экспериментальное/)).toBeNull()
  fireEvent.click(screen.getByText('Сократить и продолжить'))
  fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
  expect(onReply).toHaveBeenCalledWith('compress', 'chat')
})
