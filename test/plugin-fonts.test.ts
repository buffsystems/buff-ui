// The app's fonts for a chat plugin's frame (#595): a face becomes a rule whose source is data.
import { expect, test } from 'vitest'
import { faceRule } from '../src/react/plugin/fonts.ts'

test('a face keeps its family, weight range and style; its file is data', () => {
  expect(
    faceRule({
      family: 'Geist',
      weight: '100 900',
      style: 'normal',
      mime: 'font/woff2',
      base64: 'AAAA',
    }),
  ).toBe(
    "@font-face{font-family:'Geist';src:url(data:font/woff2;base64,AAAA);font-weight:100 900;font-style:normal}",
  )
})

test('a family name cannot break out of its quotes', () => {
  expect(
    faceRule({ family: "A';}x{", weight: '', style: '', mime: 'font/woff2', base64: 'AA' }),
  ).toContain("font-family:'A;}x{';")
})
