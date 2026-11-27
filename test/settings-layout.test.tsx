// @vitest-environment jsdom
// Settings (#969): focus follows the open section, and an inline editor keeps its own Escape.
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsLayout } from '../src/react/index.ts'

afterEach(cleanup)

const SECTIONS = [
  { id: 'look', label: 'Оформление' },
  { id: 'memory', label: 'Память' },
  { id: 'about', label: 'О приложении' },
]

const frame = () => act(() => new Promise<void>((done) => requestAnimationFrame(() => done())))

function Settings({
  mode,
  current,
  onOpenChange = () => {},
  children,
}: {
  mode: 'dialog' | 'dialog-tabs' | 'page'
  current: string | null
  onOpenChange?: (open: boolean) => void
  children?: React.ReactNode
}) {
  const [shown, setShown] = useState(current)
  return (
    <SettingsLayout
      mode={mode}
      open
      onOpenChange={onOpenChange}
      title="Настройки"
      sections={SECTIONS}
      current={current === shown ? shown : current}
      onSelect={setShown}
    >
      {children ?? <p>section</p>}
    </SettingsLayout>
  )
}

describe('SettingsLayout focus', () => {
  test('a dialog focuses the open section, also when the caller changes it after opening', async () => {
    const view = render(<Settings mode="dialog" current="look" />)
    await frame()
    expect(document.activeElement?.textContent).toBe('Оформление')
    view.rerender(<Settings mode="dialog" current="memory" />)
    await frame()
    expect(document.activeElement?.textContent).toBe('Память')
    expect(document.activeElement?.getAttribute('aria-current')).toBe('page')
  })

  test('tabs: the focused tab is the selected tab', async () => {
    const view = render(<Settings mode="dialog-tabs" current="look" />)
    await frame()
    view.rerender(<Settings mode="dialog-tabs" current="memory" />)
    await frame()
    expect(document.activeElement?.getAttribute('role')).toBe('tab')
    expect(document.activeElement?.getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement?.textContent).toBe('Память')
  })

  test('focus the person put inside the section stays there', async () => {
    const view = render(
      <Settings mode="dialog" current="look">
        <input aria-label="поле" />
      </Settings>,
    )
    await frame()
    screen.getByLabelText('поле').focus()
    view.rerender(
      <Settings mode="dialog" current="look">
        <input aria-label="поле" />
      </Settings>,
    )
    await frame()
    expect(document.activeElement).toBe(screen.getByLabelText('поле'))
  })

  test('a page puts focus on its way back, and back on the list on the row just left', async () => {
    const view = render(<Settings mode="page" current="memory" />)
    await frame()
    expect(document.activeElement?.tagName).toBe('BUTTON')
    expect(document.activeElement?.closest('.ui-top-bar')).not.toBeNull()
    view.rerender(<Settings mode="page" current={null} />)
    await frame()
    expect(document.activeElement?.textContent).toContain('Память')
  })
})

describe('Dialog Escape', () => {
  test('Escape in a field marked data-own-escape is the field’s, not the dialog’s', async () => {
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Settings mode="dialog" current="look" onOpenChange={onOpenChange}>
        <textarea aria-label="заметка" data-own-escape />
        <input aria-label="другое" />
      </Settings>,
    )
    await frame()
    screen.getByLabelText('заметка').focus()
    await user.keyboard('{Escape}')
    expect(onOpenChange).not.toHaveBeenCalled()
    screen.getByLabelText('другое').focus()
    await user.keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
