// @vitest-environment jsdom
// #1050: a note the person may close has a × at its end; a note without `onDismiss` has none.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { Callout, NativeProvider } from '../src/native/index.ts'
import { storyIcons } from '../stories/mobile/icons.ts'

afterEach(cleanup)

test('a closable note closes by its ×; another has none', () => {
  let closed = 0
  render(
    <NativeProvider icons={storyIcons}>
      <Callout
        tone="warn"
        title="Использовано 86 %"
        onDismiss={() => closed++}
        dismissLabel="Скрыть предупреждение"
      />
      <Callout tone="warn" title="Лимит исчерпан" />
    </NativeProvider>,
  )
  const close = screen.getAllByRole('button', { name: 'Скрыть предупреждение' })
  expect(close).toHaveLength(1)
  fireEvent.click(close[0]!)
  expect(closed).toBe(1)
})
