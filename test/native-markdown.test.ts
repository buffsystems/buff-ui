import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it, test } from 'vitest'
import { columnWidths, parseInline, parseMarkdown, splitDisplay } from '../src/native/markdown.ts'

describe('parseMarkdown', () => {
  it('splits headings, paragraphs, lists, code and quotes', () => {
    const blocks = parseMarkdown(
      '# Отчёт\n\nПервый абзац\nпродолжение.\n\n- один\n- два\n\n1. раз\n2. два\n\n```ts\nconst x = 1\n```\n\n> цитата\n> ещё\n\n## Итог',
    )
    expect(blocks).toEqual([
      { kind: 'heading', level: 1, text: 'Отчёт' },
      { kind: 'paragraph', text: 'Первый абзац продолжение.' },
      { kind: 'list', ordered: false, items: ['один', 'два'] },
      { kind: 'list', ordered: true, items: ['раз', 'два'] },
      { kind: 'code', language: 'ts', code: 'const x = 1' },
      { kind: 'quote', text: 'цитата ещё' },
      { kind: 'heading', level: 2, text: 'Итог' },
    ])
  })

  it('keeps an unterminated fence and CRLF input', () => {
    expect(parseMarkdown('```\na\r\nb')).toEqual([
      { kind: 'code', language: undefined, code: 'a\nb', open: true },
    ])
    expect(parseMarkdown('')).toEqual([])
  })

  // Seen on the phone (#645): an answer's table came out as raw «| a | b |» lines.
  it('reads a GFM table: header, alignment row, cells trimmed, short rows padded', () => {
    expect(
      parseMarkdown(
        'Итог:\n\n| sku | title |\n|-----|:-----:|\n| A-1 | Кружка |\n| A-2 |\n\nКонец.',
      ),
    ).toEqual([
      { kind: 'paragraph', text: 'Итог:' },
      {
        kind: 'table',
        header: ['sku', 'title'],
        rows: [
          ['A-1', 'Кружка'],
          ['A-2', ''],
        ],
      },
      { kind: 'paragraph', text: 'Конец.' },
    ])
  })

  it('a pipe line without the alignment row stays a paragraph', () => {
    expect(parseMarkdown('| a | b |\nтекст')).toEqual([
      { kind: 'paragraph', text: '| a | b | текст' },
    ])
  })

  // Seen on the phone (#977): GFM takes any number of dashes in the alignment row.
  it('reads an alignment row of one or two dashes', () => {
    expect(parseMarkdown('| a | b |\n|:-|--:|\n| 1 | 2 |')).toEqual([
      { kind: 'table', header: ['a', 'b'], rows: [['1', '2']] },
    ])
    expect(parseMarkdown('| a |\n|-|\n| 1 |')).toEqual([
      { kind: 'table', header: ['a'], rows: [['1']] },
    ])
  })

  it('a dash line under a pipe line with other columns is no table', () => {
    expect(parseMarkdown('a | b\n---')[0]).not.toMatchObject({ kind: 'table' })
  })

  it('an escaped pipe stays in its cell; <br> breaks the line', () => {
    expect(parseMarkdown('| a | b |\n|---|---|\n| x \\| y | один<br>два<BR/>три |')).toEqual([
      { kind: 'table', header: ['a', 'b'], rows: [['x | y', 'один\nдва\nтри']] },
    ])
  })

  it('gives each column one width, from its longest cell, within bounds', () => {
    expect(
      columnWidths([
        ['sku', 'title'],
        ['A-1', 'Футболка'],
        ['A-2', '**Кружка**'],
      ]),
    ).toEqual([72, 96])
    expect(columnWidths([['x'.repeat(100)]])).toEqual([220])
  })

  // Seen on the phone (#628): task #15's approved formulation quotes a section in a
  // ````markdown fence; the parser never moved past that line, so the card hung on «Loading…»
  // with the JS thread at 100% and memory climbing. Parsed in a child process with a deadline,
  // so a relapse fails here instead of hanging the suite.
  it('parses the real task #15 formulation: a four-backtick fence holds the inner Markdown', () => {
    const source = readFileSync(
      new URL('./fixtures/task15-formulation.md', import.meta.url),
      'utf8',
    )
    const blocks = parseBounded(source)
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'paragraph', 'code'])
    expect(blocks[2]).toMatchObject({ kind: 'code', language: 'markdown' })
    const code = (blocks[2] as { code: string }).code
    expect(code.startsWith('## Как сообщить об ошибке\n')).toBe(true)
    expect(code.endsWith('- фактическое поведение.')).toBe(true)
  })

  it('ends on every line a fence does not open: odd info strings, stray backticks', () => {
    expect(parseBounded('```c++\nint x;\n```')).toEqual([
      { kind: 'code', language: 'c++', code: 'int x;' },
    ])
    expect(parseBounded('```ts title\nx\n```')).toEqual([
      { kind: 'code', language: 'ts', code: 'x' },
    ])
    expect(parseBounded('```a`b\nтекст')).toEqual([{ kind: 'paragraph', text: '```a`b текст' }])
    expect(parseBounded('````\n```\ninner\n```\n````')).toEqual([
      { kind: 'code', language: undefined, code: '```\ninner\n```' },
    ])
  })
})

