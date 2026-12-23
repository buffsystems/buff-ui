// @vitest-environment jsdom
// Buff Code on the phone (#652): the agent's questions one at a time — a pick does not carry over.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ICON_NAMES, NativeProvider, SessionScreen, type IconSet } from '../src/native/index.ts'
import { TimelinePart } from '../src/native/screens/buffcode/timeline-parts.tsx'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)
const install = {
  id: 'm',
  kind: 'machine' as const,
  name: 'laptop',
  status: { kind: 'online' as const },
  attention: 0,
}

const two = [
  { text: 'Какая база?', options: [{ value: 'pg', label: 'Postgres' }] },
  { text: 'Какой кэш?', options: [{ value: 'redis', label: 'Redis' }] },
]
const chat = (
  onReply?: (answers: string[][]) => void,
  dock: { questions?: typeof two; id?: string; onQuestionDismiss?: () => void } = {},
) =>
  wrap(
    <SessionScreen
      install={install}
      status={install.status}
      session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
      project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
      items={[]}
      dock={{ kind: 'question', questions: dock.questions ?? two }}
      {...(dock.id ? { dockId: dock.id } : {})}
      {...(onReply ? { onReply } : {})}
      {...(dock.onQuestionDismiss ? { onQuestionDismiss: dock.onQuestionDismiss } : {})}
    />,
  )
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const off = (name: string) =>
  screen.getByRole('button', { name }).getAttribute('aria-disabled') === 'true'

test('the second question starts without the first one’s pick; the answers go together', () => {
  const reply = vi.fn()
  render(chat(reply))
  fireEvent.click(screen.getByText('Postgres'))
  press('Далее')
  expect(off('Ответить')).toBe(true)
  fireEvent.click(screen.getByText('Redis'))
  press('Ответить')
  expect(reply.mock.calls).toEqual([[[['pg'], ['redis']]]])
})

test('the arrows look ahead without an answer and lead back to the one given (#1240)', () => {
  const reply = vi.fn()
  render(chat(reply))
  expect(off('Предыдущий вопрос')).toBe(true)
  press('Следующий вопрос')
  expect(screen.getByText('Какой кэш?')).toBeTruthy()
  expect(off('Следующий вопрос')).toBe(true)
  fireEvent.change(screen.getByLabelText('Свой ответ'), { target: { value: 'memcached' } })
  press('Предыдущий вопрос')
  fireEvent.click(screen.getByText('Postgres'))
  press('Следующий вопрос')
  expect(screen.getByDisplayValue('memcached')).toBeTruthy()
  press('Ответить')
  expect(reply).toHaveBeenCalledWith([['pg'], ['memcached']])
})

test('«Reply» with a question left out opens it instead of sending (#1240)', () => {
  const reply = vi.fn()
  render(chat(reply))
  press('Следующий вопрос')
  fireEvent.click(screen.getByText('Redis'))
  press('Ответить')
  expect(reply).not.toHaveBeenCalled()
  expect(screen.getByText('Какая база?')).toBeTruthy()
  expect(screen.getByText('На этот вопрос ещё нет ответа.')).toBeTruthy()
  fireEvent.click(screen.getByText('Postgres'))
  expect(screen.queryByText('На этот вопрос ещё нет ответа.')).toBeNull()
  press('Ответить')
  expect(reply).toHaveBeenCalledWith([['pg'], ['redis']])
})

test('an option picked after an own answer is the answer; the typed text stays', () => {
  const reply = vi.fn()
  render(chat(reply, { questions: two.slice(0, 1) }))
  fireEvent.change(screen.getByLabelText('Свой ответ'), { target: { value: 'sqlite' } })
  fireEvent.click(screen.getByText('Postgres'))
  expect(screen.getByDisplayValue('sqlite')).toBeTruthy()
  press('Ответить')
  expect(reply).toHaveBeenCalledWith([['pg']])
})

