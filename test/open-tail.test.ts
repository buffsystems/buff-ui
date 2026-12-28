import { expect, test } from 'vitest'
import { withClosedTail } from '../src/shared/open-tail.ts'

const each = (cases: [string, string][]) => {
  for (const [written, shown] of cases) expect(withClosedTail(written)).toBe(shown)
}

test('a link whose address is still being written is shown by its words (#1303)', () => {
  each([
    ['Смотрите [описание](https://exam', 'Смотрите описание'],
    ['Смотрите [описание](', 'Смотрите описание'],
    ['![схема](https://exam', 'схема'],
  ])
})

test('code and bold words are such from their first letter', () => {
  each([
    ['файл `config/app.y', 'файл `config/app.y`'],
    ['файл `', 'файл '],
    ['это **важ', 'это **важ**'],
    ['это **важно ', 'это **важно**'],
    ['это **важно*', 'это **важно**'],
    ['это **', 'это '],
    ['**файл `a.t', '**файл `a.t`**'],
  ])
})

test('what is whole, a block of code and a list of tasks stay as they are', () => {
  for (const text of [
    'Смотрите [описание](https://example.com)',
    '[раз](https://a.b) и ещё',
    '**важно** и `код`',
    'степень `2**3` здесь',
    '- [ ] дело',
    '[раз](https://a.b\n\nновый абзац',
    '```ts\nconst a = `текст',
    '```ts\nconst a = 2 **',
    '```ts\nconst a = 2\n```',
    '```ts',
  ])
    expect(withClosedTail(text)).toBe(text)
})