/** parseMarkdown in a child process, killed past a deadline — a runaway parse fails, not hangs. */
function parseBounded(source: string): ReturnType<typeof parseMarkdown> {
  const module = new URL('../src/native/markdown.ts', import.meta.url).href
  const run = spawnSync(
    process.execPath,
    [
      '--experimental-strip-types',
      '--no-warnings',
      '--input-type=module',
      '-e',
      `import { parseMarkdown } from ${JSON.stringify(module)}
process.stdout.write(JSON.stringify(parseMarkdown(${JSON.stringify(source)})))`,
    ],
    { encoding: 'utf8', timeout: 10_000, maxBuffer: 1 << 20 },
  )
  if (run.status !== 0) throw new Error(`parse did not finish (${run.signal ?? run.stderr})`)
  return JSON.parse(run.stdout) as ReturnType<typeof parseMarkdown>
}

// #948: a thematic break is a line, not the text «---».
test('a line of three or more - * _ alone is a rule; a code fence keeps it as text', () => {
  for (const rule of ['---', '***', '___', '- - -', '* * *', '-----', ' --- '])
    expect(parseMarkdown(`Первый\n\n${rule}\n\nВторой`)).toEqual([
      { kind: 'paragraph', text: 'Первый' },
      { kind: 'rule' },
      { kind: 'paragraph', text: 'Второй' },
    ])
  expect(parseMarkdown('```\n---\n```')).toEqual([{ kind: 'code', code: '---' }])
  expect(parseMarkdown('Текст\n---\nДальше')).toEqual([
    { kind: 'paragraph', text: 'Текст' },
    { kind: 'rule' },
    { kind: 'paragraph', text: 'Дальше' },
  ])
  expect(parseMarkdown('-- не черта')).toEqual([{ kind: 'paragraph', text: '-- не черта' }])
})

// #954: an answer's numbered list with a paragraph under each item came out on the phone as
// «1.» everywhere, and the paragraphs began with visible spaces.
describe('lists with paragraphs under the items (#954)', () => {
  it('a blank line and an indented paragraph stay inside one numbered list', () => {
    expect(
      parseMarkdown(
        'Риски:\n\n1. **OpenRouter — тоже получатель ПД.**\n\n   Цепочка: вы → OpenRouter\n   → провайдер.\n\n2. **Динамический список.**\n\n   Если завтра.\n\n3. **Model ≠ provider.**\n\n   Пользователь выбирает модель.\n\nИтог.',
      ),
    ).toEqual([
      { kind: 'paragraph', text: 'Риски:' },
      {
        kind: 'list',
        ordered: true,
        items: [
          '**OpenRouter — тоже получатель ПД.**\nЦепочка: вы → OpenRouter → провайдер.',
          '**Динамический список.**\nЕсли завтра.',
          '**Model ≠ provider.**\nПользователь выбирает модель.',
        ],
      },
      { kind: 'paragraph', text: 'Итог.' },
    ])
  })

  it('a list keeps the number it starts with', () => {
    expect(parseMarkdown('1. раз\n\nНе в списке.\n\n2. два\n3. три')).toEqual([
      { kind: 'list', ordered: true, items: ['раз'] },
      { kind: 'paragraph', text: 'Не в списке.' },
      { kind: 'list', ordered: true, start: 2, items: ['два', 'три'] },
    ])
  })

  it('an unindented line right under an item continues it; a new kind of list starts anew', () => {
    expect(parseMarkdown('- первый\nпродолжение\n\n- второй\n\n1. раз')).toEqual([
      { kind: 'list', ordered: false, items: ['первый продолжение', 'второй'] },
      { kind: 'list', ordered: true, items: ['раз'] },
    ])
  })

  it('a paragraph shows no leading spaces', () => {
    expect(parseMarkdown('  Абзац с отступом\n   и вторая строка')).toEqual([
      { kind: 'paragraph', text: 'Абзац с отступом и вторая строка' },
    ])
  })
})

