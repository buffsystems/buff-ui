// @vitest-environment jsdom
// The app shell picks its parts by the layout mode (#969), and the one-time code field fills
// from a paste.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { AppShell, layoutMode, OtpInput, PasswordInput, Field } from '../src/react/index.ts'
import './jsdom-shims.ts'

afterEach(cleanup)

const shell = (width: number, pointer: 'fine' | 'coarse', open: boolean, panelOpen = false) =>
  render(
    <AppShell
      mode={layoutMode(width, pointer)}
      sidebar={<div>the sidebar</div>}
      rail={<div>the rail</div>}
      sidebarOpen={open}
      onSidebarOpenChange={() => {}}
      sidebarLabel="Sidebar"
      sidebarResizeLabel="Sidebar width"
      panel={<div>the panel</div>}
      panelOpen={panelOpen}
      panelLabel="Files"
      topBar={<div>the bar</div>}
    >
      the chat
    </AppShell>,
  )

test('a desktop docks the sidebar, or shows the rail when collapsed; no top bar', () => {
  shell(1440, 'fine', true)
  expect(screen.getByText('the sidebar')).toBeTruthy()
  expect(screen.queryByText('the rail')).toBeNull()
  expect(screen.queryByText('the bar')).toBeNull()
  expect(screen.getByRole('main').textContent).toBe('the chat')
  cleanup()
  shell(1440, 'fine', false)
  expect(screen.getByText('the rail')).toBeTruthy()
  expect(screen.queryByText('the sidebar')).toBeNull()
})

test('a tablet rests on the rail and opens the sidebar as a modal layer', () => {
  shell(820, 'coarse', true)
  expect(screen.getByText('the rail')).toBeTruthy()
  expect(screen.getByRole('dialog', { name: 'Sidebar' }).textContent).toContain('the sidebar')
})

test('a phone has a top bar and no rail; its panel replaces the chat and the bar', () => {
  shell(390, 'coarse', false)
  expect(screen.getByText('the bar')).toBeTruthy()
  expect(screen.queryByText('the rail')).toBeNull()
  cleanup()
  shell(390, 'coarse', false, true)
  expect(screen.getByText('the panel')).toBeTruthy()
  expect(screen.queryByText('the bar')).toBeNull()
  expect(screen.queryByRole('main')).toBeNull()
})

test('a docked panel is a labelled complementary region', () => {
  shell(1440, 'fine', true, true)
  expect(screen.getByRole('complementary', { name: 'Files' }).textContent).toBe('the panel')
})

test('a pasted code fills the cells and completes', () => {
  const change = vi.fn()
  const complete = vi.fn()
  render(<OtpInput value="" onChange={change} onComplete={complete} label="Code" />)
  const cells = screen.getAllByRole('textbox')
  expect(cells).toHaveLength(6)
  expect(cells[1].getAttribute('aria-label')).toBe('Цифра 2 из 6')
  fireEvent.paste(cells[0], { clipboardData: { getData: () => '417 902' } })
  expect(change).toHaveBeenCalledWith('417902')
  expect(complete).toHaveBeenCalledWith('417902')
})

test('a typed digit goes through the rule; Backspace erases', async () => {
  const change = vi.fn()
  render(<OtpInput value="41" onChange={change} label="Code" />)
  const cells = screen.getAllByRole('textbox')
  await userEvent.type(cells[2], '7')
  expect(change).toHaveBeenLastCalledWith('417')
  await userEvent.type(cells[2], '{Backspace}')
  expect(change).toHaveBeenLastCalledWith('4')
})

test('a password field is named by its label alone and shows on demand', async () => {
  render(
    <Field label="Пароль">
      <PasswordInput defaultValue="secret" />
    </Field>,
  )
  const input = screen.getByLabelText('Пароль') as HTMLInputElement
  expect(input.type).toBe('password')
  await userEvent.click(screen.getByRole('button', { name: 'Показать пароль' }))
  expect(input.type).toBe('text')
  expect(screen.getByRole('button', { name: 'Скрыть пароль' }).getAttribute('aria-pressed')).toBe(
    'true',
  )
})

test('Enter sends with a real keyboard and breaks the line on a touch one', async () => {
  const { Composer, SendButton } = await import('../src/react/index.ts')
  const box = (onSubmit: () => void) =>
    render(
      <Composer
        value="привет"
        onChange={() => {}}
        onSubmit={onSubmit}
        placeholder="…"
        label="Message"
        send={<SendButton label="Send" />}
      />,
    )
  const sent = vi.fn()
  box(sent)
  fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Enter' })
  expect(sent).toHaveBeenCalledTimes(1)
  fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Enter', shiftKey: true })
  expect(sent).toHaveBeenCalledTimes(1)
  expect(screen.getByLabelText('Message').getAttribute('enterkeyhint')).toBe('send')
  cleanup()

  const real = window.matchMedia
  window.matchMedia = ((query: string) => ({
    matches: query.includes('pointer: coarse'),
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  const touched = vi.fn()
  box(touched)
  fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Enter' })
  expect(touched).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Message').getAttribute('enterkeyhint')).toBe('enter')
  window.matchMedia = real
})

test('Enter sends with a real keyboard and breaks the line on a touch one', async () => {
  const { Composer, SendButton } = await import('../src/react/index.ts')
  const box = (onSubmit: () => void) =>
    render(
      <Composer
        value="привет"
        onChange={() => {}}
        onSubmit={onSubmit}
        placeholder="…"
        label="Message"
        send={<SendButton label="Send" />}
      />,
    )
  const sent = vi.fn()
  box(sent)
  fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Enter' })
  expect(sent).toHaveBeenCalledTimes(1)
  fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Enter', shiftKey: true })
  expect(sent).toHaveBeenCalledTimes(1)
  expect(screen.getByLabelText('Message').getAttribute('enterkeyhint')).toBe('send')
  cleanup()

  const real = window.matchMedia
  window.matchMedia = ((query: string) => ({
    matches: query.includes('pointer: coarse'),
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  const touched = vi.fn()
  box(touched)
  fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Enter' })
  expect(touched).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Message').getAttribute('enterkeyhint')).toBe('enter')
  window.matchMedia = real
})

test('a dialog with a half-filled form stays when the scrim is pressed, and closes on Escape', async () => {
  const { Dialog } = await import('../src/react/index.ts')
  const change = vi.fn()
  render(
    <Dialog open onOpenChange={change} title="Form" keepOnOutsidePress>
      <input aria-label="field" />
    </Dialog>,
  )
  const scrim = document.querySelector('.ui-dialog-overlay')!
  fireEvent.pointerDown(scrim)
  expect(change).not.toHaveBeenCalled()
  await userEvent.keyboard('{Escape}')
  expect(change).toHaveBeenCalledWith(false)
})
