// #1066: one sidebar for the web, the window and the phone — its order and its lists are said
// in one place.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import {
  changedWords,
  chatState,
  groupChats,
  hasAccountPlate,
  pairingTone,
  pinsFooter,
  sidebarItems,
  sidebarLists,
} from '../src/shared/sidebar/menu.ts'

describe('the sidebar’s menu', () => {
  it('lists the same order everywhere, with the cloud’s and the computer’s own pages', () => {
    const cloud = ['search', 'automations', 'workflows', 'results', 'files', 'newChat']
    const computer = ['search', 'automations', 'workflows', 'phone', 'settings', 'newChat']
    assert.deepEqual(sidebarItems('web'), cloud)
    assert.deepEqual(sidebarItems('phone-web'), cloud)
    assert.deepEqual(sidebarItems('window'), computer)
    assert.deepEqual(sidebarItems('phone-window'), computer)
  })

  it('shows the projects only in their view; the chats always', () => {
    assert.deepEqual(sidebarLists('projects'), ['projects', 'chats'])
    assert.deepEqual(sidebarLists('recents'), ['chats'])
  })

  it('has the account’s plate where the cloud is, pinned to the foot — on the web and the phone', () => {
    const surfaces = ['web', 'phone-web', 'window', 'phone-window'] as const
    assert.deepEqual(surfaces.map(hasAccountPlate), [true, true, false, false])
    assert.deepEqual(surfaces.map(pinsFooter), [true, true, false, false])
  })

  it('says a pairing’s state in colour too', () => {
    assert.deepEqual((['online', 'connecting', 'offline'] as const).map(pairingTone), [
      'ok',
      'warn',
      'crit',
    ])
  })
})

describe('the chats of the sidebar', () => {
  const now = new Date(2026, 11, 2, 15, 0).getTime()
  const at = (days: number, hours = 0) => now - days * 86_400_000 - hours * 3_600_000
  const chat = (id: string, changedAt: number, more = {}) => ({ id, title: id, changedAt, ...more })

  it('are pinned, scheduled, then by day — newest first in each', () => {
    const groups = groupChats(
      [
        chat('old', at(30)),
        chat('yesterday', at(1)),
        chat('morning', at(0, 5)),
        chat('now', at(0)),
        chat('pin', at(9), { pinned: true }),
        chat('cron', at(0, 1), { scheduled: true }),
        chat('week', at(3)),
      ],
      now,
    )
    assert.deepEqual(
      groups.pinned.map((c) => c.id),
      ['pin'],
    )
    assert.deepEqual(
      groups.scheduled.map((c) => c.id),
      ['cron'],
    )
    assert.deepEqual(
      groups.days.map((g) => [g.day, g.chats.map((c) => c.id)]),
      [
        ['today', ['now', 'morning']],
        ['yesterday', ['yesterday']],
        ['week', ['week']],
        ['earlier', ['old']],
      ],
    )
  })
})

describe('a chat’s row', () => {
  const now = new Date(2026, 11, 2, 15, 0).getTime()

  it('says when the chat changed: the time today, «вчера», else the day', () => {
    assert.equal(changedWords(new Date(2026, 11, 2, 9, 5).getTime(), now, 'ru'), '09:05')
    assert.equal(changedWords(new Date(2026, 11, 1, 23, 0).getTime(), now, 'ru'), 'вчера')
    assert.equal(changedWords(new Date(2026, 11, 1, 23, 0).getTime(), now, 'en'), 'yesterday')
    assert.equal(changedWords(new Date(2026, 10, 30, 12, 0).getTime(), now, 'ru'), '30 нояб.')
    assert.match(changedWords(new Date(2025, 10, 30, 12, 0).getTime(), now, 'ru'), /2025/)
  })

  it('shows one state: waiting, working, failed, not seen yet — else done', () => {
    assert.equal(chatState({ running: true, waiting: true }), 'waiting')
    assert.equal(chatState({ running: true, unread: true }), 'running')
    assert.equal(chatState({ failed: true, unread: true }), 'error')
    assert.equal(chatState({ unread: true }), 'unread')
    assert.equal(chatState({}), 'done')
  })
})
