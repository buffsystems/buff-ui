// @vitest-environment jsdom
// #1078: the transcript names a request's files without their bytes; the host hands them with the
// whole message — a picture when its tile is shown, any other file when it is opened.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { ChatHostProvider, TurnView, type ChatHost } from '../src/react/index.ts'
import { chatWords, foldChat, type MessageRec, type Turn } from '../src/shared/chat/index.ts'

afterEach(cleanup)

const held = [
  { mime: 'image/png', name: 'схема.png', size: 8, withheld: true },
  { mime: 'application/pdf', name: 'отчёт.pdf', size: 3, withheld: true },
]
const whole = [
  { mime: 'image/png', name: 'схема.png', data: 'iVBORw0KGgo=' },
  { mime: 'application/pdf', name: 'отчёт.pdf', data: 'JVBE' },
]
const chat: MessageRec[] = [
  { type: 'user', id: 'u1', text: 'Сверь', files: held, time: { created: 0 } } as MessageRec,
  { type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: 1 } },
]
const turnOf = (messages: MessageRec[]): Turn => {
  const row = foldChat(messages, { running: false, waiting: false }).find((r) => r.kind === 'turn')
  if (row?.kind !== 'turn') throw new Error('no turn')
  return row.turn
}
const wrap = (children: ReactNode, more: Partial<ChatHost>) => (
  <ChatHostProvider host={{ t: chatWords('ru'), locale: 'ru', ...more }}>
    {children}
  </ChatHostProvider>
)
const view = () => (
  <TurnView
    turn={turnOf(chat)}
    last
    now={1}
    density="normal"
    busy={false}
    previousModel={undefined}
    actions={{}}
    links={null}
  />
)

test('a held-back picture is asked for with its message once and shows itself', async () => {
  const wholeFiles = vi.fn(async () => whole)
  const { container } = render(wrap(view(), { wholeFiles }))
  await waitFor(() =>
    expect(container.querySelector('img[src="data:image/png;base64,iVBORw0KGgo="]')).toBeTruthy(),
  )
  expect(wholeFiles).toHaveBeenCalledTimes(1)
  expect(wholeFiles).toHaveBeenCalledWith('u1')
})

test('a held-back file is fetched when opened and saved from its preview (#1201)', async () => {
  const saveFile = vi.fn()
  const wholeFiles = vi.fn(async () => whole)
  render(wrap(view(), { wholeFiles, saveFile }))
  fireEvent.click(await screen.findByRole('button', { name: /отчёт\.pdf/ }))
  fireEvent.click(await screen.findByRole('button', { name: 'Скачать' }))
  await waitFor(() => expect(saveFile).toHaveBeenCalledTimes(1))
  expect(saveFile.mock.calls[0]![1]).toBe('отчёт.pdf')
})

test('without the host’s whole files a held-back file is only named', () => {
  render(wrap(view(), {}))
  expect(screen.getByText('отчёт.pdf')).toBeTruthy()
})
