// @vitest-environment jsdom
// Message queue on the phone (#812): while the agent works the composer keeps «send» next to
// «stop» — the message waits for the end of the turn; what waits is listed above the composer,
// each can be dropped or sent at once.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ICON_NAMES, NativeProvider, type IconSet } from '../src/native/index.ts'
import { SessionScreen, type SessionScreenProps } from '../src/native/screens/buffcode/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet

const base: SessionScreenProps = {
  install: {
    id: 'm',
    name: 'Mac',
    kind: 'machine',
    status: { kind: 'online' },
  } as SessionScreenProps['install'],
  status: { kind: 'online' } as SessionScreenProps['status'],
  session: { id: 's', projectId: 'p', title: 'Сессия', origin: 'phone', when: '', group: 'today' },
  project: { id: 'p', name: 'proj', path: '/p', sessions: 1 },
  items: [],
}

// CO-07 (#972): one button at the end of the box, and it says what a press does — since #1072 a
// circle with the clock, «В очередь» in its name.
test('while the agent works a typed message goes «В очередь»', () => {
  const onSend = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen {...base} running prompt="и ещё тесты" onSend={onSend} />
    </NativeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'В очередь' }))
  expect(onSend).toHaveBeenCalledTimes(1)
  // Not two buttons side by side: the stop comes back once the box is empty.
  expect(screen.queryByRole('button', { name: 'Остановить' })).toBeNull()
})

test('an empty box while the agent works offers «stop», and nothing to queue', () => {
  const onStop = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen {...base} running prompt="" onStop={onStop} />
    </NativeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Остановить' }))
  expect(onStop).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole('button', { name: 'В очередь' })).toBeNull()
})

test('the queued messages are listed; one is dropped, another sent at once', () => {
  const onCancel = vi.fn()
  const onSendNow = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen
        {...base}
        running
        queued={[
          { id: 'q1', text: 'и ещё тесты', files: 0 },
          { id: 'q2', text: '', files: 2 },
        ]}
        onQueuedCancel={onCancel}
        onQueuedSend={onSendNow}
      />
    </NativeProvider>,
  )
  expect(screen.getByText(/^В очереди: 2 · /)).toBeTruthy()
  expect(screen.getByText('и ещё тесты')).toBeTruthy()
  expect(screen.getByText('Файлов: 2')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Вернуть в поле: и ещё тесты' }))
  expect(onCancel).toHaveBeenCalledWith('q1')
  fireEvent.click(screen.getByRole('button', { name: /^Отправить сейчас.*: Файлов: 2$/ }))
  expect(onSendNow).toHaveBeenCalledWith('q2')
})

// #1292: written without internet, it waits for the network, not for the turn.
test('a message waiting for the internet can be taken back; there is no «send now»', () => {
  const onCancel = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen
        {...base}
        queued={[{ id: 'o1', text: 'из метро', files: 0, offline: true }]}
        onQueuedCancel={onCancel}
      />
    </NativeProvider>,
  )
  screen.getByText('В очереди: 1 · уйдёт, когда появится интернет')
  expect(screen.queryByRole('button', { name: /^Отправить сейчас/ })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Вернуть в поле: из метро' }))
  expect(onCancel).toHaveBeenCalledWith('o1')
})

test('nothing waits — no queue block', () => {
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen {...base} running queued={[]} />
    </NativeProvider>,
  )
  expect(screen.queryByText(/В очереди/)).toBeNull()
})

// #972 (SE-02, R2-14): the plan's limit is said in the chat; used up, a typed message stays in
// the box and is not taken.
test('a used-up limit is said over the composer and holds the send', () => {
  const onSend = vi.fn()
  const onLimitUsage = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen
        {...base}
        prompt="ещё вопрос"
        onSend={onSend}
        limit={{
          text: 'Пятичасовой лимит исчерпан — обновится в 12:30',
          lead: 'Ответ…',
          closed: true,
        }}
        onLimitUsage={onLimitUsage}
      />
    </NativeProvider>,
  )
  expect(screen.getByText('Пятичасовой лимит исчерпан — обновится в 12:30')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Отправить' }).getAttribute('aria-disabled')).toBe(
    'true',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Использование' }))
  expect(onLimitUsage).toHaveBeenCalledTimes(1)
  expect(onSend).not.toHaveBeenCalled()
})

// C6-01: while a queued message is on its way to the machine the button under the person's new
// text still queues (and waits) — it must not become «Стоп», whose press ends the answer.
test('a send on its way keeps the queue button, waiting — never «Стоп»', () => {
  const onSend = vi.fn()
  const onStop = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen {...base} running sending prompt="и ещё" onSend={onSend} onStop={onStop} />
    </NativeProvider>,
  )
  expect(screen.queryByRole('button', { name: 'Остановить' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'В очередь' }))
  expect(onSend).not.toHaveBeenCalled()
  expect(onStop).not.toHaveBeenCalled()
})

test('with nothing typed a running chat offers «Стоп», sending or not', () => {
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen {...base} running sending prompt="" />
    </NativeProvider>,
  )
  expect(screen.getByRole('button', { name: 'Остановить' })).toBeTruthy()
})

// C7-04: the same on a used-up limit — text under the button, the button is not «Стоп».
test('a closed limit dims the queue button under typed text — never «Стоп»', () => {
  const onSend = vi.fn()
  const onStop = vi.fn()
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen
        {...base}
        running
        prompt="и ещё"
        limit={{ text: 'Лимит исчерпан', closed: true }}
        onSend={onSend}
        onStop={onStop}
      />
    </NativeProvider>,
  )
  expect(screen.queryByRole('button', { name: 'Остановить' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'В очередь' }))
  expect(onSend).not.toHaveBeenCalled()
  expect(onStop).not.toHaveBeenCalled()
})

// #1297: «Сейчас» took the message off the strip, and until the agent's next step it was nowhere.
test('a message sent into the running turn stands in the chat, said to be not read yet', () => {
  render(
    <NativeProvider icons={icons} locale="ru">
      <SessionScreen
        {...base}
        running
        sent={[
          { id: 'q1', text: 'Проверь ещё и логин', files: 0 },
          { id: 'q2', text: '', files: 2 },
        ]}
      />
    </NativeProvider>,
  )
  expect(screen.getByText('Проверь ещё и логин')).toBeTruthy()
  expect(screen.getByText('Файлов: 2')).toBeTruthy()
  expect(screen.getAllByText('Отправлено · агент ещё не прочитал')).toHaveLength(2)
  // It is no longer in the queue: nothing there to send or to take back.
  expect(screen.queryByRole('button', { name: /Отправить сейчас/ })).toBeNull()
})
