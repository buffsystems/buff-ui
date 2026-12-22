// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AttachmentPreview } from '../src/react/index.ts'

afterEach(cleanup)

describe('AttachmentPreview (#1201)', () => {
  test('a pasted text is read whole and expands into the message', async () => {
    const onExpand = vi.fn()
    const onRemove = vi.fn()
    const onClose = vi.fn()
    render(
      <AttachmentPreview
        name="Вставленный текст"
        shown={{ view: 'text', text: 'one\ntwo\nthree' }}
        onClose={onClose}
        onExpand={onExpand}
        onRemove={onRemove}
      />,
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog.querySelector('pre')?.textContent).toBe('one\ntwo\nthree')
    await userEvent.click(screen.getByRole('button', { name: 'Развернуть в сообщение' }))
    expect(onExpand).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalled()
  })

  test('remove takes the attachment off and closes', async () => {
    const onRemove = vi.fn()
    const onClose = vi.fn()
    render(
      <AttachmentPreview
        name="a.png"
        shown={{ view: 'picture', src: 'data:image/png;base64,AA==' }}
        onClose={onClose}
        onRemove={onRemove}
      />,
    )
    expect(screen.getByRole('img', { name: 'a.png' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Развернуть в сообщение' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Убрать' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalled()
  })

  test('a file that is not text is named with its size and can be saved', async () => {
    const onDownload = vi.fn()
    render(
      <AttachmentPreview
        name="report.pdf"
        shown={{ view: 'file', size: '120 КБ' }}
        onClose={() => {}}
        onDownload={onDownload}
      />,
    )
    expect(screen.getByRole('dialog').textContent).toMatch(/120 КБ/)
    await userEvent.click(screen.getByRole('button', { name: 'Скачать' }))
    expect(onDownload).toHaveBeenCalledTimes(1)
  })

  test('a sent attachment has no expand and no remove', () => {
    render(
      <AttachmentPreview
        name="notes.md"
        shown={{ view: 'text', text: '# hi' }}
        onClose={() => {}}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Убрать' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Развернуть в сообщение' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Копировать' })).toBeTruthy()
  })

  test('while the bytes come it says so', () => {
    render(<AttachmentPreview name="a.txt" shown={{ view: 'loading' }} onClose={() => {}} />)
    expect(screen.getByRole('dialog').textContent).toMatch(/Загрузка/)
  })
})
