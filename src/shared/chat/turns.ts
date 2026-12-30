// A chat folded into turns (#969, plan §2). Pure. A turn is one question and everything the
// agent did in answer: steps in their order (with reasoning and notes between them), the files
// it handed over, its plan, what it saved to memory, the answer, and how it all ended. The
// transcript draws one summary line per turn from this; nothing is dropped — every call is a
// step, or a card (a handed-over file, the plan).
import { fileMark } from './attachment-marks.ts'
import type {
  FailureRec,
  MemorySavedRec,
  MessageRec,
  PartRec,
  SentFileRec,
  ToolPartRec,
} from './records.ts'
import { entriesOnce, type FoldMemo } from './fold-memo.ts'
import { isOneWindowsPath, pathName } from '../paths.ts'
import { uniqueSent } from './sent-files.ts'
import {
  ASK_TOOLS,
  questionsOf,
  type AskedCall,
  type AskedItem,
  type AskedStatus,
} from './asked.ts'

export type StepFamily =
  | 'read'
  | 'folder'
  | 'edit'
  | 'create'
  | 'shell'
  | 'search'
  | 'webSearch'
  | 'webOpen'
  | 'helper'
  | 'skill'
  | 'connection'
  | 'draw'
  | 'code'
  | 'memory'
  | 'other'

export type StepStatus = 'running' | 'done' | 'error'

export interface Step {
  kind: 'step'
  id: string
  /** The message it belongs to: asked whole when its output was cut. */
  message: string
  family: StepFamily
  /** The engine's own name of the tool: shown only in the detailed view. */
  tool: string
  /** A file, a command, a query, an address. */
  target?: string
  status: StepStatus
  /** How long it ran; absent while running or when the engine sent no times. */
  ms?: number
  /** When it ended, where the engine sent it: a part of the turn's work is timed by its steps. */
  endedAt?: number
  /** A call through a connection: the service and its call. */
  server?: string
  call?: string
  input?: string
  output?: string
  error?: string
  /** Cut off with the turn, not failed by itself (#1205): what stopped it. */
  cutOff?: 'idled' | 'stopped' | 'ended'
  clipped?: boolean
  /** A helper's call (#1056): it is a card between the turn's work, not a step among it. */
  helper?: HelperCall
  /** The agent's questions to the person (#1093): a card between the turn's work, too. */
  asked?: AskedCall
}

/** Who the helper is and where it worked: what its card shows beside the step's own fields. */
export interface HelperCall {
  agent?: string
  /** The helper's own chat: «Подробнее» opens it. */
  session?: string
  /** Sent to the background: it works on after its call has returned. */
  background?: boolean
  /** When the call began and ended: the work before and after it is timed by these. */
  from: number
  to?: number
}

export interface Thought {
  kind: 'thought'
  id: string
  /** The message it is in: one message is one round of the model. */
  message: string
  text: string
  ms?: number
  /** The model is still writing it. */
  streaming?: boolean
  /** The chat holds only its start: the message is asked whole. */
  clipped?: boolean
}

/** What the agent said on its way, before more steps. */
export interface Note {
  kind: 'note'
  id: string
  /** The message it is in: asked whole when its text was cut. */
  message: string
  text: string
  clipped?: boolean
}

export type Entry = Step | Thought | Note

export interface SentFile {
  id: string
  /** Inside the chat's folder, or absolute under the machine's home. */
  path: string
  name: string
  mime: string
  bytes: number
  note?: string
  /** A picture's size in pixels, when the machine named it: its tile's place before it comes. */
  width?: number
  height?: number
}

export interface TodoItem {
  content: string
  status: 'pending' | 'in_progress' | 'completed'
}

export type TurnStatus = 'running' | 'waiting' | 'done' | 'stopped' | 'failed'

export interface Turn {
  id: string
  user?: { id: string; text: string; files: SentFileRec[]; clipped: boolean; at: number }
  entries: Entry[]
  files: SentFile[]
  todos?: TodoItem[]
  /** The plan «План» mode wrote, as Markdown: a card in the transcript. */
  plan?: string
  memory: MemorySavedRec[]
  answer?: { id: string; text: string; streaming: boolean; clipped: boolean; at: number }
  /** The tier that answered (`optimal`), as the machine names it. */
  tier?: string
  status: TurnStatus
  /** Stopped because nothing happened for long, not by the person (#1106). */
  idled?: true
  /** Why it failed: the machine's words by language, and the error's kind. */
  failure?: { type?: string; message?: string; words?: FailureRec }
  startedAt: number
  endedAt?: number
  /**
   * The agent's last sign in the turn (#1223): when it last spoke, began or ended a step; `live` —
   * the model is writing right now. Absent until its first message.
   */
  lastSign?: { at: number; live?: true }
  steps: number
  failedSteps: number
  /** All the reasoning's time, where the engine sent it. */
  thoughtMs: number
  /** Tokens the turn used, where the engine counted them (the detailed view). */
  tokens?: { input: number; output: number }
}

