import { describe, expect, it } from 'vitest'
import {
  dropMark,
  fieldPieces,
  findMarks,
  foldsPaste,
  insertMark,
  markAt,
  fileMark,
  lostMarks,
  pastedChunk,
  markLabel,
  markPieces,
  nextMarkNumber,
} from '../src/shared/chat/attachment-marks.ts'

describe('markLabel (#1146)', () => {
  it('names a picture, a file and a text block in the chat language', () => {
    expect(markLabel({ kind: 'image', n: 1 }, 'ru')).toBe('[Картинка 1]')
    expect(markLabel({ kind: 'file', n: 2, name: 'report.pdf' }, 'ru')).toBe('[Файл 2: report.pdf]')
    expect(markLabel({ kind: 'text', n: 3, lines: 120 }, 'ru')).toBe('[Текст 3: 120 строк]')
    expect(markLabel({ kind: 'text', n: 1, lines: 3 }, 'ru')).toBe('[Текст 1: 3 строки]')
    expect(markLabel({ kind: 'image', n: 1 }, 'en')).toBe('[Image 1]')
    expect(markLabel({ kind: 'text', n: 2, lines: 1 }, 'en')).toBe('[Text 2: 1 line]')
    expect(markLabel({ kind: 'quote', n: 5, lines: 2 }, 'ru')).toBe('[Цитата 5: 2 строки]')
    expect(findMarks('см. [Quote 1: 4 lines]')[0]).toMatchObject({ kind: 'quote', n: 1 })
  })

  it('keeps a file name from closing the mark early', () => {
    expect(markLabel({ kind: 'file', n: 1, name: 'a]b\nc.txt' }, 'en')).toBe('[File 1: a)b c.txt]')
  })
})

describe('findMarks', () => {
  it('finds marks of either language with their place and number', () => {
    const text = 'Сравни [Картинка 1] и [Image 2], вот лог [Текст 3: 40 строк].'
    expect(findMarks(text)).toEqual([
      { start: 7, end: 19, n: 1, kind: 'image', label: '[Картинка 1]' },
      { start: 22, end: 31, n: 2, kind: 'image', label: '[Image 2]' },
      { start: 41, end: 60, n: 3, kind: 'text', label: '[Текст 3: 40 строк]', detail: '40 строк' },
    ])
  })

  it('leaves a Markdown link and plain brackets alone', () => {
    expect(findMarks('[Файл 1](https://x.y) [заметка] [Картинка]')).toEqual([])
  })
})

describe('markPieces', () => {
  it('splits text into words and the marks that have an attachment', () => {
    expect(markPieces('до [Картинка 1] после [Картинка 9]', new Set([1]))).toEqual([
      { kind: 'text', text: 'до ' },
      { kind: 'mark', n: 1, mark: 'image', label: '[Картинка 1]' },
      { kind: 'text', text: ' после [Картинка 9]' },
    ])
  })
})

describe('nextMarkNumber', () => {
  it('takes the lowest number no attachment holds', () => {
    expect(nextMarkNumber([])).toBe(1)
    expect(nextMarkNumber([1, 2])).toBe(3)
    expect(nextMarkNumber([1, 3])).toBe(2)
  })
})

describe('insertMark', () => {
  it('puts the mark at the caret with a space around it where words touch', () => {
    expect(insertMark('глянь сюда', 6, '[Картинка 1]')).toEqual({
      text: 'глянь [Картинка 1] сюда',
      caret: 19,
    })
    expect(insertMark('', 0, '[Картинка 1]')).toEqual({ text: '[Картинка 1] ', caret: 13 })
    expect(insertMark('текст', 5, '[Файл 1: a.pdf]')).toEqual({
      text: 'текст [Файл 1: a.pdf] ',
      caret: 22,
    })
  })
})

describe('dropMark', () => {
  it('takes the mark and one space beside it out of the text', () => {
    expect(dropMark('глянь [Картинка 1] сюда', 1)).toBe('глянь сюда')
    expect(dropMark('[Картинка 1] сюда', 1)).toBe('сюда')
    expect(dropMark('[Image 2] и [Картинка 1]', 1)).toBe('[Image 2] и')
  })

  it('leaves a text without that mark as it is', () => {
    expect(dropMark('просто текст', 1)).toBe('просто текст')
  })
})

