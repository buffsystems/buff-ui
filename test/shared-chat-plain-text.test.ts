// What the model said as plain text (#1032): a found fragment reads without Markdown — the same
// table of cases the engine's own flattening is held to.
import { describe, expect, it } from 'vitest'
import { plainLine, plainText } from '../src/shared/chat/index.ts'

const CASES: [name: string, markdown: string, plain: string][] = [
  ['table row', '| Какао с маршмеллоу | 250 мл | 250 ₽ |', 'Какао с маршмеллоу · 250 мл · 250 ₽'],
  [
    'table with an empty cell',
    '| | с корицей | 300 мл |\n|---|---|---|\n| | Какао | |',
    'с корицей · 300 мл Какао',
  ],
  [
    'fenced code',
    'Блок подключается:\n```html\n<menu-block></menu-block>\n```',
    'Блок подключается: <menu-block></menu-block>',
  ],
  ['a fence left open', 'одной строкой:\n```ht', 'одной строкой:'],
  ['inline code', 'запусти `npm run menu`', 'запусти npm run menu'],
  ['a code span keeps its marks', 'файл `__init__.py` и `*.md`', 'файл __init__.py и *.md'],
  ['a backtick with no pair', 'меню в `src/me', 'меню в src/me'],
  ['bold and italic', '**меню** *дня* и __новое__ _меню_', 'меню дня и новое меню'],
  ['strikethrough', '~~старое~~ меню', 'старое меню'],
  ['heading', '### Меню на осень', 'Меню на осень'],
  ['list', '- суп\n* салат\n1. меню\n- [x] десерт', 'суп; салат; меню; десерт'],
  ['quote', '> меню утверждено', 'меню утверждено'],
  ['rule', 'до\n\n---\n\nпосле', 'до после'],
  [
    'link',
    'смотри [меню кафе](https://example.org/menu) и ![фото](a.png)',
    'смотри меню кафе и фото',
  ],
  ['inline formula', 'цена \\(p = c \\cdot 1.2\\) и $x^2$', 'цена p = c \\cdot 1.2 и x^2'],
  ['display formula', '\\[\nS = \\pi r^2\n\\]\n\n$$E = mc^2$$', 'S = \\pi r^2 E = mc^2'],
  ['money is not a formula', 'от $5 до $6 и 310 $', 'от $5 до $6 и 310 $'],
  [
    'names and arithmetic stay',
    'snake_case_name, 2 * 3 * 4 и a_b',
    'snake_case_name, 2 * 3 * 4 и a_b',
  ],
]

describe('plainText', () => {
  for (const [name, markdown, plain] of CASES)
    it(name, () => expect(plainText(markdown)).toBe(plain))

  it('the plate line drops a formula’s borders too', () => {
    expect(plainLine('Считаю \\(a + b\\) дальше')).toBe('Считаю a + b дальше')
  })
})