export type Row =
  | { kind: 'turn'; turn: Turn }
  | { kind: 'compaction'; id: string; status?: 'running' | 'completed' | 'failed' }
  | { kind: 'context'; id: string; limit?: number }

const FAMILY: Record<string, StepFamily> = {
  read: 'read',
  edit: 'edit',
  multiedit: 'edit',
  patch: 'edit',
  apply_patch: 'edit',
  write: 'create',
  shell: 'shell',
  bash: 'shell',
  glob: 'search',
  grep: 'search',
  search: 'search',
  list: 'folder',
  ls: 'folder',
  codesearch: 'search',
  websearch: 'webSearch',
  webfetch: 'webOpen',
  subagent: 'helper',
  task: 'helper',
  skill: 'skill',
  memory_save: 'memory',
  draw_image: 'draw',
}
/** A helper's call: a card of its own between the turn's work (#1056). */
const HELPER_TOOLS = new Set(['subagent', 'task'])
/** Calls that are cards in the transcript, never rows. */
const CARD_TOOLS = new Set(['send_file', 'todo_update', 'plan_exit'])
const TODO_STATUS = new Set(['pending', 'in_progress', 'completed'])

const record = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {}
const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined

/** A search names what it looks for, not where: «латте», not «.». */
const SEARCH_TOOLS = new Set(['grep', 'glob', 'search', 'codesearch', 'websearch'])

function targetOf(input: unknown, tool = ''): string | undefined {
  const i = record(input)
  if (SEARCH_TOOLS.has(tool))
    for (const key of ['pattern', 'query']) if (str(i[key])) return str(i[key])
  for (const key of [
    'filePath',
    'path',
    'command',
    'pattern',
    'query',
    'url',
    'name',
    'description',
    'prompt',
  ])
    if (str(i[key])) return str(i[key])
  return undefined
}

/** Keys a connection's call usually carries what it was asked in. */
const ASKED = ['question', 'query', 'q', 'prompt', 'text', 'search', 'name', 'id', 'url', 'path']

/** What a call through a connection was asked: its main argument, one line, else nothing. */
function askedOf(input: unknown): string | undefined {
  const i = record(input)
  const strings = Object.entries(i).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim() !== '',
  )
  const main = ASKED.map((key) => strings.find(([k]) => k === key)).find(Boolean) ?? strings[0]
  return main?.[1].replace(/\s+/g, ' ').trim()
}

/**
 * What a call was given (#903), to read: «key: value» a line each, a multi-line text under its key
 * (code reads as code, not as an escaped JSON string), anything else as JSON.
 */
export function inputText(input: unknown): string | undefined {
  if (typeof input === 'string') return input || undefined
  if (typeof input !== 'object' || input === null) return undefined
  const lines = Object.entries(input).map(([key, value]) =>
    typeof value === 'string'
      ? value.includes('\n')
        ? `${key}:\n${value}`
        : `${key}: ${value}`
      : `${key}: ${JSON.stringify(value, null, 2)}`,
  )
  return lines.length ? lines.join('\n') : undefined
}

/**
 * A subagent's result without the wrapper the parent model reads it in (#1003):
 * `<subagent sessionID="…" state="completed">…</subagent>` — the person sees the text only. A
 * result the timeline holds only the start of has no closing tag; any other text stays as it is.
 */
export function subagentResult(text: string): string {
  const open = /^\s*<subagent\b[^>]*>\n?/.exec(text)
  if (!open) return text
  return text.slice(open[0].length).replace(/\n?<\/subagent>\s*$/, '')
}

const outputOf = (part: ToolPartRec): string | undefined => {
  const text = (part.state.content ?? [])
    .filter((c) => c.type === 'text' && c.text)
    .map((c) => c.text)
    .join('\n')
  return (part.name === 'subagent' ? subagentResult(text) : text) || undefined
}

const statusOf = (status: string): StepStatus =>
  status === 'completed' ? 'done' : status === 'error' ? 'error' : 'running'

