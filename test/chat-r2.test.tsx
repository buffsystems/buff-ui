// @vitest-environment jsdom
// The chat's parts after the second review (#969): a pressed disclosure keeps its place, the
// skip link and the live regions, a long list's «more» row, a cut target's tail, the plan's
// question with one primary, chips that open and hand the focus on, the slash list wired to the
// box, the «+» menu's arrows, the short level on the tier chip, a toast that keeps off the box.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FileText, Upload, Wrench } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import {
  ActivityList,
  ActivityMore,
  ActivityStep,
  ActivitySummary,
  AttachmentChips,
  ChatLayout,
  Composer,
  ComposerMenu,
  ComposerMenuItem,
  ComposerSuggest,
  PlanCard,
  FormDock,
  PlanDock,
  ThoughtPeek,
  TierPicker,
  Toaster,
  TranscriptSkeleton,
  Turn,
  TurnStatus,
  UserMessage,
  suggestOptionId,
  toast,
} from '../src/react/index.ts'
import { shimLayoutApis } from './jsdom-shims.ts'

beforeAll(shimLayoutApis)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const frame = () => new Promise((done) => requestAnimationFrame(() => done(null)))

test('a disclosure pressed in the transcript stays where it was; that is not growth', async () => {
  const onGrow = vi.fn()
  const onOwnChange = vi.fn()
  render(
    <ChatLayout label="Chat" onGrow={onGrow} onOwnChange={onOwnChange} dock={<p>box</p>}>
      <button type="button" aria-expanded={false}>
        Worked 21 s
      </button>
    </ChatLayout>,
  )
  const line = screen.getByRole('button', { name: 'Worked 21 s' })
  const scroll = document.querySelector<HTMLElement>('.ui-chat__scroll')!
  scroll.scrollTop = 400
  let top = 300
  line.getBoundingClientRect = () => ({ top }) as DOMRect
  fireEvent.click(line)
  // The list unfolded and the page followed the end: the line went 180 px up.
  top = 120
  await act(frame)
  expect(scroll.scrollTop).toBe(220)
  expect(onOwnChange).toHaveBeenCalled()
  expect(onGrow).not.toHaveBeenCalled()
})

test('a picture that loads above the line being read does not move it', () => {
  let observed: ResizeObserverCallback = () => {}
  const Real = globalThis.ResizeObserver
  globalThis.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      observed = callback
    }
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  const onGrow = vi.fn()
  render(
    <ChatLayout label="Chat" onGrow={onGrow} dock={null}>
      <p>An answer being read</p>
    </ChatLayout>,
  )
  globalThis.ResizeObserver = Real
  const read = screen.getByText('An answer being read')
  const scroll = document.querySelector<HTMLElement>('.ui-chat__scroll')!
  // jsdom places nothing: the reader looks at this line.
  document.elementFromPoint = () => read
  let top = 200
  read.getBoundingClientRect = () => ({ top }) as DOMRect
  scroll.scrollTop = 500
  fireEvent.scroll(scroll)
  // The picture above grew by 190 px: the line went down by as much.
  top = 390
  observed([], {} as ResizeObserver)
  expect(scroll.scrollTop).toBe(690)
  expect(onGrow).toHaveBeenCalled()
  delete (document as Partial<Document>).elementFromPoint
})

test('the view sent to the end is not taken back by the line that was being read (#1306)', () => {
  let observed: ResizeObserverCallback = () => {}
  const Real = globalThis.ResizeObserver
  globalThis.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      observed = callback
    }
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  render(
    <ChatLayout label="Chat" dock={null}>
      <p>The first line</p>
    </ChatLayout>,
  )
  globalThis.ResizeObserver = Real
  const line = screen.getByText('The first line')
  const scroll = document.querySelector<HTMLElement>('.ui-chat__scroll')!
  document.elementFromPoint = () => line
  let above = 0
  line.getBoundingClientRect = () => ({ top: 200 + above - scroll.scrollTop }) as DOMRect
  fireEvent.scroll(scroll)
  // The screen scrolls to the end; the transcript grows before the scroll is told of.
  scroll.scrollTop = 5000
  observed([], {} as ResizeObserver)
  expect(scroll.scrollTop).toBe(5000)
  // What grew above in the same moment is still made up for.
  scroll.scrollTop = 4000
  above = 190
  observed([], {} as ResizeObserver)
  expect(scroll.scrollTop).toBe(4190)
  delete (document as Partial<Document>).elementFromPoint
})

