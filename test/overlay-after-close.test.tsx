// @vitest-environment jsdom
// R9-01 (#969): an item of a menu that fits its device runs its action once the menu has closed
// and given the focus back to its control — so a dialog the action opens returns the focus there.
import { useRef, useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { Upload } from 'lucide-react'
import {
  ComposerMenu,
  ComposerMenuItem,
  ConfirmDialog,
  IconButton,
  ResponsiveOverlay,
} from '../src/react/index.ts'
import './jsdom-shims.ts'

afterEach(cleanup)

function Menu({
  presentation,
  composer,
}: {
  presentation: 'popover' | 'sheet'
  composer?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const picked = useRef<(() => void) | null>(null)
  const closed = () => {
    const run = picked.current
    picked.current = null
    run?.()
  }
  const item = (
    <ComposerMenuItem
      icon={Upload}
      label="Переместить"
      onSelect={() => {
        picked.current = () => setAsking(true)
        setOpen(false)
      }}
    />
  )
  return (
    <>
      {composer ? (
        <ComposerMenu label="Добавить" open={open} onOpenChange={setOpen} onClosed={closed}>
          {item}
        </ComposerMenu>
      ) : (
        <ResponsiveOverlay
          open={open}
          onOpenChange={setOpen}
          title="Действия"
          presentation={presentation}
          trigger={<IconButton icon={Upload} aria-label="Действия" />}
          onClosed={closed}
        >
          {item}
        </ResponsiveOverlay>
      )}
      <ConfirmDialog
        open={asking}
        title="Куда?"
        cancelLabel="Отмена"
        onCancel={() => setAsking(false)}
        onConfirm={() => setAsking(false)}
      />
    </>
  )
}

test.each([
  ['a popover', 'popover', false],
  ['a sheet', 'sheet', false],
  ["the composer's «+»", 'popover', true],
] as const)(
  '%s: the dialog an item opens gives the focus back to the control',
  async (_n, presentation, composer) => {
    const user = userEvent.setup()
    render(<Menu presentation={presentation} composer={composer} />)
    const control = screen.getByRole('button', { name: composer ? 'Добавить' : 'Действия' })
    await user.click(control)
    await user.click(await screen.findByRole('button', { name: 'Переместить' }))
    const dialog = await screen.findByRole('dialog', { name: 'Куда?' })
    expect(dialog).toBeTruthy()
    await user.keyboard('{Escape}')
    await new Promise((done) => setTimeout(done, 20))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(control)
  },
)