function sentOf(holder: unknown, id: string): SentFile | undefined {
  const sent = record(record(holder).sent)
  if (typeof sent.file !== 'string' || typeof sent.name !== 'string') return undefined
  return {
    id,
    path: sent.file,
    name: sent.name,
    mime: typeof sent.mime === 'string' ? sent.mime : 'application/octet-stream',
    bytes: typeof sent.bytes === 'number' ? sent.bytes : 0,
    ...(str(sent.note) ? { note: str(sent.note)! } : {}),
    ...(typeof sent.width === 'number' && typeof sent.height === 'number'
      ? { width: sent.width, height: sent.height }
      : {}),
  }
}

function todosOf(input: unknown): TodoItem[] | undefined {
  const todos = record(input).todos
  if (!Array.isArray(todos)) return undefined
  const items: TodoItem[] = []
  for (const x of todos) {
    const item = record(x)
    if (typeof item.content !== 'string' || !TODO_STATUS.has(String(item.status))) return undefined
    items.push({ content: item.content, status: item.status as TodoItem['status'] })
  }
  return items
}

function memoryOf(metadata: unknown): MemorySavedRec | undefined {
  const m = record(record(metadata).memory)
  return m.action === 'saved' && typeof m.id === 'string' && typeof m.text === 'string'
    ? {
        action: 'saved',
        scope: m.scope === 'account' ? 'account' : 'project',
        id: m.id,
        text: m.text,
      }
    : undefined
}

const HERE = /^\.\/?$/
/** A «read» that met a folder: by the path's look, or by the listing the engine answered with. */
const readsFolder = (target: string | undefined, output: string | undefined): boolean =>
  (target !== undefined && (HERE.test(target) || target === '..' || target.endsWith('/'))) ||
  (output ?? '').slice(0, 400).includes('<type>directory</type>')

/** The steps of one call: itself, or — for a code call through connections — a step per nested call. */
function stepsOf(message: string, part: ToolPartRec): Step[] {
  const id = `${message}:${part.id}`
  const ms =
    part.time?.completed !== undefined
      ? Math.max(0, part.time.completed - (part.time.ran ?? part.time.created))
      : undefined
  const base = {
    kind: 'step' as const,
    message,
    tool: part.name,
    status: statusOf(part.state.status),
    ...(part.time?.completed !== undefined ? { endedAt: part.time.completed } : {}),
    ...(part.clipped ? { clipped: true } : {}),
  }
  const calls = record(part.state.metadata).toolCalls
  if (part.name === 'execute' && Array.isArray(calls) && calls.length > 0)
    return calls.map((raw, n) => {
      const call = record(raw)
      const name = str(call.tool) ?? ''
      const dot = name.search(/[._]/)
      const server = dot > 0 ? name.slice(0, dot) : name
      const drawn = server === 'draw'
      const status = typeof call.status === 'string' ? statusOf(call.status) : base.status
      // Its own reason, or the outer call's: an interruption is recorded on that one alone (#1205).
      const error = str(call.error) ?? (status === 'done' ? undefined : part.state.error?.message)
      return {
        ...base,
        id: `${id}:${n}`,
        family: drawn ? ('draw' as const) : ('connection' as const),
        tool: name || part.name,
        status,
        ...(drawn ? {} : { server, call: dot > 0 ? name.slice(dot + 1) : '' }),
        ...(drawn && targetOf(call.input) ? { target: targetOf(call.input)! } : {}),
        ...(!drawn && askedOf(call.input) ? { target: askedOf(call.input)! } : {}),
        ...(inputText(call.input) ? { input: inputText(call.input)! } : {}),
        // One nested call: the outer call's time and output are its own.
        ...(calls.length === 1 && ms !== undefined ? { ms } : {}),
        ...(calls.length === 1 && outputOf(part) ? { output: outputOf(part)! } : {}),
        ...(error ? { error } : {}),
      }
    })
  // A code call that draws, before the drawing call is listed: say «drawing», not «running code».
  const draws = part.name === 'execute' && /\bdraw[._]/.test(inputText(part.state.input) ?? '')
  const named = draws ? 'draw' : part.name === 'execute' ? 'code' : (FAMILY[part.name] ?? 'other')
  const target = targetOf(part.state.input, part.name)
  const helper = HELPER_TOOLS.has(part.name) ? helperOf(part) : undefined
  const asked = ASK_TOOLS.has(part.name) ? questionsOf(part) : undefined
  // The engine's «read» also lists a folder: that is looking into it, not reading a file.
  const family = named === 'read' && readsFolder(target, outputOf(part)) ? 'folder' : named
  return [
    {
      ...base,
      id,
      family,
      // The chat's own folder needs no name: «.» says nothing to a person.
      ...(target && family !== 'code' && !(family === 'folder' && HERE.test(target))
        ? { target }
        : {}),
      ...(ms !== undefined ? { ms } : {}),
      ...(inputText(part.state.input) ? { input: inputText(part.state.input)! } : {}),
      ...(outputOf(part) ? { output: outputOf(part)! } : {}),
      ...(part.state.error?.message ? { error: part.state.error.message } : {}),
      ...(helper ? { helper } : {}),
      ...(asked ? { asked } : {}),
    },
  ]
}

