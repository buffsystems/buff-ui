// #1303: an answer being written is cut into parts that no longer change.
import { expect, test } from 'vitest'
import { settledParts } from '../src/native/Prose.tsx'
import type { FlowBlock } from '../src/native/SelectableFlow.tsx'

const text = (n: number): FlowBlock => ({ kind: 'paragraph', text: `${n} `.repeat(300) })
const head: FlowBlock = { kind: 'heading', level: 2, text: 'Дальше' }

test('a part once written stays the same however the answer grows', () => {
  const blocks = Array.from({ length: 20 }, (_, i) => text(i))
  for (let n = 1; n < blocks.length; n++) {
    const was = settledParts(blocks.slice(0, n))
    const now = settledParts(blocks.slice(0, n + 1))
    expect(now.slice(0, was.length - 1)).toEqual(was.slice(0, -1))
  }
})

test('nothing is lost; short paragraphs share a part', () => {
  const blocks = [text(1), head, text(2), text(3), text(4), text(5)]
  expect(settledParts(blocks).flat()).toEqual(blocks)
  const short: FlowBlock = { kind: 'paragraph', text: 'Готово.' }
  expect(settledParts([short, short, short])).toHaveLength(1)
})

// What is laid out again with every word is the paragraph being written, not the screenful over it.
test('a paragraph once written is not laid out with the one after it', () => {
  expect(settledParts([text(1), text(2)])).toEqual([[text(1)], [text(2)]])
})

test('a heading is never the first of a part: its space above is the text’s own', () => {
  const parts = settledParts([text(1), text(2), text(3), head, text(4)])
  expect(parts.slice(1).every((part) => part[0]!.kind !== 'heading')).toBe(true)
})