/** A chat whose layout is told by hand: the window's height and each turn's own. */
function measured() {
  let observed: ResizeObserverCallback = () => {}
  const Real = globalThis.ResizeObserver
  globalThis.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      observed = callback
    }
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  const onGrow = vi.fn()
  const chat = (turns: ReactNode, arriving = false) => (
    <ChatLayout label="Chat" onGrow={onGrow} dock={null} arriving={arriving}>
      {turns}
    </ChatLayout>
  )
  const { rerender } = render(chat(<p>Loading</p>))
  globalThis.ResizeObserver = Real
  const size = (el: Element, name: string, value: number) =>
    Object.defineProperty(el, name, { configurable: true, value })
  size(document.querySelector('.ui-chat__scroll')!, 'clientHeight', 644)
  // The layout measures in the commit itself too: the height is there before it.
  const sizes: { tall?: number | undefined } = {}
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.matches('.ui-turn--last') ? (sizes.tall ?? 0) : 0
  })
  return {
    sizes,
    /** The transcript is drawn with these turns and the last one is this tall. */
    grown(turns: ReactNode, tall?: number, arriving?: boolean) {
      sizes.tall = tall
      rerender(chat(turns, arriving))
      observed([], {} as ResizeObserver)
      return onGrow.mock.lastCall?.[0] as boolean
    },
  }
}

test('a chat opened on an answer taller than the window goes to its end, and stays there (#1306)', () => {
  const chat = measured()
  const turns = (
    <Turn key="1" last>
      a long answer
    </Turn>
  )
  expect(chat.grown(<p>Loading</p>)).toBe(true)
  expect(chat.grown(turns, 5000)).toBe(true)
  // A picture of the same answer loads: the end is still followed.
  expect(chat.grown(turns, 5200)).toBe(true)
})

test('an answer that outgrows the window before the reader is left at its start (#1306)', () => {
  const chat = measured()
  const opened = (last: boolean) => (
    <Turn key="1" last={last}>
      a long answer
    </Turn>
  )
  chat.grown(opened(true), 5000)
  const next = (
    <>
      {opened(false)}
      <Turn key="2" last>
        the next answer
      </Turn>
    </>
  )
  expect(chat.grown(next, 300)).toBe(true)
  expect(chat.grown(next, 900)).toBe(false)
})

test('an answer that comes after the copy kept of the chat is not one that grew before the reader (#1306)', () => {
  const chat = measured()
  const turn = (key: string) => (
    <Turn key={key} last>
      a long answer
    </Turn>
  )
  // The browser's copy holds the question alone; the whole answer comes in one piece, before the
  // chat is said to have arrived or with it.
  chat.grown(turn('kept'), 300, true)
  expect(chat.grown(turn('1'), 5000, true)).toBe(true)
  expect(chat.grown(turn('1'), 5200, false)).toBe(true)
  chat.grown(<p>Loading</p>, undefined, true)
  chat.grown(turn('kept'), 300, true)
  expect(chat.grown(turn('2'), 5000, false)).toBe(true)
  // The text of an answer is put into the page a moment after the answer itself.
  function Late() {
    useEffect(() => void (chat.sizes.tall = 5000), [])
    return null
  }
  chat.grown(<p>Loading</p>, undefined, true)
  chat.grown(turn('kept'), 300, true)
  const late = (
    <Turn key="late" last>
      <Late />
    </Turn>
  )
  expect(chat.grown(late, 300, false)).toBe(true)
  // Arrived whole and short: the next answer is read from its start, as ever.
  chat.grown(<p>Loading</p>, undefined, true)
  chat.grown(turn('3'), 300, false)
  expect(chat.grown(turn('3'), 900, false)).toBe(false)
})

test('another chat opened in the same window goes to its end too (#1306)', () => {
  const chat = measured()
  const turn = (key: string) => (
    <Turn key={key} last>
      a long answer
    </Turn>
  )
  chat.grown(turn('1'), 5000)
  chat.grown(<p>Loading</p>)
  expect(chat.grown(turn('2'), 5000)).toBe(true)
})

test('the chat has a skip link to the box and two live regions', async () => {
  const onSelect = vi.fn()
  const { rerender } = render(
    <ChatLayout label="Chat" skip={{ label: 'To the message box', onSelect }} dock={null}>
      <p>turn</p>
    </ChatLayout>,
  )
  const skip = screen.getByRole('link', { name: 'To the message box' })
  expect(document.querySelector('.ui-chat')!.firstElementChild).toBe(skip)
  await userEvent.click(skip)
  expect(onSelect).toHaveBeenCalledOnce()
  rerender(
    <ChatLayout label="Chat" status="Answer ready" alert="Not finished" dock={null}>
      <p>turn</p>
    </ChatLayout>,
  )
  expect(screen.getByRole('status').textContent).toBe('Answer ready')
  expect(screen.getByRole('alert').textContent).toBe('Not finished')
  expect(screen.getByRole('log').getAttribute('aria-live')).toBe('off')
})