test('a dock folds to a line and opens with the answers as they were (#1240)', () => {
  render(chat())
  fireEvent.click(screen.getByText('Postgres'))
  press('Следующий вопрос')
  press('Свернуть и читать чат')
  expect(screen.queryByText('Redis')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Ответить' })).toBeNull()
  expect(screen.getByText('Какой кэш?')).toBeTruthy()
  press(/^Развернуть/)
  expect(screen.getByText('Redis')).toBeTruthy()
  press('Предыдущий вопрос')
  expect(screen.getByRole('radio', { name: /Postgres/ }).getAttribute('aria-checked')).toBe('true')
})

test('unsent answers outlive the dock: another ask or another chat took its place (#1240)', () => {
  const view = render(chat(undefined, { id: 'form-kept' }))
  fireEvent.click(screen.getByText('Postgres'))
  press('Далее')
  view.unmount()
  const reply = vi.fn()
  render(chat(reply, { id: 'form-kept' }))
  fireEvent.click(screen.getByText('Redis'))
  press('Ответить')
  expect(reply).toHaveBeenCalledWith([['pg'], ['redis']])
})

test('«Dismiss» declines the questions; without a way to decline there is no button (#1240)', () => {
  const dismiss = vi.fn()
  const view = render(chat(undefined, { onQuestionDismiss: dismiss }))
  press('Пропустить')
  expect(dismiss).toHaveBeenCalledTimes(1)
  view.unmount()
  render(chat())
  expect(screen.queryByRole('button', { name: 'Пропустить' })).toBeNull()
})

test('an MCP form hands on what was filled in', () => {
  const sent: unknown[] = []
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[]}
        dock={{
          kind: 'mcp',
          request: {
            server: 'jira',
            message: 'Войдите',
            fields: [
              { key: 'user', kind: 'text', label: 'Логин' },
              { key: 'remember', kind: 'switch', label: 'Запомнить' },
              {
                key: 'site',
                kind: 'select',
                label: 'Сайт',
                options: [
                  { value: 'a', label: 'a' },
                  { value: 'b', label: 'b' },
                ],
              },
            ],
          },
        }}
        onMcpSend={(v) => sent.push(v)}
      />,
    ),
  )
  fireEvent.change(screen.getAllByRole('textbox').at(0)!, { target: { value: 'ivan' } })
  fireEvent.click(screen.getByText('Запомнить'))
  fireEvent.click(screen.getByText('b'))
  fireEvent.click(screen.getByRole('button', { name: /Отправить|Send/ }))
  expect(sent).toEqual([{ user: 'ivan', remember: true, site: 'b' }])
})

// #708: a file the agent handed over — a card in the timeline; a tap asks the app to open it.
test('a file from the agent is a card that opens', () => {
  const opened: string[] = []
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[
          {
            kind: 'file',
            id: 'f',
            path: 'docs/Программа.docx',
            name: 'Программа.docx',
            mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            bytes: 12 * 1024,
            note: 'Черновик программы',
          },
        ]}
        onOpenSent={(file) => opened.push(file.path)}
      />,
    ),
  )
  expect(screen.getByText('Черновик программы')).toBeTruthy()
  expect(screen.getByText(/12 КБ/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Файл для вас: Программа\.docx/ }))
  expect(opened).toEqual(['docs/Программа.docx'])
})

// #710: an open file the app cannot draw itself — the host's preview, a document card, or loading.
const files = (openFile: Parameters<typeof SessionScreen>[0]['openFile'], onShare?: () => void) => (
  <SessionScreen
    install={install}
    status={install.status}
    session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
    project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
    items={[]}
    view="files"
    openFile={openFile}
    onShareFile={onShare}
  />
)