function helperOf(part: ToolPartRec): HelperCall {
  const input = record(part.state.input)
  const meta = record(part.state.metadata)
  // #762: a background call returns at once with `status: running`; the helper works on.
  const launched = part.state.status === 'completed' && meta.status === 'running'
  const background = meta.background === true || input.background === true || launched
  const from = part.time?.ran ?? part.time?.created ?? 0
  return {
    ...(str(input.agent) ? { agent: str(input.agent)! } : {}),
    ...(str(meta.sessionID) ? { session: str(meta.sessionID)! } : {}),
    ...(background ? { background } : {}),
    from,
    // A helper in the background: its call's end is not the end of its work.
    ...(part.time?.completed !== undefined && !background ? { to: part.time.completed } : {}),
  }
}

/**
 * The steps of one call of a message (#1064): what a client that lays the calls out itself — the
 * window's developer view — draws with the same rows as a folded turn.
 */
export const partSteps = (message: string, part: ToolPartRec): Step[] => stepsOf(message, part)

type Assistant = Extract<MessageRec, { type: 'assistant' }>

/** When a message of the agent last showed a sign of it: its end, else its latest part's. */
function signOf(m: Assistant): { at: number; live?: true } {
  if (m.time.completed !== undefined) return { at: m.time.completed }
  const times = m.content.flatMap((part) => {
    if (part.type === 'text' || !part.time) return []
    const ran = part.type === 'tool' ? part.time.ran : undefined
    return [part.time.completed ?? ran ?? part.time.created]
  })
  const writes = m.content.some((part) => part.type !== 'tool' && part.streaming === true)
  return { at: Math.max(m.time.created, ...times), ...(writes ? { live: true } : {}) }
}

interface Open {
  turn: Turn
  idle?: 'succeeded' | 'failed' | 'interrupted'
  /** The engine's reason for an interrupt: `inactivity` — nothing happened for long. */
  idleReason?: 'user' | 'superseded' | 'inactivity'
  aborted: boolean
  completed?: number
  lastAssistant?: Assistant
}

function begin(id: string, at: number): Open {
  return {
    turn: {
      id,
      entries: [],
      files: [],
      memory: [],
      status: 'done',
      startedAt: at,
      steps: 0,
      failedSteps: 0,
      thoughtMs: 0,
    },
    aborted: false,
  }
}

/** A part of a message as the turn's entries: a note, a thought, the steps of a call. */
function entriesOf(m: Assistant, part: PartRec, n: number): Entry[] {
  if (part.type === 'text')
    return part.text.trim()
      ? [
          {
            kind: 'note',
            id: `${m.id}:x${n}`,
            message: m.id,
            text: part.text,
            ...(part.clipped ? { clipped: true } : {}),
          },
        ]
      : []
  if (part.type === 'reasoning') {
    const streaming = part.streaming === true
    if (!part.text.trim() && !streaming) return []
    const ms =
      part.time?.completed !== undefined
        ? Math.max(0, part.time.completed - part.time.created)
        : undefined
    return [
      {
        kind: 'thought',
        id: `${m.id}:r${n}`,
        message: m.id,
        text: part.text,
        ...(ms !== undefined ? { ms } : {}),
        ...(streaming ? { streaming } : {}),
        ...(part.clipped ? { clipped: true } : {}),
      },
    ]
  }
  return CARD_TOOLS.has(part.name) ? [] : stepsOf(m.id, part)
}