test('an opened line carries the list’s action; closed, it has none', () => {
  const { rerender } = render(
    <ActivitySummary
      state="done"
      icon={Wrench}
      label="Worked 21 s"
      onOpenChange={() => {}}
      action={<button type="button">Expand all</button>}
    >
      <ActivityList label="Steps">
        <ActivityStep icon={FileText} verb="Read" />
      </ActivityList>
    </ActivitySummary>,
  )
  expect(screen.queryByRole('button', { name: 'Expand all' })).toBeNull()
  rerender(
    <ActivitySummary
      state="done"
      icon={Wrench}
      label="Worked 21 s"
      open
      onOpenChange={() => {}}
      action={<button type="button">Expand all</button>}
    >
      <ActivityList label="Steps">
        <ActivityStep icon={FileText} verb="Read" />
      </ActivityList>
    </ActivitySummary>,
  )
  const action = screen.getByRole('button', { name: 'Expand all' })
  expect(action.closest('.ui-activity__head')).toBeTruthy()
})

test('a target keeps its tail; a long list says how many rows it left out', async () => {
  const onMore = vi.fn()
  render(
    <ActivityList label="Steps">
      <ActivityStep icon={FileText} verb="Read" target="/home/user/october/" targetTail="a.txt" />
      <ActivityMore label="30 more steps" onClick={onMore} />
    </ActivityList>,
  )
  expect(document.querySelector('.ui-step__target-head')!.textContent).toBe('/home/user/october/')
  expect(document.querySelector('.ui-step__target-tail')!.textContent).toBe('a.txt')
  const more = screen.getByRole('button', { name: '30 more steps' })
  expect(more.getAttribute('aria-expanded')).toBe('false')
  await userEvent.click(more)
  expect(onMore).toHaveBeenCalledOnce()
})

// #1016, as on claude.ai: the reasoning is a window of its last lines; a press opens it whole,
// «Collapse» brings the window back; the views with the reasoning open it whole at once.
test('a thought shows its last lines; a press opens the whole, «Collapse» the window again', async () => {
  render(
    <ThoughtPeek
      title="Thinking"
      text="First I read the task. Then a.txt."
      streaming
      expandLabel="Expand the reasoning"
      collapseLabel="Collapse"
    />,
  )
  // The head is the button, named by its own words; a press on the window opens it too.
  const head = screen.getByRole('button', { name: 'Thinking Expand the reasoning' })
  expect(head.getAttribute('aria-expanded')).toBe('false')
  expect(screen.getByText('Thinking').getAttribute('data-active')).toBe('true')
  const window = screen.getByText('First I read the task. Then a.txt.')
  expect(window.className).toContain('ui-thought__text--peek')
  await userEvent.click(window)
  expect(
    screen.getByRole('button', { name: 'Thinking Collapse' }).getAttribute('aria-expanded'),
  ).toBe('true')
  expect(window.className).not.toContain('--peek')
  await userEvent.click(screen.getByRole('button', { name: 'Thinking Collapse' }))
  expect(screen.getByRole('button', { name: 'Thinking Expand the reasoning' })).toBeTruthy()
})

test('a view with the reasoning opens a thought whole', () => {
  render(
    <ThoughtPeek
      title="Thought for 12 s"
      text="All of it."
      expandLabel="Expand"
      collapseLabel="Collapse"
      defaultOpen
    />,
  )
  expect(screen.getByRole('button', { name: 'Thought for 12 s Collapse' })).toBeTruthy()
  expect(document.querySelector('.ui-thought__text--peek')).toBeNull()
})

test('a failed turn reads: how it ended, why, what to do', () => {
  render(
    <TurnStatus
      tone="failed"
      label="Not finished · 0:30"
      actions={<button type="button">Retry</button>}
    >
      <p>The limit is used up.</p>
    </TurnStatus>,
  )
  const order = [...document.querySelectorAll('.ui-turn-status > *')].map((el) => el.textContent)
  expect(order).toEqual(['Not finished · 0:30', 'The limit is used up.', 'Retry'])
})