test('a document shows the host preview, else a card that opens it elsewhere', () => {
  const shared: number[] = []
  render(wrap(files({ path: 'a.docx', content: '', preview: <span>превью документа</span> })))
  expect(screen.getByText('превью документа')).toBeTruthy()
  cleanup()
  render(
    wrap(
      files(
        { path: 'a.docx', content: '', binary: { mime: 'application/pdf', bytes: 3 * 1024 } },
        () => shared.push(1),
      ),
    ),
  )
  expect(screen.queryByText(/application\/pdf/)).toBeNull()
  expect(screen.getByText(/3 КБ/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Открыть в/ }))
  expect(shared).toEqual([1])
  cleanup()
  const previewed: number[] = []
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[]}
        view="files"
        openFile={{ path: 'a.docx', content: '', binary: { mime: 'application/pdf', bytes: 3 } }}
        onPreviewFile={() => previewed.push(1)}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: /^Просмотр$/ }))
  expect(previewed).toEqual([1])
  cleanup()
  render(wrap(files({ path: 'a.docx', content: '', loading: true })))
  expect(screen.getAllByLabelText(/Загрузка|Loading/).length).toBeGreaterThan(0)
})

// #711: a goal/workflow notice shows its label and what happened; the goal bar drives the goal.
test('a service notice shows its label and summary', () => {
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[{ kind: 'notice', id: 'n', label: 'Цель', summary: 'Все тесты зелёные' }]}
      />,
    ),
  )
  expect(screen.getByText('Цель')).toBeTruthy()
  expect(screen.getByText('Все тесты зелёные')).toBeTruthy()
})

test('the goal bar shows the goal and drives pause and reset', () => {
  const acts: string[] = []
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[]}
        goal={{
          line: 'Цель · итерация 2 · идёт: Тесты',
          reason: '2 теста красные',
          status: 'active',
        }}
        onGoalPause={() => acts.push('pause')}
        onGoalResume={() => acts.push('resume')}
        onGoalClear={() => acts.push('clear')}
      />,
    ),
  )
  expect(screen.getByText('Цель · итерация 2 · идёт: Тесты')).toBeTruthy()
  // The comment and its hidden measuring copy (#1020).
  expect(screen.getAllByText('2 теста красные')).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: /Пауза|Pause/ }))
  fireEvent.click(screen.getByRole('button', { name: /Сбросить|Reset/ }))
  expect(acts).toEqual(['pause', 'clear'])
})

// #1020: a long check comment takes two lines; a tap shows it whole and folds it back.
test("the goal bar folds the check's comment to two lines and opens it on a tap", () => {
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[]}
        goal={{
          line: 'Цель · итерация 4 · идёт: План',
          reason: 'План есть, цель не достигнута',
          status: 'active',
        }}
      />,
    ),
  )
  const comment = screen.getByRole('button', { name: 'Развернуть комментарий' })
  expect(comment.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(comment)
  const opened = screen.getByRole('button', { name: 'Свернуть комментарий' })
  expect(opened.getAttribute('aria-expanded')).toBe('true')
  fireEvent.click(opened)
  expect(screen.getByRole('button', { name: 'Развернуть комментарий' })).toBeTruthy()
})

// #1004: the bar opens the goal's whole task, as the person set it.
test('the goal bar opens the whole task in a sheet', () => {
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[]}
        goal={{
          line: 'Цель · итерация 1 · идёт: прорабатывай…',
          text: 'Прорабатывай командой консультантов **стратегию** запуска до конца',
          status: 'active',
        }}
      />,
    ),
  )
  expect(screen.queryByText(/до конца/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /^(Задача|Task)$/ }))
  expect(screen.getByText(/Задача цели|The goal’s task/)).toBeTruthy()
  expect(document.body.textContent).toContain('стратегию запуска до конца')
  expect(document.body.textContent).not.toContain('**')
})