function addPart(open: Open, m: Assistant, part: PartRec, n: number, memo?: FoldMemo): void {
  const { turn } = open
  const entries = entriesOnce(memo, part, `${m.id}:${n}`, () => entriesOf(m, part, n))
  turn.entries.push(...entries)
  if (part.type === 'reasoning')
    for (const e of entries) turn.thoughtMs += e.kind === 'thought' ? (e.ms ?? 0) : 0
  if (part.type !== 'tool') return
  const id = `${m.id}:${part.id}`
  // One file is one card, however many records of it the call carries.
  const hand = (file: SentFile | undefined) => {
    if (file && !turn.files.some((have) => have.path === file.path)) turn.files.push(file)
  }
  hand(sentOf(part.state.metadata, id))
  if (part.name === 'todo_update') turn.todos = todosOf(part.state.input) ?? turn.todos
  if (part.name === 'plan_exit') turn.plan = str(record(part.state.input).plan) ?? turn.plan
  const saved = memoryOf(part.state.metadata)
  if (saved) turn.memory.push(saved)
  const calls = record(part.state.metadata).toolCalls
  if (Array.isArray(calls))
    calls.forEach((call, i) => {
      hand(sentOf(call, `${id}:${i}`))
    })
}

/** The engine's own words for a call it cut off: a person is told what happened instead (#1205). */
const CUT_OFF = /^Tool execution interrupted\b/

function close(open: Open, last: boolean, live: { running: boolean; waiting: boolean }): Turn {
  const { turn } = open
  turn.files = uniqueSent(turn.files)
  // The text after the last step is the answer; what was said before more steps stays a note.
  const lastStep = turn.entries.reduce((at, e, i) => (e.kind === 'step' ? i : at), -1)
  const tail = turn.entries.filter((e, i): e is Note => i > lastStep && e.kind === 'note')
  const m = open.lastAssistant
  if (tail.length && m) {
    turn.entries = turn.entries.filter((e, i) => !(i > lastStep && e.kind === 'note'))
    turn.answer = {
      id: m.id,
      text: tail.map((n) => n.text).join('\n\n'),
      streaming: last && live.running && m.time.completed === undefined,
      clipped: m.content.some((c) => c.type === 'text' && c.clipped === true),
      at: m.time.completed ?? m.time.created,
    }
  }
  const steps = turn.entries.filter((e): e is Step => e.kind === 'step')
  turn.steps = steps.length
  turn.failedSteps = steps.filter((s) => s.status === 'error').length
  const working = last && live.running && !open.idle
  turn.status = working
    ? live.waiting
      ? 'waiting'
      : 'running'
    : open.idle === 'interrupted' || (open.aborted && open.idle !== 'failed')
      ? 'stopped'
      : open.idle === 'failed' || turn.failure
        ? 'failed'
        : 'done'
  if (turn.status === 'stopped') delete turn.failure
  if (turn.status === 'stopped' && open.idle === 'interrupted' && open.idleReason === 'inactivity')
    turn.idled = true
  else delete turn.idled
  if (!working) {
    turn.endedAt = open.completed ?? turn.startedAt
    if (turn.lastSign) turn.lastSign = { at: Math.max(turn.lastSign.at, turn.endedAt) }
    // A step the engine left «running» in a turn that is over did not finish.
    const how = turn.status === 'stopped' ? (turn.idled ? 'idled' : 'stopped') : 'ended'
    turn.entries = turn.entries.map((e) =>
      e.kind === 'step' &&
      (e.status === 'running' || (e.status === 'error' && CUT_OFF.test(e.error ?? '')))
        ? { ...e, status: 'error', cutOff: how }
        : e,
    )
    turn.failedSteps = turn.entries.filter((e) => e.kind === 'step' && e.status === 'error').length
  }
  return turn
}