test('the plan’s question: one press starts; «revise» asks what to change; decline is quiet', async () => {
  const onApprove = vi.fn()
  const onRevise = vi.fn()
  const onDecline = vi.fn()
  render(
    <>
      <PlanCard title="Plan">
        <p>1. Read.</p>
      </PlanCard>
      <PlanDock
        title="The plan is ready"
        approveLabel="Go ahead"
        reviseLabel="Revise"
        declineLabel="Don’t do it"
        remarkLabel="What to change"
        sendLabel="Send remarks"
        backLabel="Back"
        emptyProblem="Say what to change"
        onApprove={onApprove}
        onRevise={onRevise}
        onDecline={onDecline}
      />
    </>,
  )
  expect(screen.getByRole('heading', { name: 'Plan' })).toBeTruthy()
  // The plan's text scrolls on its own: a named region the keyboard reaches (axe scrollable-region-focusable).
  expect(screen.getByRole('region', { name: 'Plan' }).tabIndex).toBe(0)
  const go = screen.getByRole('button', { name: 'Go ahead' })
  expect(go.className).toContain('ui-btn--primary')
  expect(screen.getByRole('button', { name: 'Don’t do it' }).className).toContain('ui-btn--ghost')
  await userEvent.click(go)
  expect(onApprove).toHaveBeenCalledOnce()
  await userEvent.click(screen.getByRole('button', { name: 'Revise' }))
  await userEvent.click(screen.getByRole('button', { name: 'Send remarks' }))
  expect(screen.getByText('Say what to change')).toBeTruthy()
  expect(onRevise).not.toHaveBeenCalled()
  await userEvent.type(screen.getByRole('textbox', { name: 'What to change' }), 'Shorter')
  await userEvent.click(screen.getByRole('button', { name: 'Send remarks' }))
  expect(onRevise).toHaveBeenCalledWith('Shorter')
  await userEvent.click(screen.getByRole('button', { name: 'Back' }))
  await userEvent.click(screen.getByRole('button', { name: 'Don’t do it' }))
  expect(onDecline).toHaveBeenCalledOnce()
})

// The press of a marked file is named the way it reads — «Open 1 notes.txt» — not with the
// number left out (axe label-content-name-mismatch, v0.42.0 stand check, #1146).
test('a marked file is opened by a press named with its number', async () => {
  const onOpen = vi.fn()
  render(
    <AttachmentChips
      label="Files"
      removeLabel=""
      openLabel="Open {name}"
      onOpen={onOpen}
      items={[{ id: 'a', name: 'notes.txt', kind: 'file', mark: 1 }]}
    />,
  )
  const press = screen.getByRole('button', { name: 'Open 1 notes.txt' })
  expect(press.textContent?.replace(/\s+/g, ' ').trim()).toBe('1 notes.txt')
  await userEvent.click(press)
  expect(onOpen).toHaveBeenCalledWith('a')
})

test('a picture shows itself; a sent file opens; a removed chip hands the focus on', async () => {
  const onOpen = vi.fn()
  const { rerender } = render(
    <AttachmentChips
      label="Files"
      removeLabel=""
      openLabel="Open {name}"
      onOpen={onOpen}
      items={[{ id: 'a', name: 'image.png', kind: 'image', thumb: 'data:image/png;base64,AA==' }]}
    />,
  )
  expect(document.querySelector('img.ui-attachment__thumb')).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Open image.png' }))
  expect(onOpen).toHaveBeenCalledWith('a')

  const onEmptied = vi.fn()
  let items = [
    { id: 'a', name: 'a.txt', kind: 'file' as const },
    { id: 'b', name: 'b.txt', kind: 'file' as const },
  ]
  const chips = () => (
    <AttachmentChips
      label="Files"
      removeLabel="Remove {name}"
      items={items}
      onEmptied={onEmptied}
      onRemove={(id) => {
        items = items.filter((x) => x.id !== id)
        rerender(chips())
      }}
    />
  )
  rerender(chips())
  screen.getByRole('button', { name: 'Remove a.txt' }).focus()
  await userEvent.keyboard('{Enter}')
  await act(frame)
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove b.txt' }))
  await userEvent.keyboard('{Enter}')
  await act(frame)
  expect(onEmptied).toHaveBeenCalledOnce()
})