test("the running turn's line says what is being done and carries the screen's clock", () => {
  const props = {
    install,
    status: install.status,
    session: {
      id: 's',
      projectId: 'p',
      title: 'S',
      origin: 'phone' as const,
      when: '',
      group: 'today' as const,
    },
    project: { id: 'p', name: 'shop', path: '/w', sessions: 1 },
    running: true,
  }
  const turn = { kind: 'activity' as const, id: 'u:activity', line: 'Работает', rows: [] }
  const { rerender } = render(
    wrap(
      <SessionScreen
        {...props}
        items={[{ ...turn, state: 'running', doing: 'Читает a.txt' }]}
        working={{ elapsed: '0:42' }}
      />,
    ),
  )
  // Running, the line is what is being done and the clock beside it (#1024); «Работает» is said.
  expect(screen.getByText('Читает a.txt')).toBeTruthy()
  expect(screen.getByText('0:42')).toBeTruthy()
  expect(screen.getByLabelText('Работает: Читает a.txt')).toBeTruthy()
  // Once the turn is over the line is the host's words alone: the clock is not appended.
  rerender(
    wrap(
      <SessionScreen
        {...props}
        running={false}
        items={[{ ...turn, state: 'done', line: 'Работал 43 с · 2 шага' }]}
        working={{ elapsed: '0:43' }}
      />,
    ),
  )
  expect(screen.getByText('Работал 43 с · 2 шага')).toBeTruthy()
})

// #929: a failed turn reads in words; the original text is folded under «Технические детали».
test('an error card says what to do and keeps the raw words under the details', () => {
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        running={false}
        items={[
          {
            kind: 'error',
            id: 'e',
            text: 'Модель недоступна: проверьте, что сервер запущен.',
            details: 'provider.transport: ConnectionRefused: Unable to connect.',
          },
        ]}
      />,
    ),
  )
  expect(screen.getByText('Модель недоступна: проверьте, что сервер запущен.')).toBeTruthy()
  expect(screen.queryByText(/ConnectionRefused/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Технические детали' }))
  expect(screen.getByText(/ConnectionRefused/)).toBeTruthy()
})

// #972 (CH-03), #1033: a picture the agent made is shown in the chat — a tile, with no card under it.
test('a sent picture that has been read is shown; pressing it opens the file', () => {
  const opened: string[] = []
  render(
    wrap(
      <TimelinePart
        item={{
          kind: 'file',
          id: 'f',
          path: 'out/logo.png',
          name: 'logo.png',
          mime: 'image/png',
          bytes: 2048,
          preview: 'data:image/png;base64,AAAA',
        }}
        onOpenSent={(sent) => opened.push(sent.path)}
      />,
    ),
  )
  expect(screen.queryByLabelText('Файл для вас: logo.png')).toBeNull()
  fireEvent.click(screen.getByLabelText('Открыть картинку: logo.png'))
  expect(opened).toEqual(['out/logo.png'])
})

test('a sent picture not read yet is its card alone', () => {
  render(
    wrap(
      <TimelinePart
        item={{
          kind: 'file',
          id: 'f',
          path: 'out/logo.png',
          name: 'logo.png',
          mime: 'image/png',
          bytes: 2048,
        }}
      />,
    ),
  )
  expect(screen.getAllByLabelText('Файл для вас: logo.png').length).toBe(1)
})

test('a helper’s read-only chat still answers what the helper waits for (#1018)', () => {
  const got: string[] = []
  const helper = (dock?: { kind: 'permission'; request: { title: string; patterns: string[] } }) =>
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 'h', projectId: 'p', title: 'H', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[]}
        readOnly
        {...(dock ? { dock } : {})}
        onDecide={(decision) => got.push(decision)}
      />,
    )
  const { rerender } = render(
    helper({ kind: 'permission', request: { title: 'Команда', patterns: ['ls -la /etc'] } }),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Разрешить' }))
  expect(got).toEqual(['once'])
  expect(screen.queryByText(/Отвечает чат, который его вызвал/)).toBeNull()
  rerender(helper())
  expect(screen.getByText(/Отвечает чат, который его вызвал/)).toBeTruthy()
})

