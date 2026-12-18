// Откат чата к сообщению (#1159): что спросить перед ним и что сказать после — одно для всех клиентов.
import { describe, expect, test } from 'vitest'
import { chatWords, revertedLine, revertFileNote, revertPrompt } from '../src/shared/chat/index.ts'

const ru = chatWords('ru')
const en = chatWords('en')

describe('revertPrompt', () => {
  test('no snapshots (the folder is not under git): only the conversation, the files stay', () => {
    const asked = revertPrompt({ snapshots: false, files: [] }, ru)
    expect(asked).toEqual({
      title: 'Откатить переписку?',
      text: expect.stringContaining('Файлы останутся как есть'),
      confirm: 'Откатить',
      danger: false,
    })
  })

  test('no files changed after the message: the conversation alone, no third way', () => {
    const asked = revertPrompt({ snapshots: true, files: [] }, en)
    expect(asked.text).toContain('No files were changed after this message.')
    expect(asked.chatOnly).toBeUndefined()
  })

  test('files come back: they are named, and the conversation alone may be rewound', () => {
    const asked = revertPrompt(
      { snapshots: true, files: [{ path: 'index.html', added: 42, removed: 3 }] },
      en,
    )
    expect(asked.text).toContain('Files the assistant changed after it go back to how they were:')
    expect(asked).toMatchObject({
      chatOnly: 'Only the conversation',
      confirm: 'Rewind',
      danger: false,
    })
  })

  test('a file changed outside the chat since: the rewind says it overwrites the edits', () => {
    const asked = revertPrompt(
      { snapshots: true, files: [{ path: 'a.css' }, { path: 'styles.css', external: true }] },
      ru,
    )
    expect(asked).toMatchObject({ confirm: 'Откатить и затереть правки', danger: true })
    expect(asked.text).toContain('затрёт')
  })
})

test('revertFileNote: only what is known — lines when counted, the status, an outside edit', () => {
  expect(revertFileNote({ path: 'a', added: 42, removed: 3 }, ru)).toBe('+42 −3')
  expect(revertFileNote({ path: 'a', status: 'added', added: 10 }, ru)).toBe('новый · +10')
  expect(revertFileNote({ path: 'a', status: 'modified', external: true }, en)).toBe(
    'changed outside the chat',
  )
  expect(revertFileNote({ path: 'a' }, en)).toBeUndefined()
})

test('revertedLine: what came back, in the right plural, and how the rewind becomes final', () => {
  expect(revertedLine(0, ru, 'ru')).toBe(
    'Чат откачен к сообщению. Новое сообщение сделает откат окончательным.',
  )
  expect(revertedLine(2, ru, 'ru')).toBe(
    'Чат откачен, 2 файла вернулись к прежнему виду. Новое сообщение сделает откат окончательным.',
  )
  expect(revertedLine(1, en, 'en')).toBe(
    'The chat is rewound, 1 file is back to how it was. A new message makes the rewind final.',
  )
})
