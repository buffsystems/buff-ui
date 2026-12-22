// @vitest-environment jsdom
// autonomous-dev/cloud-front#1206: many files picked at once scroll in a strip of their own — the
// text box and «Send» stay on the screen.
import type { ReactNode } from 'react'
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import type { Attachment } from '../src/native/model.ts'
import { Composer } from '../src/native/screens/buffcode/composer.tsx'
import { ThreadComposer } from '../src/native/screens/cabinet/attachments.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const files = Array.from({ length: 15 }, (_, i): Attachment => ({
  id: `f${i}`,
  name: `photo-${i}.jpg`,
  size: 2048,
  kind: 'image',
}))

const show = (ui: ReactNode) =>
  render(
    <NativeProvider icons={icons} locale="en">
      {ui}
    </NativeProvider>,
  )

/** The box of a bounded height that holds the file. */
function stripOf(name: string): HTMLElement {
  let node: HTMLElement | null = screen.getByText(name)
  while (node && !/px$/.test(getComputedStyle(node).maxHeight)) node = node.parentElement
  if (!node) throw new Error('the files stand in no strip')
  return node
}

test.each([
  ['a chat', <Composer attachments={files} value="hello" onRemoveAttachment={() => {}} />],
  ['a thread', <ThreadComposer placeholder="Write" value="hello" staged={files} />],
])('the files of %s scroll apart from its text box', (_, ui) => {
  show(ui)
  const strip = stripOf('photo-14.jpg')
  expect(strip.contains(screen.getByText('photo-0.jpg'))).toBe(true)
  expect(strip.contains(screen.getByDisplayValue('hello'))).toBe(false)
})