/** The chat's rows in order. `running` and `waiting` describe the newest turn. */
export function foldChat(
  messages: MessageRec[],
  live: { running: boolean; waiting: boolean },
  /** What was folded before (fold-memo.ts); only for messages that are never changed in place. */
  memo?: FoldMemo,
): Row[] {
  const rows: (Row | { kind: 'open'; open: Open })[] = []
  let open: Open | null = null
  const ensure = (id: string, at: number): Open => {
    if (!open) {
      open = begin(id, at)
      rows.push({ kind: 'open', open })
    }
    return open
  }
  for (const m of messages) {
    if (m.type === 'user') {
      open = begin(m.id, m.time.created)
      open.turn.user = {
        id: m.id,
        text: m.text,
        // An @-mention names a file in the words already; a mark («[Картинка 1]», #1146) is shown.
        files: (m.files ?? []).filter((f) => !f.mention || fileMark(f.mention)),
        clipped: m.clipped === true,
        at: m.time.created,
      }
      rows.push({ kind: 'open', open })
    } else if (m.type === 'assistant') {
      const o = ensure(m.id, m.time.created)
      // Work after the turn's end (a goal's next round, #1022): the turn goes on.
      if (o.idle) {
        delete o.idle
        delete o.idleReason
        delete o.completed
        o.aborted = false
      }
      o.lastAssistant = m
      o.turn.lastSign = signOf(m)
      m.content.forEach((part, n) => addPart(o, m, part, n, memo))
      if (m.model?.id) o.turn.tier = m.model.id
      if (m.tokens) {
        const had = o.turn.tokens ?? { input: 0, output: 0 }
        o.turn.tokens = {
          input: had.input + (m.tokens.input ?? 0),
          output: had.output + (m.tokens.output ?? 0) + (m.tokens.reasoning ?? 0),
        }
      }
      if (m.time.completed !== undefined) o.completed = m.time.completed
      if (m.error?.type === 'aborted') o.aborted = true
      else if (m.error && (m.error.message || m.failure))
        o.turn.failure = {
          ...(m.error.type ? { type: m.error.type } : {}),
          ...(m.error.message ? { message: m.error.message } : {}),
          ...(m.failure ? { words: m.failure } : {}),
        }
    } else if (m.type === 'idle') {
      if (!open) continue
      open.idle = m.outcome
      if (m.reason) open.idleReason = m.reason
      else delete open.idleReason
      open.completed = m.time.created
    } else if (m.type === 'compaction') {
      rows.push({ kind: 'compaction', id: m.id, ...(m.status ? { status: m.status } : {}) })
      open = null
    } else if (m.type === 'context-switched') {
      rows.push({ kind: 'context', id: m.id, ...(m.limit ? { limit: m.limit.context } : {}) })
    }
  }
  const lastOpen = rows.filter((r) => r.kind === 'open').at(-1)
  // A helper in the background is done when its result came back as a message naming it.
  const finished = new Set(
    messages.flatMap((m) =>
      m.type === 'synthetic' && m.metadata?.source === 'subagent' && m.metadata.childID
        ? [m.metadata.childID]
        : [],
    ),
  )
  return rows.map((row) => {
    if (row.kind !== 'open') return row
    const turn = close(row.open, row === lastOpen, live)
    turn.entries = turn.entries.map((e) =>
      e.kind === 'step' &&
      e.helper?.background &&
      e.status === 'done' &&
      !finished.has(e.helper.session ?? '')
        ? { ...e, status: 'running' }
        : e,
    )
    return { kind: 'turn', turn }
  })
}

type HelperStep = Step & { helper: HelperCall }

/** A helper's card among a turn's pieces (#1057): who, what, how it goes, its result. */
export interface HelperCard {
  id: string
  /** The message its call is in: asked whole when its result was cut. */
  message: string
  /** What it was asked to do, in a few words. */
  title: string
  agent?: string
  session?: string
  status: StepStatus
  output?: string
  background?: boolean
  clipped?: boolean
}

/** What the agent said on its way (#1064): text between the parts of its work, as it wrote it. */
export interface SaidPiece {
  id: string
  /** The message it is in: asked whole when its text was cut. */
  message: string
  text: string
  clipped?: boolean
}

/** The agent's questions and the person's answers (#1093), between the turn's work. */
export interface AskedCard {
  id: string
  status: AskedStatus
  items: AskedItem[]
}

export type TurnPiece =
  /** `caption`: the model's short thought over its actions, where it said nothing (#1072). */
  | { kind: 'work'; turn: Turn; caption?: string }
  | { kind: 'said'; said: SaidPiece }
  | { kind: 'helper'; helper: HelperCard }
  | { kind: 'asked'; asked: AskedCard }

const cardOf = (step: HelperStep): HelperCard => ({
  id: step.id,
  message: step.message,
  title: step.target ?? '',
  ...(step.helper.agent ? { agent: step.helper.agent } : {}),
  ...(step.helper.session ? { session: step.helper.session } : {}),
  status: step.status,
  ...(step.output ? { output: step.output } : {}),
  ...(step.helper.background ? { background: true } : {}),
  ...(step.clipped ? { clipped: true } : {}),
})

const isHelper = (e: Entry): e is HelperStep => e.kind === 'step' && e.helper !== undefined

type AskedStep = Step & { asked: AskedCall }
const isAsked = (e: Entry): e is AskedStep => e.kind === 'step' && e.asked !== undefined

/** Fewer words than this, and a thought may stand for the text its round did not have (#1072). */
export const CAPTION_WORDS = 20

// A thought is asked at every fold of its turn, and counting the words of a long one costs.
const briefs = new WeakMap<Thought, boolean>()
function brief(thought: Thought): boolean {
  const known = briefs.get(thought)
  if (known !== undefined) return known
  const text = thought.text.trim()
  const is = text !== '' && text.split(/\s+/).length < CAPTION_WORDS
  briefs.set(thought, is)
  return is
}

