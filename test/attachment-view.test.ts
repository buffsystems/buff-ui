import { describe, expect, it } from 'vitest'
import { expandMark, markUnder, viewOf } from '../src/shared/chat/attachment-view.ts'

describe('viewOf (#1201)', () => {
  it('shows a picture large', () => {
    expect(viewOf('image/png', 'a.png')).toBe('picture')
  })
  it('reads text files and the formats that are text inside', () => {
    expect(viewOf('text/plain', 'notes')).toBe('text')
    expect(viewOf('text/markdown; charset=utf-8', 'a.md')).toBe('text')
    expect(viewOf('application/json', 'data.json')).toBe('text')
    expect(viewOf('application/x-yaml', 'ci.yml')).toBe('text')
    expect(viewOf('application/xml', 'a.xml')).toBe('text')
    expect(viewOf('application/javascript', 'a.js')).toBe('text')
  })
  it('knows a text file by its name when the type says only bytes', () => {
    expect(viewOf('application/octet-stream', 'main.ts')).toBe('text')
    expect(viewOf(undefined, 'Dockerfile')).toBe('text')
    expect(viewOf('', 'run.SH')).toBe('text')
  })
  it('names any other file without opening it', () => {
    expect(viewOf('application/pdf', 'report.pdf')).toBe('file')
    expect(viewOf('application/zip', 'a.zip')).toBe('file')
    expect(viewOf('application/octet-stream', 'blob')).toBe('file')
  })
})

describe('markUnder (#1201)', () => {
  const text = 'see [Текст 1: 5 строк] and [Картинка 2]'
  it('gives the mark a press landed inside', () => {
    expect(markUnder(text, 8, new Set([1, 2]))).toBe(1)
    expect(markUnder(text, 30, new Set([1, 2]))).toBe(2)
  })
  it('leaves the caret beside a mark to the typing', () => {
    expect(markUnder(text, 4, new Set([1, 2]))).toBeNull()
    expect(markUnder(text, 22, new Set([1, 2]))).toBeNull()
    expect(markUnder(text, 2, new Set([1, 2]))).toBeNull()
  })
  it('takes no hand-typed mark no attachment holds', () => {
    expect(markUnder(text, 8, new Set([2]))).toBeNull()
  })
})

describe('expandMark (#1201)', () => {
  it('puts the text where its mark stood, the caret after it', () => {
    expect(expandMark('look [Текст 1: 3 строки] please', 1, 'a\nb\nc')).toEqual({
      text: 'look a\nb\nc please',
      caret: 10,
    })
  })
  it('puts the text at the end when the mark was erased', () => {
    expect(expandMark('look', 1, 'a\nb')).toEqual({ text: 'look\n\na\nb', caret: 9 })
  })
  it('puts it alone in an empty box', () => {
    expect(expandMark('', 3, 'a\nb')).toEqual({ text: 'a\nb', caret: 3 })
  })
  it('leaves other marks in place', () => {
    expect(expandMark('[Картинка 1] [Text 2: 2 lines]', 2, 'x\ny').text).toBe('[Картинка 1] x\ny')
  })
})
