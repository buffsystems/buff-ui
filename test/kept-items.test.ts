// #1303: what did not change in the chat is the same object for the rows.
import { expect, test } from 'vitest'
import { keptItems, sameValue } from '../src/shared/kept-items.ts'

test('an item that says the same is the one from before; a changed one is new', () => {
  const was = [
    { id: 'a', text: 'one', rows: [{ id: 'r', n: 1 }] },
    { id: 'b', text: 'two', rows: [] },
  ]
  const now = [
    { id: 'a', text: 'one', rows: [{ id: 'r', n: 1 }] },
    { id: 'b', text: 'two and more', rows: [] },
  ]
  const kept = keptItems(was, now)
  expect(kept[0]).toBe(was[0])
  expect(kept[1]).toBe(now[1])
})

test('nothing changed — the very list; an earlier page before it keeps the items', () => {
  const was = [{ id: 'a' }, { id: 'b' }]
  expect(keptItems(was, [{ id: 'a' }, { id: 'b' }])).toBe(was)
  const grown = keptItems(was, [{ id: '0' }, { id: 'a' }, { id: 'b' }])
  expect(grown.slice(1)).toEqual(was)
  expect(grown[1]).toBe(was[0])
  expect(keptItems(was, [{ id: 'b' }, { id: 'a' }]).map((i) => i.id)).toEqual(['b', 'a'])
  expect(keptItems(was, [{ id: 'a' }])).toHaveLength(1)
})

test('values differ by a key that is gone, by order, by kind', () => {
  expect(sameValue({ a: 1, b: undefined }, { a: 1 })).toBe(false)
  expect(sameValue({ a: 1, b: undefined }, { a: 1, c: undefined })).toBe(false)
  expect(sameValue([1, 2], [2, 1])).toBe(false)
  expect(sameValue([], {})).toBe(false)
  expect(sameValue(null, {})).toBe(false)
  expect(sameValue({ a: [{ b: 'x' }] }, { a: [{ b: 'x' }] })).toBe(true)
})