/**
 * The thoughts that caption their round's actions (#1072): finished, short, and in a round of the
 * model that said nothing — there they are the only words of what it is doing.
 */
export function captionsOf(turn: Pick<Turn, 'entries' | 'answer'>): Set<string> {
  // A round spoke when it said something on its way, or its text became the turn's answer.
  const spoke = new Set(turn.entries.filter((e) => e.kind === 'note').map((e) => e.message))
  if (turn.answer) spoke.add(turn.answer.id)
  return new Set(
    turn.entries
      .filter(
        (e): e is Thought =>
          e.kind === 'thought' && !e.streaming && !spoke.has(e.message) && brief(e),
      )
      .map((e) => e.id),
  )
}

/** When a run of work ended: its last step's end, where the engine sent the times. */
const endOf = (run: Entry[]): number | undefined =>
  run.reduce<number | undefined>(
    (at, e) => (e.kind === 'step' && e.endedAt !== undefined ? Math.max(at ?? 0, e.endedAt) : at),
    undefined,
  )

/**
 * A turn as it is drawn (#1056, #1064), in its order: what the agent did, what it said on its
 * way, what it did next — and a helper's card where it called one. Each part of the work is a
 * turn of its own — its steps and reasoning, its time, one line; only the last one carries how
 * the turn ended. The text after the last step is the turn's answer, not a piece.
 */
export function piecesOf(turn: Turn): TurnPiece[] {
  const captions = captionsOf(turn)
  // A turn that neither spoke on its way, nor captioned its actions, nor called a helper, nor
  // asked the person is one piece: itself.
  if (
    !turn.entries.some((e) => e.kind === 'note' || isHelper(e) || isAsked(e) || captions.has(e.id))
  )
    return [{ kind: 'work', turn }]
  const pieces: TurnPiece[] = []
  let run: Entry[] = []
  let from = turn.startedAt
  // The caption of the part being gathered, and one seen whose actions have not come yet.
  let caption: Thought | undefined
  let pending: Thought | undefined
  const work = (to: number | undefined, last: boolean) => {
    // After a helper that is done, and after its own words, the model goes on: the running part
    // is under them. While a helper works, its card is what the turn is doing.
    const after = pieces.at(-1)
    const goesOn =
      after?.kind === 'said' ||
      caption !== undefined ||
      (after?.kind === 'helper' && after.helper.status !== 'running') ||
      (after?.kind === 'asked' && after.asked.status !== 'waiting')
    if (run.length > 0 || (last && turn.status === 'running' && goesOn)) {
      const end = last ? to : (to ?? endOf(run))
      pieces.push({
        kind: 'work',
        turn: partOf(turn, run, pieces.length === 0, from, end, last),
        ...(caption ? { caption: caption.text.trim() } : {}),
      })
      from = end ?? from
    }
    run = []
    caption = undefined
  }
  // A caption with no actions after it, before words or a helper, is a thought in its place.
  const settle = () => {
    if (pending) run.push(pending)
    pending = undefined
  }
  for (const entry of turn.entries) {
    if (entry.kind === 'thought' && captions.has(entry.id)) {
      pending = pending
        ? { ...pending, text: `${pending.text.trim()} ${entry.text.trim()}` }
        : entry
      continue
    }
    if (entry.kind === 'note') {
      settle()
      work(undefined, false)
      const before = pieces.at(-1)
      // Two texts in a row are one: nothing was done between them.
      if (before?.kind === 'said')
        before.said = {
          ...before.said,
          text: `${before.said.text}\n\n${entry.text}`,
          ...(entry.clipped ? { clipped: true } : {}),
        }
      else
        pieces.push({
          kind: 'said',
          said: {
            id: entry.id,
            message: entry.message,
            text: entry.text,
            ...(entry.clipped ? { clipped: true } : {}),
          },
        })
      continue
    }
    if (isAsked(entry)) {
      settle()
      work(entry.asked.from, false)
      pieces.push({
        kind: 'asked',
        asked: { id: entry.id, status: entry.asked.status, items: entry.asked.items },
      })
      from = entry.asked.to ?? entry.asked.from
      continue
    }
    if (!isHelper(entry)) {
      // The caption's actions begin: the part before it ends, a new one starts under it.
      if (pending) {
        work(undefined, false)
        caption = pending
        pending = undefined
      }
      run.push(entry)
      continue
    }
    settle()
    work(entry.helper.from, false)
    pieces.push({ kind: 'helper', helper: cardOf(entry) })
    from = entry.helper.to ?? entry.helper.from
  }
  // Still running, the latest caption heads what comes next; a finished turn keeps it a thought.
  if (pending && turn.status === 'running') {
    work(undefined, false)
    caption = pending
    pending = undefined
  }
  settle()
  work(turn.endedAt, true)
  return pieces
}

