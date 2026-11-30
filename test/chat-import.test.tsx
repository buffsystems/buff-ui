// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatImport } from '../src/react/index.ts'
import type { ImportView } from '../src/shared/import-model.ts'

afterEach(cleanup)

const done: ImportView = {
  id: 'i1',
  source: 'chatgpt',
  file: 'export.zip',
  state: 'done',
  started: 0,
  total: 3,
  passed: 3,
  imported: 3,
  skipped: 0,
  personal: 2,
  projects: [{ id: 'p1', name: 'ChatGPT — проект 1', chats: 1, created: true, unnamed: true }],
  memory: 1,
  missing: { pictures: 0, files: 0 },
}

describe('the import section (#973)', () => {
  test('a running import shows how far it is instead of the choose button', () => {
    render(
      <ChatImport
        locale="en"
        imports={[{ ...done, state: 'running', passed: 1 }]}
        when={() => 'today'}
        onChoose={() => undefined}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Choose the export archive' })).toBeNull()
    expect(screen.getByText('1 of 3 done')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('33')
  })

  test('the answer of the old service goes to memory; the count is said', async () => {
    const onMemoryAdd = vi.fn(async () => 2)
    render(
      <ChatImport
        locale="en"
        imports={[]}
        memoryPrompt="prompt"
        when={() => ''}
        onMemoryAdd={onMemoryAdd}
      />,
    )
    await userEvent.type(
      screen.getByRole('textbox', { name: 'The old service’s answer' }),
      '- Lives in Kazan',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Add to memory' }))
    expect(onMemoryAdd).toHaveBeenCalledWith('- Lives in Kazan')
    expect(await screen.findByText('Notes added: 2')).toBeTruthy()
  })

  test('a nameless project is named; the import is removed after a confirmation', async () => {
    const onRenameProject = vi.fn()
    const onRemove = vi.fn()
    render(
      <ChatImport
        locale="en"
        imports={[done]}
        when={() => 'today'}
        onRenameProject={onRenameProject}
        onRemove={onRemove}
      />,
    )
    await userEvent.click(screen.getByText('From ChatGPT · today'))
    await userEvent.click(screen.getByRole('button', { name: 'Name it' }))
    const field = screen.getByRole('textbox', { name: 'Project name' })
    await userEvent.clear(field)
    await userEvent.type(field, 'Диплом{Enter}')
    expect(onRenameProject).toHaveBeenCalledWith('p1', 'Диплом')
    await userEvent.click(screen.getByRole('button', { name: 'Remove the import' }))
    expect(onRemove).not.toHaveBeenCalled()
    const dialog = await screen.findByRole('alertdialog').catch(() => screen.getByRole('dialog'))
    await userEvent.click(
      Array.from(dialog.querySelectorAll('button')).find(
        (b) => b.textContent === 'Remove the import',
      )!,
    )
    expect(onRemove).toHaveBeenCalledWith('i1')
  })
})
