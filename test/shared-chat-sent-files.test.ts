// Files the agent handed over in a turn, once each (#969).
import assert from 'node:assert/strict'
import { it } from 'vitest'
import { sameSent, uniqueSent } from '../src/shared/chat/sent-files.ts'

const file = (path: string, note?: string) => ({
  path,
  name: 'circle.png',
  bytes: 10,
  ...(note ? { note } : {}),
})

it('one file named from the home and from the chat’s folder is the same file', () => {
  assert.equal(sameSent(file('/home/user/pictures/circle.png'), file('pictures/circle.png')), true)
  assert.equal(sameSent(file('pictures/circle.png'), file('pictures/circle.png')), true)
  assert.equal(sameSent(file('/a/circle.png'), file('/b/circle.png')), false)
  assert.equal(
    sameSent(file('pictures/circle.png'), { ...file('pictures/circle.png'), bytes: 11 }),
    false,
  )
})

it('a repeat is dropped, and the card that stays takes the note of whichever has one', () => {
  const shown = uniqueSent([
    file('/home/user/pictures/circle.png'),
    file('pictures/circle.png', 'Красный круг'),
  ])
  assert.deepEqual(shown, [
    { path: '/home/user/pictures/circle.png', name: 'circle.png', bytes: 10, note: 'Красный круг' },
  ])
})