function partOf(
  turn: Turn,
  entries: Entry[],
  first: boolean,
  startedAt: number,
  endedAt: number | undefined,
  last: boolean,
): Turn {
  const steps = entries.filter((e): e is Step => e.kind === 'step')
  const part: Turn = {
    ...turn,
    id: first ? turn.id : `${turn.id}:${entries[0]?.id ?? 'after'}`,
    entries,
    steps: steps.length,
    failedSteps: steps.filter((s) => s.status === 'error').length,
    thoughtMs: entries.reduce((ms, e) => ms + (e.kind === 'thought' ? (e.ms ?? 0) : 0), 0),
    startedAt,
    status: last ? turn.status : 'done',
  }
  if (last && turn.endedAt !== undefined) part.endedAt = turn.endedAt
  else if (!last) part.endedAt = endedAt ?? startedAt
  else delete part.endedAt
  if (!last) delete part.answer
  return part
}

export interface StepGroup {
  kind: 'group'
  id: string
  family: StepFamily
  server?: string
  steps: Step[]
  /** The run's time, when every step has one. */
  ms?: number
}

/** A run longer than this of alike steps in a row folds into one line. */
export const GROUP_OVER = 3

const alike = (a: Step, b: Step): boolean => a.family === b.family && a.server === b.server

/** The entries of the plain view: the reasoning between the steps is left out, so they close up. */
export const withoutThoughts = (entries: Entry[]): Entry[] =>
  entries.filter((entry) => entry.kind !== 'thought')

/** The entries as shown: long runs of alike steps as groups. A display rule — nothing is cut. */
export function groupEntries(entries: Entry[]): (Entry | StepGroup)[] {
  const out: (Entry | StepGroup)[] = []
  let run: Step[] = []
  const flush = () => {
    if (run.length > GROUP_OVER) {
      const first = run[0]!
      out.push({
        kind: 'group',
        id: `${first.id}+`,
        family: first.family,
        ...(first.server ? { server: first.server } : {}),
        steps: run,
        ...(run.every((s) => s.ms !== undefined)
          ? { ms: run.reduce((sum, s) => sum + s.ms!, 0) }
          : {}),
      })
    } else out.push(...run)
    run = []
  }
  for (const entry of entries) {
    if (
      entry.kind === 'step' &&
      entry.status !== 'running' &&
      (run.length === 0 || alike(run[0]!, entry))
    )
      run.push(entry)
    else {
      flush()
      if (entry.kind === 'step' && entry.status !== 'running') run.push(entry)
      else out.push(entry)
    }
  }
  flush()
  return out
}

/** An opened list longer than this many rows shows its start and its end, and a row between. */
export const ROWS_MAX = 12
const HEAD_ROWS = 3
const TAIL_ROWS = 5

export interface Bounded<E> {
  head: E[]
  /** Left out between the head and the tail; empty — the list is short enough. */
  hidden: E[]
  /** Steps among the hidden rows (a folded run counts its steps). */
  hiddenSteps: number
  tail: E[]
}

/** A long list bounded to about a screen (R2-08): nothing is dropped, the middle waits a press. */
export function boundEntries<E extends Entry | StepGroup>(rows: E[], max = ROWS_MAX): Bounded<E> {
  if (rows.length <= max) return { head: rows, hidden: [], hiddenSteps: 0, tail: [] }
  const hidden = rows.slice(HEAD_ROWS, rows.length - TAIL_ROWS)
  return {
    head: rows.slice(0, HEAD_ROWS),
    hidden,
    hiddenSteps: hidden.reduce(
      (n, row) => n + (row.kind === 'group' ? row.steps.length : row.kind === 'step' ? 1 : 0),
      0,
    ),
    tail: rows.slice(rows.length - TAIL_ROWS),
  }
}

/** A step's target as a row shows it: a path cut before its file name, an address without its scheme. */
export function targetParts(target: string): { head: string; tail?: string } {
  const bare = target.replace(/^https?:\/\//, '')
  if (bare !== target) return { head: bare }
  const path = /^[~./\w-]*\/[^\s]+$/.test(target) || isOneWindowsPath(target)
  if (!path || /[\\/]$/.test(target)) return { head: target }
  const at = target.length - pathName(target).length
  return { head: target.slice(0, at), tail: target.slice(at) }
}