// #1066: the chat's place is read over it on every client — the project, then the machine; a
// chat outside projects names the machine alone. The cloud names its projects too.
test('the chat names its project over it, on a computer and in the cloud', () => {
  const chat = {
    id: 's',
    projectId: 'p',
    title: 'S',
    origin: 'phone',
    when: '',
    group: 'today',
  } as const
  const cloud = { ...install, name: 'Облако Buff', cloud: true }
  const view = render(
    wrap(
      <SessionScreen
        install={cloud}
        status={cloud.status}
        session={chat}
        project={{ id: 'p', name: 'Сайт кофейни', path: '/w', sessions: 1 }}
        items={[]}
      />,
    ),
  )
  expect(screen.getByText('Сайт кофейни · Облако Buff')).toBeTruthy()
  view.rerender(
    wrap(
      <SessionScreen
        install={cloud}
        status={cloud.status}
        session={chat}
        project={{ id: 'p', name: '', path: '', sessions: 0 }}
        items={[]}
      />,
    ),
  )
  expect(screen.getByText('Облако Buff')).toBeTruthy()
})

// #1092: while a cloud machine wakes, a message still goes — the service keeps it until the machine
// is up. The screen that says so keeps the box and the send; otherwise a waking machine takes none.
test('a waking cloud machine still takes a message where the screen allows it', () => {
  const chat = {
    id: 's',
    projectId: 'p',
    title: 'S',
    origin: 'phone',
    when: '',
    group: 'today',
  } as const
  const waking = { kind: 'cloud' as const, state: 'waking' as const }
  const cloud = { ...install, name: 'Buff', cloud: true, status: waking }
  const sent: string[] = []
  const view = render(
    wrap(
      <SessionScreen
        install={cloud}
        status={waking}
        session={chat}
        project={{ id: 'p', name: '', path: '', sessions: 0 }}
        items={[]}
        prompt="Ещё вопрос"
        writeWhileWaking
        onSend={() => sent.push('sent')}
      />,
    ),
  )
  fireEvent.click(screen.getByLabelText('Отправить'))
  expect(sent).toEqual(['sent'])
  view.rerender(
    wrap(
      <SessionScreen
        install={cloud}
        status={waking}
        session={chat}
        project={{ id: 'p', name: '', path: '', sessions: 0 }}
        items={[]}
        prompt="Ещё вопрос"
        onSend={() => sent.push('again')}
      />,
    ),
  )
  fireEvent.click(screen.getByLabelText('Отправить'))
  expect(sent).toEqual(['sent'])
})

// #1101: the composer sits in a strip at the chat's foot; its model sheet was drawn in that strip
// and had no room for the models — only its title showed. It is drawn over the chat now.
test("the model sheet of an open chat is drawn over the chat, not in the composer's strip", () => {
  render(
    wrap(
      <SessionScreen
        install={install}
        status={install.status}
        session={{ id: 's', projectId: 'p', title: 'S', origin: 'phone', when: '', group: 'today' }}
        project={{ id: 'p', name: 'shop', path: '/w', sessions: 1 }}
        items={[{ kind: 'notice', id: 'n', label: 'Сводка', summary: 'Лента чата' }]}
        model="kimi-k3"
        modelId="litellm/kimi"
        models={[
          { id: 'litellm/flash', name: 'deepseek-v4.1-flash' },
          { id: 'litellm/kimi', name: 'kimi-k3' },
        ]}
        onPickModel={() => {}}
      />,
    ),
  )
  fireEvent.focus(screen.getByLabelText('Напишите агенту…'))
  fireEvent.click(screen.getByLabelText(/^Модель и размышления/))
  const model = screen.getByText('deepseek-v4.1-flash')
  // The nearest view holding both the box and the sheet holds the chat's timeline too.
  let both = screen.getByLabelText('Напишите агенту…').parentElement
  while (both && !both.contains(model)) both = both.parentElement
  expect(both?.textContent).toContain('Лента чата')
})
