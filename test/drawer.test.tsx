// @vitest-environment jsdom
import { useRef, useState, type HTMLAttributes } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Drawer, DrawerBody, DrawerFooter } from '../src/react/index.ts'

afterEach(cleanup)

describe('Drawer', () => {
  test('a bottom sheet is a named modal dialog with a grip; Escape closes it', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(
      <Drawer open onOpenChange={onOpenChange} title="Вкладки">
        <DrawerBody>
          <button type="button">screen.tsx</button>
        </DrawerBody>
      </Drawer>,
    )
    const sheet = screen.getByRole('dialog', { name: 'Вкладки' })
    expect(sheet.className).toBe('ui-drawer ui-drawer--bottom')
    expect(sheet.firstElementChild?.className).toBe('ui-drawer__handle')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'screen.tsx' }))
    await user.keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  // R6-01: what a sheet's action does to the focus must come after the sheet has closed and put
  // its focus back, or that takes it away again (a rename field left unfocused).
  test('onClosed runs once the sheet has closed: the focus it places stays', async () => {
    const user = userEvent.setup()
    const onClosed = vi.fn(() => screen.getByRole('textbox', { name: 'Название' }).focus())
    function Sheet() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Открыть
          </button>
          <input aria-label="Название" />
          <Drawer open={open} onOpenChange={setOpen} title="Действия" onClosed={onClosed}>
            <DrawerBody>
              <button type="button" onClick={() => setOpen(false)}>
                Переименовать
              </button>
            </DrawerBody>
          </Drawer>
        </>
      )
    }
    render(<Sheet />)
    await user.click(screen.getByRole('button', { name: 'Открыть' }))
    expect(onClosed).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Переименовать' }))
    await new Promise((done) => setTimeout(done, 20))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onClosed).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Название' }))
  })

  // R8: a sheet opened by a button that is not its Radix trigger hands the focus back to it once,
  // on closing — an Escape, the scrim or an action alike.
  test('returnFocus gets the focus back when the sheet closes', async () => {
    const user = userEvent.setup()
    function Sheet() {
      const [open, setOpen] = useState(false)
      const opener = useRef<HTMLButtonElement>(null)
      return (
        <>
          <button ref={opener} type="button" onClick={() => setOpen(true)}>
            Действия
          </button>
          <button type="button">Другое</button>
          <Drawer open={open} onOpenChange={setOpen} title="Действия" returnFocus={opener}>
            <DrawerBody>
              <button type="button" onClick={() => setOpen(false)}>
                Закрепить
              </button>
            </DrawerBody>
          </Drawer>
        </>
      )
    }
    render(<Sheet />)
    const opener = screen.getByRole('button', { name: 'Действия' })
    // A tap does not always focus the button (iOS): the sheet is opened without it.
    opener.blur()
    await user.click(opener)
    ;(document.activeElement as HTMLElement).blur()
    await user.click(screen.getByRole('button', { name: 'Закрепить' }))
    await new Promise((done) => setTimeout(done, 20))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
    await user.click(opener)
    await user.keyboard('{Escape}')
    await new Promise((done) => setTimeout(done, 20))
    expect(document.activeElement).toBe(opener)
  })

  test('a side panel takes its side and width, a description and a footer', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(
      <Drawer
        open
        onOpenChange={onOpenChange}
        side="right"
        size="lg"
        title="Инспектор"
        description="Вызов инструмента"
      >
        <DrawerBody>тело</DrawerBody>
        <DrawerFooter>
          <button type="button">Готово</button>
        </DrawerFooter>
      </Drawer>,
    )
    const panel = screen.getByRole('dialog', { name: 'Инспектор' })
    expect(panel.className).toBe('ui-drawer ui-drawer--right ui-drawer--lg')
    expect(panel.querySelector('.ui-drawer__handle')).toBeNull()
    expect(panel.getAttribute('aria-describedby')).toBe(screen.getByText('Вызов инструмента').id)
    expect(screen.getByText('Готово').parentElement?.className).toBe('ui-drawer__footer')
    await user.click(screen.getByRole('button', { name: 'Закрыть' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  test('hideClose drops the × and the header room kept for it', () => {
    render(<Drawer open onOpenChange={() => {}} hideClose title="Сессии" />)
    expect(screen.queryByRole('button', { name: 'Закрыть' })).toBeNull()
    expect(document.querySelector('.ui-drawer__header')?.className).toBe('ui-drawer__header')
  })

  test('hideTitle keeps the name for screen readers; slots take extra attributes', () => {
    render(
      <Drawer
        open
        onOpenChange={() => {}}
        hideTitle
        title="Вкладки"
        overlayProps={{ 'data-slot': 'drawer-overlay' } as HTMLAttributes<HTMLDivElement>}
        contentProps={{ 'data-slot': 'drawer-content' } as HTMLAttributes<HTMLDivElement>}
        handleProps={{ 'data-slot': 'drawer-handle' } as HTMLAttributes<HTMLDivElement>}
      />,
    )
    const sheet = screen.getByRole('dialog', { name: 'Вкладки' })
    expect(sheet.dataset.slot).toBe('drawer-content')
    expect(sheet.className).toBe('ui-drawer ui-drawer--bottom')
    expect(document.querySelector('[data-slot="drawer-overlay"]')?.className).toBe(
      'ui-drawer-overlay',
    )
    expect(sheet.querySelector('[data-slot="drawer-handle"]')?.className).toBe('ui-drawer__handle')
    expect(sheet.querySelector('.ui-drawer__header')?.className).toContain('ui-sr-only')
  })
})

// #969 R4-03: renaming a chat in the tablet's sidebar overlay — Escape ends the rename only.
describe('Drawer Escape', () => {
  test('Escape in an inline editor cancels the edit and leaves the drawer open', async () => {
    const { InlineInput } = await import('../src/react/index.ts')
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onCancel = vi.fn()
    render(
      <Drawer open onOpenChange={onOpenChange} side="left" title="Чаты">
        <DrawerBody>
          <InlineInput aria-label="Название чата" defaultValue="Курс валют" onCancel={onCancel} />
          <button type="button">Новый чат</button>
        </DrawerBody>
      </Drawer>,
    )
    screen.getByRole('textbox', { name: 'Название чата' }).focus()
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onOpenChange).not.toHaveBeenCalled()
    screen.getByRole('button', { name: 'Новый чат' }).focus()
    await user.keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
