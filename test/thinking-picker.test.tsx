// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThinkingPicker } from '../src/react/index.ts'

afterEach(cleanup)

const levels = [
  { id: 'low', name: 'Короткие', hint: 'Отвечает быстрее' },
  { id: 'medium', name: 'Обычные' },
  { id: 'high', name: 'Глубокие', hint: 'Дольше думает над трудным' },
]

function Harness({ onChange }: { onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('medium')
  return (
    <ThinkingPicker
      label="Размышления"
      levels={levels}
      value={value}
      onChange={(id) => {
        setValue(id)
        onChange(id)
      }}
      open={open}
      onOpenChange={setOpen}
    />
  )
}

describe('ThinkingPicker', () => {
  test('the chip names the control and the chosen level', () => {
    render(<Harness onChange={() => {}} />)
    const chip = screen.getByRole('button', { name: 'Размышления: Обычные' })
    expect(chip.textContent).toBe('Обычные')
  })

  test('opens the levels and picks one', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Размышления: Обычные' }))
    const group = screen.getByRole('radiogroup', { name: 'Размышления' })
    expect(group.textContent).toMatch(/Короткие/)
    await user.click(screen.getByRole('radio', { name: /Глубокие/ }))
    expect(onChange).toHaveBeenCalledWith('high')
    expect(screen.getByRole('button', { name: 'Размышления: Глубокие' })).toBeTruthy()
  })

  test('with no level chosen the chip says its own name', () => {
    render(
      <ThinkingPicker
        label="Размышления"
        levels={levels}
        onChange={() => {}}
        open={false}
        onOpenChange={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Размышления' }).textContent).toBe('Размышления')
  })
})