describe('formulas (#1029)', () => {
  it('a formula on its own lines is a block of its own, between the paragraphs', () => {
    expect(
      parseMarkdown(
        'Число решений:\n\\[\nx_1+x_2+x_3+x_4 \\le 5.\n\\]\nОтвет:\n\n$$\\binom{15}{3}=455$$',
      ),
    ).toEqual([
      { kind: 'paragraph', text: 'Число решений:' },
      {
        kind: 'math',
        tex: 'x_1+x_2+x_3+x_4 \\le 5.',
        source: '\\[\nx_1+x_2+x_3+x_4 \\le 5.\n\\]',
      },
      { kind: 'paragraph', text: 'Ответ:' },
      { kind: 'math', tex: '\\binom{15}{3}=455', source: '$$\\binom{15}{3}=455$$' },
    ])
  })

  it('its lines are never a list, a heading or a rule', () => {
    expect(parseMarkdown('\\[\na\n- b\n# c\n---\n\\]')).toEqual([
      { kind: 'math', tex: 'a\n- b\n# c\n---', source: '\\[\na\n- b\n# c\n---\n\\]' },
    ])
  })

  it('a formula set apart inside a paragraph splits it', () => {
    expect(parseMarkdown('Итак \\[ a \\le b \\] и значит\n$$c$$ всё.')).toEqual([
      { kind: 'paragraph', text: 'Итак' },
      { kind: 'math', tex: 'a \\le b', source: '\\[ a \\le b \\]' },
      { kind: 'paragraph', text: 'и значит' },
      { kind: 'math', tex: 'c', source: '$$c$$' },
      { kind: 'paragraph', text: 'всё.' },
    ])
  })

  it('still being written: the source so far, marked open — and whole once closed', () => {
    expect(parseMarkdown('Имеем:\n\\[\nx_1 + x_2')).toEqual([
      { kind: 'paragraph', text: 'Имеем:' },
      { kind: 'math', tex: 'x_1 + x_2', source: '\\[\nx_1 + x_2', open: true },
    ])
    expect(parseMarkdown('Имеем:\n\\[\nx_1 + x_2\n\\]')).toEqual([
      { kind: 'paragraph', text: 'Имеем:' },
      { kind: 'math', tex: 'x_1 + x_2', source: '\\[\nx_1 + x_2\n\\]' },
    ])
  })

  it('code keeps its dollars and brackets', () => {
    expect(parseMarkdown('```sh\necho $HOME $x$\n\\[ a \\]\n```')).toEqual([
      { kind: 'code', language: 'sh', code: 'echo $HOME $x$\n\\[ a \\]' },
    ])
    expect(parseInline('`$x$` и $y$')).toEqual([
      { kind: 'code', text: '$x$' },
      { kind: 'text', text: ' и ' },
      { kind: 'math', text: 'y', display: false, source: '$y$' },
    ])
  })

  it('a formula inside a line is a piece of it; its marks are not emphasis', () => {
    expect(parseInline('При \\(x_1+\\dots+x_4=12\\) **ровно** $a*b*c$.')).toEqual([
      { kind: 'text', text: 'При ' },
      {
        kind: 'math',
        text: 'x_1+\\dots+x_4=12',
        display: false,
        source: '\\(x_1+\\dots+x_4=12\\)',
      },
      { kind: 'text', text: ' ' },
      { kind: 'bold', text: 'ровно' },
      { kind: 'text', text: ' ' },
      { kind: 'math', text: 'a*b*c', display: false, source: '$a*b*c$' },
      { kind: 'text', text: '.' },
    ])
  })

  it('prices and shell variables stay text', () => {
    const text = 'Стоит $5 and $10, а путь в $HOME.'
    expect(parseMarkdown(text)).toEqual([{ kind: 'paragraph', text }])
    expect(parseInline(text)).toEqual([{ kind: 'text', text }])
  })

  it('a list item and a table cell keep their formulas', () => {
    expect(parseMarkdown('- шаров \\(n=12\\)\n- коробок $k=4$')).toEqual([
      { kind: 'list', ordered: false, items: ['шаров \\(n=12\\)', 'коробок $k=4$'] },
    ])
    expect(columnWidths([['\\(x\\)'], ['abcdefghijkl']])).toEqual([12 * 9 + 24])
  })

  // #1038: the person's own message is shown as typed — formulas are for answers only.
  it('with formulas off, every delimiter is ordinary text', () => {
    const typed = 'Найди \\(x_1\\) и $y$:\n\n\\[ \\binom{15}{3} = 455 \\]\n\n$$x_1+x_2 \\le 5$$'
    expect(parseMarkdown(typed, { math: false })).toEqual([
      { kind: 'paragraph', text: 'Найди \\(x_1\\) и $y$:' },
      { kind: 'paragraph', text: '\\[ \\binom{15}{3} = 455 \\]' },
      { kind: 'paragraph', text: '$$x_1+x_2 \\le 5$$' },
    ])
    expect(parseInline('Найди \\(x_1\\) и $y$', { math: false })).toEqual([
      { kind: 'text', text: 'Найди \\(x_1\\) и $y$' },
    ])
    expect(parseMarkdown('\\[\nx_1 +', { math: false })).toEqual([
      { kind: 'paragraph', text: '\\[ x_1 +' },
    ])
  })

  // #1038 (D2, Android): a formula set apart inside a list item was drawn as a picture in the
  // item's line — taller than the line, it overprinted the text beside it and the next item.
  describe('a formula set apart inside other text stands on lines of its own', () => {
    const sum = '\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}'

    it('in a numbered list: the list is cut around it and goes on with the next number', () => {
      expect(
        parseMarkdown(
          `1. Сначала данные.\n2. Затем сумма по формуле: \\[ ${sum} \\]\n3. В конце сверка.`,
        ),
      ).toEqual([
        { kind: 'list', ordered: true, items: ['Сначала данные.', 'Затем сумма по формуле:'] },
        { kind: 'math', tex: sum, source: `\\[ ${sum} \\]`, indent: true },
        { kind: 'list', ordered: true, start: 3, items: ['В конце сверка.'] },
      ])
    })

    it('with text after it in the same item: that text goes on under it, in the item', () => {
      expect(parseMarkdown('4. до $$a$$ после и \\[b\\] конец\n5. дальше $x$')).toEqual([
        { kind: 'list', ordered: true, start: 4, items: ['до'] },
        { kind: 'math', tex: 'a', source: '$$a$$', indent: true },
        { kind: 'paragraph', text: 'после и', indent: true },
        { kind: 'math', tex: 'b', source: '\\[b\\]', indent: true },
        { kind: 'paragraph', text: 'конец', indent: true },
        { kind: 'list', ordered: true, start: 5, items: ['дальше $x$'] },
      ])
    })

    it('in a bulleted and a nested list, and as the whole item', () => {
      expect(parseMarkdown('- один\n  - вложенный: $$c$$\n- $$d$$\n- три')).toEqual([
        { kind: 'list', ordered: false, items: ['один', 'вложенный:'] },
        { kind: 'math', tex: 'c', source: '$$c$$', indent: true },
        { kind: 'list', ordered: false, items: [''] },
        { kind: 'math', tex: 'd', source: '$$d$$', indent: true },
        { kind: 'list', ordered: false, items: ['три'] },
      ])
    })

    it('a list without one, and a list of the person (formulas off), stay whole', () => {
      const list = '1. a \\(x\\)\n2. b \\[ c \\]'
      expect(parseMarkdown('1. a \\(x\\)\n2. b')).toEqual([
        { kind: 'list', ordered: true, items: ['a \\(x\\)', 'b'] },
      ])
      expect(parseMarkdown(list, { math: false })).toEqual([
        { kind: 'list', ordered: true, items: ['a \\(x\\)', 'b \\[ c \\]'] },
      ])
    })

    it('a quote and a table cell are cut the same way where they are drawn', () => {
      expect(splitDisplay('По теореме \\[ a^2+b^2=c^2 \\] для $n$ любого.')).toEqual([
        { kind: 'text', text: 'По теореме' },
        { kind: 'math', tex: 'a^2+b^2=c^2', source: '\\[ a^2+b^2=c^2 \\]' },
        { kind: 'text', text: 'для $n$ любого.' },
      ])
      expect(splitDisplay('только $x$ в строке')).toEqual([
        { kind: 'text', text: 'только $x$ в строке' },
      ])
      expect(splitDisplay('$$a$$')).toEqual([{ kind: 'math', tex: 'a', source: '$$a$$' }])
    })
  })
})