describe('foldsPaste', () => {
  it('folds three lines or more than the character threshold', () => {
    expect(foldsPaste('a\nb\nc')).toBe(true)
    expect(foldsPaste('x'.repeat(151))).toBe(true)
    expect(foldsPaste('one line')).toBe(false)
    expect(foldsPaste('a\nb')).toBe(false)
  })

  it('takes the thresholds from settings', () => {
    expect(foldsPaste('a\nb', { lines: 2, chars: 1000 })).toBe(true)
    expect(foldsPaste('x'.repeat(20), { lines: 10, chars: 10 })).toBe(true)
  })
})

describe('markAt', () => {
  it('reads the mark that starts at the place, and nothing elsewhere', () => {
    const text = 'см. [Файл 2: a.pdf]'
    expect(markAt(text, 4)).toEqual({
      start: 4,
      end: 19,
      n: 2,
      kind: 'file',
      label: '[Файл 2: a.pdf]',
      detail: 'a.pdf',
    })
    expect(markAt(text, 0)).toBeNull()
    expect(markAt(text, 5)).toBeNull()
  })
})

describe('fileMark', () => {
  it('reads a sent file’s mention as its mark; an @-mention or nothing is none', () => {
    expect(fileMark({ start: 3, end: 15, text: '[Картинка 1]' })).toMatchObject({
      n: 1,
      kind: 'image',
    })
    expect(fileMark({ start: 0, end: 6, text: '@a.png' })).toBeNull()
    expect(fileMark(undefined)).toBeNull()
    expect(fileMark({ text: '[Картинка 1] и ещё' })).toBeNull()
  })
})

describe('lostMarks', () => {
  it('names the attachments whose marks the text no longer has', () => {
    const held = [{ id: 'a', mark: 1 }, { id: 'b', mark: 2 }, { id: 'c' }]
    expect(lostMarks('только [Картинка 2]', held)).toEqual(['a'])
    expect(lostMarks('[Картинка 1] [Картинка 2]', held)).toEqual([])
  })
})

describe('pastedChunk', () => {
  it('finds the one run of text put in at once, with its place', () => {
    expect(pastedChunk('ab', 'aXYZb')).toEqual({ at: 1, text: 'XYZ' })
    expect(pastedChunk('', 'hello')).toEqual({ at: 0, text: 'hello' })
    expect(pastedChunk('abc', 'ab')).toBeNull()
    expect(pastedChunk('abc', 'abX')).toEqual({ at: 2, text: 'X' })
  })
})

describe('fieldPieces (#1309)', () => {
  const held = new Set([1, 2])
  const shape = (text: string) => fieldPieces(text, held).map((p) => [fieldWords(p), p.leads])
  const fieldWords = (p: ReturnType<typeof fieldPieces>[number]) =>
    p.kind === 'mark' ? p.label : p.text

  it('cuts the words after a mark where the next paragraph begins', () => {
    expect(shape('[Картинка 1] nuts\nsend\nthis')).toEqual([
      ['[Картинка 1]', true],
      [' nuts\n', false],
      ['send\nthis', true],
    ])
  })

  it('leaves a paragraph without a line break in one piece', () => {
    expect(shape('look at [Картинка 1] here')).toEqual([
      ['look at ', true],
      ['[Картинка 1]', false],
      [' here', false],
    ])
  })

  it('a mark that begins a paragraph leads it', () => {
    expect(shape('one\n[Картинка 1]\n[Картинка 2]')).toEqual([
      ['one\n', true],
      ['[Картинка 1]', true],
      ['\n', false],
      ['[Картинка 2]', true],
    ])
  })

  it.each([
    '',
    '\n',
    '[Картинка 1]',
    'a [Картинка 1]\n\nb [Картинка 2] c\nd\ne',
    '\n[Картинка 1]\n',
  ])('keeps every letter of %j, and every paragraph has a piece that leads it', (text) => {
    const starts: number[] = []
    let at = 0
    for (const piece of fieldPieces(text, held)) {
      const words = fieldWords(piece)
      expect(piece.leads).toBe(at === 0 || text[at - 1] === '\n')
      // Only a piece that leads may run over into the next paragraph.
      if (!piece.leads) expect(words.slice(0, -1)).not.toContain('\n')
      if (piece.leads) starts.push(at)
      at += words.length
    }
    expect(at).toBe(text.length)
    expect(starts[0] ?? 0).toBe(0)
  })
})
