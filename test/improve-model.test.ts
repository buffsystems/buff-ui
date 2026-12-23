import { expect, test } from 'vitest'
import {
  improveGroups,
  improveTick,
  improveToggle,
  type ImproveChat,
} from '../src/shared/improve-model.ts'
import { improveWords } from '../src/shared/improve-words.ts'

const chat = (id: string, project?: string): ImproveChat => ({
  id,
  title: id,
  when: '',
  ...(project ? { project } : {}),
})
const chats = [chat('home'), chat('a', 'p1'), chat('b', 'p2'), chat('c', 'p1')]

test('chats go by project, those outside projects last', () => {
  expect(improveGroups(chats).map((g) => [g.project, g.chats.map((c) => c.id)])).toEqual([
    ['p1', ['a', 'c']],
    ['p2', ['b']],
    [null, ['home']],
  ])
})

test('a tick over many: a press picks all of them, a press on a full one clears only them', () => {
  const p1 = [chats[1]!, chats[3]!]
  expect(improveTick(p1, new Set(['a']))).toBe('some')
  const full = improveToggle(p1, new Set(['a', 'b']))
  expect(improveTick(p1, full)).toBe('all')
  expect([...improveToggle(p1, full)]).toEqual(['b'])
})

test('the button names how many chats go', () => {
  const ru = improveWords('ru')
  expect([1, 3, 11, 47].map(ru.send)).toEqual([
    'Отправить 1 чат',
    'Отправить 3 чата',
    'Отправить 11 чатов',
    'Отправить 47 чатов',
  ])
  expect(improveWords('en').send(1)).toBe('Send 1 chat')
})

test('how often the offer comes back, in words', () => {
  expect([50, 21, 3].map(improveWords('ru').every)).toEqual([
    'Раз в 50 новых чатов',
    'Раз в 21 новый чат',
    'Раз в 3 новых чата',
  ])
  expect(improveWords('en').every(50)).toBe('Once every 50 new chats')
})
