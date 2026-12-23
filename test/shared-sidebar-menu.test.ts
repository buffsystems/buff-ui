// #1066: one sidebar for the web, the window and the phone — its order and its lists are said
// in one place.
import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import {
  changedWords,
  chatState,
  foldRuns,
  foldRunsInPlace,
  groupChats,
  isRunGroup,
  hasAccountPlate,
  pairingTone,
  pinsFooter,
  runWords,
  sidebarItems,
  sidebarLists,
} from '../src/shared/sidebar/menu.ts'

describe('the sidebar’s menu', () => {
  it('lists the same order everywhere, with the cloud’s and the computer’s own pages', () => {
    const cloud = ['search', 'automations', 'workflows', 'results', 'newChat']
    const computer = ['search', 'automations', 'workflows', 'phone', 'settings', 'newChat']
    assert.deepEqual(sidebarItems('web'), cloud)
    // #1133: the web chat shows what the agent made, never the folders; the phone keeps «Файлы».
    assert.deepEqual(sidebarItems('phone-web'), [
      'search',
      'automations',
      'workflows',
      'results',
      'files',
      'newChat',
    ])
    assert.deepEqual(sidebarItems('window'), computer)
    assert.deepEqual(sidebarItems('phone-window'), computer)
  })

  it('shows the projects only in their view; the chats always', () => {
    assert.deepEqual(sidebarLists('projects'), ['pinned', 'projects', 'chats'])
    assert.deepEqual(sidebarLists('recents'), ['pinned', 'chats'])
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
    assert.equal(chatState({ running: true, background: true }), 'running')
    assert.equal(chatState({ background: true, unread: true }), 'background')
    assert.equal(chatState({ unread: true }), 'unread')
    assert.equal(chatState({}), 'done')
  })
})

describe('the runs of an automation (#1100)', () => {
  const now = new Date(2026, 11, 5, 15, 0).getTime()
  const at = (days: number, hours = 0) => now - days * 86_400_000 - hours * 3_600_000
  const run = (id: string, automation: string, changedAt: number, more = {}) => ({
    id,
    title: 'Сводка почты',
    changedAt,
    run: { automation, title: `title of ${automation}` },
    ...more,
  })

  it('fold into one group per automation, newest run first, standing at its newest run', () => {
    const folded = foldRuns([
      { id: 'chat', title: 'chat', changedAt: at(0, 1) },
      run('mail-old', 'mail', at(2)),
      run('mail-new', 'mail', at(0, 6)),
      run('ci', 'ci', at(1)),
    ])
    const groups = folded.filter(isRunGroup)
    assert.deepEqual(
      groups.map((g) => [g.id, g.changedAt, g.runs.map((r) => r.id)]),
      [
        ['mail', at(0, 6), ['mail-new', 'mail-old']],
        ['ci', at(1), ['ci']],
      ],
    )
    assert.deepEqual(
      folded.filter((entry) => !isRunGroup(entry)).map((c) => c.id),
      ['chat'],
    )
  })

  it('are named by the newest run — a deleted automation keeps its group', () => {
    const [group] = foldRuns([
      run('a', 'mail', at(1), { run: { automation: 'mail', title: 'Old name' } }),
      run('b', 'mail', at(0), { run: { automation: 'mail', title: 'New name' } }),
    ]).filter(isRunGroup)
    assert.equal(group?.title, 'New name')
  })

  it('stand among the days by their newest run', () => {
    const groups = groupChats(
      foldRuns([
        run('m1', 'mail', at(3)),
        run('m2', 'mail', at(1)),
        { id: 'x', title: 'x', changedAt: at(0) },
      ]),
      now,
    )
    assert.deepEqual(
      groups.days.map((d) => [d.day, d.chats.map((c) => c.id)]),
      [
        ['today', ['x']],
        ['yesterday', ['mail']],
      ],
    )
  })

  it('leave a pinned run in the pinned', () => {
    const folded = foldRuns([run('p', 'mail', at(1), { pinned: true }), run('q', 'mail', at(0))])
    assert.deepEqual(
      folded.map((e) => (isRunGroup(e) ? e.runs.map((r) => r.id) : e.id)),
      ['p', ['q']],
    )
  })

  it('carry the newest run’s state', () => {
    const [group] = foldRuns([
      run('a', 'mail', at(1), { state: 'error' }),
      run('b', 'mail', at(0), { state: 'running' }),
    ]).filter(isRunGroup)
    assert.equal(group?.state, 'running')
  })

  it('name a run by when it started — the day and the time', () => {
    const today = new Date(2026, 11, 5, 9, 0).getTime()
    assert.equal(runWords(today, now, 'ru'), 'сегодня, 09:00')
    assert.equal(runWords(today - 86_400_000, now, 'en'), 'yesterday, 09:00 AM')
    assert.match(runWords(today - 3 * 86_400_000, now, 'ru'), /^2 дек\.?, 09:00$/)
  })

  it('fold in place where a list is already in order: the group stands at its newest run', () => {
    const folded = foldRunsInPlace([
      { id: 'a', run: { automation: 'mail', title: 'Mail' } },
      { id: 'b' },
      { id: 'c', run: { automation: 'mail', title: 'Old' } },
      { id: 'd', run: { automation: 'ci', title: 'CI' } },
    ])
    assert.deepEqual(
      folded.map((e) => (isRunGroup(e) ? [e.id, e.title, e.runs.map((r) => r.id)] : e.id)),
      [['mail', 'Mail', ['a', 'c']], 'b', ['ci', 'CI', ['d']]],
    )
  })
})