test('the slash list is driven from the box: it names the list and the current row', () => {
  render(
    <>
      <ComposerSuggest
        id="cmds"
        label="Commands"
        items={[
          { id: 'plan', label: '/plan', description: 'Plan first' },
          { id: 'compact', label: '/compact' },
        ]}
        active="compact"
        onActiveChange={() => {}}
        onSelect={() => {}}
        emptyText="Nothing"
      />
      <Composer
        value="/"
        onChange={() => {}}
        onSubmit={() => {}}
        label="Message"
        placeholder="Ask"
        send={null}
        suggest={{ listId: 'cmds', activeId: suggestOptionId('cmds', 'compact') }}
      />
    </>,
  )
  const box = screen.getByRole('textbox', { name: 'Message' })
  expect(box.getAttribute('aria-controls')).toBe('cmds')
  const active = document.getElementById(box.getAttribute('aria-activedescendant')!)!
  expect(active.getAttribute('aria-selected')).toBe('true')
  expect(active.textContent).toContain('/compact')
  expect(screen.getByRole('listbox', { name: 'Commands' })).toBeTruthy()
})

test('the «+» menu moves by the arrows', async () => {
  render(
    <ComposerMenu label="Add" open onOpenChange={() => {}}>
      <ComposerMenuItem icon={Upload} label="File" onSelect={() => {}} />
      <ComposerMenuItem icon={Upload} label="Storage" onSelect={() => {}} />
    </ComposerMenu>,
  )
  screen.getByRole('button', { name: 'File' }).focus()
  await userEvent.keyboard('{ArrowDown}')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Storage' }))
  await userEvent.keyboard('{ArrowDown}')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'File' }))
  await userEvent.keyboard('{End}')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Storage' }))
})

test('a chip with no room says the level in a word', () => {
  render(
    <TierPicker
      label="Model"
      tiers={[{ id: 'o', name: 'Advanced', hint: '' }]}
      value="o"
      onChange={() => {}}
      thinkingLabel="Thinking"
      chipLevel="normal thinking"
      chipLevelShort="normal"
      open={false}
      onOpenChange={() => {}}
    />,
  )
  const short = document.querySelector('.ui-tier-chip__level--short')!
  expect(short.textContent).toBe('· normal')
  expect(short.getAttribute('aria-hidden')).toBe('true')
  expect(screen.getByRole('button').getAttribute('aria-label')).toBe(
    'Model: Advanced, normal thinking',
  )
})

test('a toast can stand at the top, off a composer', () => {
  render(<Toaster placement="top" />)
  act(() => void toast('Saved'))
  expect(document.querySelector('.ui-toaster')!.className).toBe('ui-toaster ui-toaster--top')
})

test('a loading chat is the DS skeleton, announced as busy', () => {
  render(<TranscriptSkeleton label="Loading the chat" />)
  expect(screen.getByRole('status', { name: 'Loading the chat' }).className).toBe(
    'ui-transcript-skeleton',
  )
})

test('the message being edited is outlined and says so in place of its actions', () => {
  render(
    <UserMessage
      text="Make a.txt"
      marked="Editing"
      actions={<button type="button">Copy</button>}
    />,
  )
  expect(document.querySelector('.ui-msg--marked')).toBeTruthy()
  expect(screen.getByText('Editing')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull()
})

test('an answer on its way takes the question’s place; one that did not go brings it back (#1236)', () => {
  const dock = (busy: boolean) => (
    <FormDock
      title="A question"
      submitLabel="Answer"
      cancelLabel="Skip"
      sendingLabel="Sending the answer…"
      busy={busy}
      onSubmit={() => undefined}
      onCancel={() => undefined}
    >
      <p>Which colour?</p>
    </FormDock>
  )
  const view = render(dock(true))
  expect(screen.getByRole('status', { name: 'Sending the answer…' })).toBeTruthy()
  expect(screen.queryByText('Which colour?')).toBeNull()
  expect(screen.queryByRole('button')).toBeNull()
  view.rerender(dock(false))
  expect(screen.getByText('Which colour?')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Answer' })).toBeTruthy()
})

test('a dock folds to its title and back, keeping the caller’s fields and the focus (#1240)', () => {
  const submit = vi.fn()
  render(
    <FormDock
      title="A question"
      submitLabel="Answer"
      cancelLabel="Skip"
      onSubmit={submit}
      onCancel={() => undefined}
    >
      <p>Which colour?</p>
    </FormDock>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'A question', expanded: true }))
  expect(submit).not.toHaveBeenCalled()
  expect(screen.queryByText('Which colour?')).toBeNull()
  const line = screen.getByRole('button', { name: 'A question', expanded: false })
  expect(document.activeElement).toBe(line)
  fireEvent.click(line)
  expect(screen.getByText('Which colour?')).toBeTruthy()
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'A question', expanded: true }),
  )
})
