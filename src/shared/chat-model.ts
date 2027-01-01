/*
  The shapes the Buff Code machine screens are drawn from (#629): what the window shows of a
  machine — projects, sessions, the timeline, the docks, git, automations, workflows — as plain
  data the app hands in. Presentational: nothing here knows how it was fetched.
*/
import type { ChatIcon } from './sidebar/chat-icon.ts'
import type { Attachment } from './install-model.ts'

export interface BcProject {
  id: string
  name: string
  /** The directory on the machine. */
  path: string
  branch?: string
  sessions: number
  /** A relative time label of the last activity. */
  lastActive?: string
  /** The project's colour: a name of the avatar palette (`avatarColors`); absent — none chosen. */
  color?: string
  /** What the project is about (#1008), for people only: the agent never gets it. */
  description?: string
  /** Its notifications are off on this phone (#1243). */
  muted?: boolean
}

/**
 * Where a session was started: the window, the console, a phone — or, as a browser's build names
 * them (#964), this browser, or a device it cannot tell (a phone or another browser: the machine
 * reports both as «phone»).
 */
export type SessionOrigin = 'window' | 'console' | 'phone' | 'browser' | 'device'

/**
 * A starter offer of an empty chat (#993), in the reader's language: the short words on the button
 * and the whole request a tap puts into the box. The operator keeps the list; the host hands out a
 * few of them at random.
 */
export interface StarterOffer {
  id: string
  label: string
  prompt: string
}

/** A background task of a chat (#1226): a command or an agent that goes on beside the turn. */
export interface BackgroundTask {
  id: string
  kind: 'command' | 'agent'
  title: string
  /** When it started, ms: the list shows how long it goes. */
  started?: number
  /** An agent's own chat. */
  sessionID?: string
}

export interface BcSession {
  id: string
  projectId: string
  title: string
  origin: SessionOrigin
  when: string
  group: 'today' | 'yesterday' | 'older'
  /** The project's name, where the list spans projects (#891: the machine's Setup place). */
  project?: string
  running?: boolean
  /** The turn is over, its background task still goes (#1215): the chat will go on by itself. */
  background?: boolean
  /** How many background tasks the chat holds (#1226), the turn over or not. */
  backgroundTasks?: number
  /** Waits for the person: a permission, a question. */
  attention?: number
  /** How many answers came since the chat was last looked at (#1233), on any of the person's clients. */
  unread?: number
  /** In the group over the list (#1241), wherever the chat lives. */
  pinned?: boolean
  /** The person's own icon (#1241), in place of the stock one. */
  icon?: ChatIcon
  /** Brought over from another AI service (#973): its name — «ChatGPT». */
  imported?: string
  /** A run of an automation (#1100): folded into that automation's row. */
  run?: { automation: string; title: string }
  /** What the automations' list says of that automation: paused, or gone. */
  runNote?: 'paused' | 'deleted'
  /** Its notifications are off on this phone (#1243). */
  muted?: boolean
}

export interface BcModel {
  id: string
  name: string
  /** Whose model it is; absent where there is no provider to name — a cloud machine's tier (#965). */
  provider?: string
}

export interface BcAgent {
  id: string
  name: string
}

export type PermissionMode = 'ask' | 'edit' | 'full' | 'custom'

export type ToolStatus = 'running' | 'done' | 'error'

export type ActivityState = 'running' | 'waiting' | 'done' | 'stopped' | 'failed'

/** The kind of a step: decides its icon. */
export type StepKind =
  | 'read'
  | 'folder'
  | 'edit'
  | 'create'
  | 'shell'
  | 'search'
  | 'web'
  | 'helper'
  | 'skill'
  | 'connection'
  | 'draw'
  | 'code'
  | 'memory'
  | 'note'
  | 'other'

/** One step of a turn: what was done, on what, how long, how it ended. */
export interface ActivityStep {
  kind: 'step'
  id: string
  icon: StepKind
  /** «Прочитал файл» */
  verb: string
  /** A file, a command, a query: cut with an ellipsis. */
  target?: string
  /** The end of the target that is never cut: a path's file name. */
  targetTail?: string
  /** «2 с» */
  duration?: string
  status: ToolStatus
  /** Said aloud where the icon alone shows the status: «не удалось», «выполняется». */
  statusLabel?: string
  /** What the step took and gave, each under its caption; shown when the row is opened. */
  details?: { label: string; text: string; prose?: true }[]
  /** The screen holds only the start of the details (#903): opening the row asks for the whole. */
  clipped?: boolean
}

export type ActivityRow =
  | ActivityStep
  /** A run of alike steps as one row — «Прочитал 12 файлов» — that opens in place. */
  | {
      kind: 'group'
      id: string
      icon: StepKind
      label: string
      duration?: string
      steps: ActivityStep[]
    }
  /**
   * The model's reasoning in its place among the steps (#1016): its title — «Размышляет» while
   * it comes, «Думал 12 с» after — over a window of its last lines that opens whole.
   */
  | {
      kind: 'thoughts'
      id: string
      label: string
      markdown: string
      /** The model is still writing it: the window follows the newest words. */
      streaming?: boolean
      /** The screen holds only the start (#903): the id of a fragment still cut — it names its message. */
      cut?: string
    }

/** A picture among a chat's files, as its tile needs it. */
export interface PictureFile {
  id: string
  path: string
  name: string
  mime: string
  bytes: number
  note?: string
  preview?: string
  pending?: boolean
  ratio?: number
  /** The number of its mark in the person's message (#1146): «1» for «[Картинка 1]». */
  mark?: number
}

export type TimelineItem =
  | {
      kind: 'user'
      id: string
      text: string
      when: string
      attachments?: Attachment[]
      /** The timeline holds only the start (#903): «Show all» fetches the whole. */
      clipped?: boolean
    }
  | {
      kind: 'assistant'
      id: string
      markdown: string
      model?: string
      streaming?: boolean
      clipped?: boolean
      /**
       * What the agent said on its way (#1064), between the parts of its work: the text alone —
       * the actions and the model's name stand under the turn's answer.
       */
      said?: boolean
    }
  /**
   * What the agent did in one turn (#972), as ONE line that opens its steps: «Работал 21 с ·
   * 9 шагов». The host words everything; the screen draws it.
   */
  | {
      kind: 'activity'
      id: string
      state: ActivityState
      /** The model's short thought over these actions, where it said nothing (#1072). */
      caption?: string
      /** The whole line once the turn is over; while it runs — «Работает», said aloud only. */
      line: string
      /**
       * While it runs, the line itself (#1024): the latest thing a person understands — the
       * model's own sentence, else the step in words («Читает a.txt»). The clock is the screen's.
       */
      doing?: string
      /**
       * While it runs, under its closed line (#1016): «5 шагов» and the action now — absent
       * when the line itself is that step.
       */
      progress?: { steps?: string; latest?: string }
      /** While it runs, under its closed line: the reasoning the model writes right now. */
      live?: Extract<ActivityRow, { kind: 'thoughts' }>
      /**
       * What the part amounts to (#1064), as pills beside the line: «3 шага», «5 действий» — and
       * the kinds of its actions, named once each: «Чтение, Поиск». The same on every client.
       */
      badges?: string[]
      kinds?: string
      /** Over the opened rows, muted: «Думал 12 с · 2 шага не удались». */
      note?: string
      rows: ActivityRow[]
      /** The turn was stopped or failed and may be asked again: «Повторить» under its line. */
      retry?: boolean
      /** Why it stopped by itself (#1205), said beside «Повторить»: the line may be far above. */
      reason?: string
      /** A long list shows its start and its end: the rows from `from` up to `to` wait a press. */
      fold?: { from: number; to: number; label: string }
    }
  | { kind: 'background'; id: string; tasks: { title: string; status: ToolStatus }[] }
  /**
   * What the agent saved to memory in this turn (#972), with what became of it since: still
   * there, changed, taken back; null — the memory was not read.
   */
  | {
      kind: 'memory'
      id: string
      text: string
      scope: 'account' | 'project'
      status: 'saved' | 'edited' | 'removed' | null
    }
  /** The plan «План» mode wrote (#972): Markdown, a card of its own — what the person approves. */
  | { kind: 'plan'; id: string; markdown: string; clipped?: boolean }
  /** The model's to-do list (#752, `todo_update`): the whole list as of this call. */
  | { kind: 'todo'; id: string; items: TodoItem[]; clipped?: boolean }
  /** A subagent's call (#753): its session opens read-only; the result is Markdown. */
  | {
      kind: 'subagent'
      id: string
      title: string
      agent?: string
      status: ToolStatus
      sessionID?: string
      output?: string
      background?: boolean
      /** Made of a call the machine sent only the start of (#995): the card asks for its whole. */
      clipped?: boolean
    }
  /** The agent's questions and the person's answers (#1093): a card between the turn's work. */
  | { kind: 'asked'; id: string; status: AskedStatus; items: AskedItem[] }
  /** A file the agent handed over (#708): the path inside the session's folder. */
  | {
      kind: 'file'
      id: string
      path: string
      name: string
      mime: string
      bytes: number
      note?: string
      /** A picture's small view, once the host has it: the picture is shown, not named (#1033). */
      preview?: string
      /** The small view is on its way: a tile holds its place meanwhile. */
      pending?: boolean
      /** Width to height, when known: the tile's shape before the picture comes. */
      ratio?: number
    }
  /** Pictures the agent handed over one after another (#1033): tiles in one wrapping row. */
  | { kind: 'pictures'; id: string; files: PictureFile[] }
  /** A service notice (#711): the goal, a workflow — a label and what happened. */
  | { kind: 'notice'; id: string; label: string; summary?: string }
  /**
   * A failed turn. `files` (#757): the model refused a request with files — the card offers to
   * analyse them with code, switch the model or go on without them. `details` (#929): the original
   * words, folded under «Technical details» — the text says what happened and what to do.
   */
  | { kind: 'error'; id: string; text: string; details?: string; files?: { names: string[] } }
  /**
   * A context compaction (#761): its summary for the model, clipped as the timeline comes; the
   * whole text is fetched when the person opens it. No status — an old service.
   */
  | {
      kind: 'compaction'
      id: string
      when: string
      status?: CompactionStatus
      summary?: string
    }

export type CompactionStatus = 'running' | 'completed' | 'failed'

/** The ways on after a refusal with files (#757). */
export type FileChoice = 'analyze' | 'switch-model' | 'without-files'

export type TodoStatus = 'pending' | 'in_progress' | 'completed'
export interface TodoItem {
  content: string
  status: TodoStatus
}

/** `waiting` — the dock asks it now; `dismissed` — the person closed the questions (#1093); `broken` — the turn stopped first (#1312). */
export type AskedStatus = 'waiting' | 'answered' | 'dismissed' | 'broken'

/** One of the agent's questions and what the person picked or wrote; empty — no answer. */
export interface AskedItem {
  header?: string
  question: string
  answer: string[]
  /** The person's own words, not an offered option. */
  own?: boolean
}

/** A subagent of the session (#753): the working ones sit behind the composer's icon (#762). */
export interface SubagentRef {
  id: string
  title: string
  status: ToolStatus
  sessionID?: string
  /** The agent that runs it (#762). */
  agent?: string
}

/** The session's goal for the bar above the composer (#711). */
export interface GoalBarState {
  line: string
  /** The goal as the person set it, whole (#1004): opened from the bar. */
  text?: string
  reason?: string
  status: 'active' | 'checking' | 'paused' | 'complete'
}

export interface PermissionRequest {
  title: string
  hint?: string
  patterns: string[]
  diffFile?: string
  subagent?: boolean
  /** What «always» would cover; absent when «always» is not offered. */
  alwaysNote?: string
}

export interface QuestionOption {
  value: string
  label: string
  hint?: string
}

export interface Question {
  text: string
  options: QuestionOption[]
  multiple?: boolean
}

export interface McpOption {
  value: string
  label: string
}

/** A field of a server's or the setup agent's form (#765): secrets are typed unseen, options may take own answers. */
export type McpField =
  | { key: string; kind: 'text'; label: string; hint?: string }
  | { key: string; kind: 'secret'; label: string; hint?: string }
  | { key: string; kind: 'switch'; label: string }
  | { key: string; kind: 'select'; label: string; options: McpOption[]; custom?: boolean }
  | { key: string; kind: 'multi'; label: string; options: McpOption[]; custom?: boolean }
  | { key: string; kind: 'link'; label: string; url: string }

export interface McpRequest {
  server: string
  message: string
  fields: McpField[]
}

export interface WebSearchRequest {
  /** Providers to pick from — when the machine asks which one. */
  providers: { id: string; name: string }[]
  /**
   * Who will search, in words (#1000) — when the machine only asks whether to search at all:
   * «Exa, Parallel». Then there is nothing to pick, and «allow» is the whole answer.
   */
  via?: string
}

export type Dock =
  | { kind: 'permission'; request: PermissionRequest }
  /** `plan` — the approval of a plan (R2-13): one clear «go ahead», or a remark on what to change. */
  | {
      kind: 'question'
      questions: Question[]
      /** The question it opens at; the first when absent. */
      index?: number
      plan?: boolean
      /** The engine's long-chat question (#1157): answered with «don't ask again». */
      longChat?: boolean
    }
  | { kind: 'mcp'; request: McpRequest }
  | { kind: 'websearch'; request: WebSearchRequest }

export interface ChangedFile {
  path: string
  status: 'modified' | 'added' | 'deleted'
  added: number
  removed: number
  diff: string[]
}

export interface FileNode {
  path: string
  name: string
  kind: 'dir' | 'file'
  depth: number
}

export interface Usage {
  cost: string
  /** The context window's use, 0..100. */
  percent: number
  tokens: { input: number; output: number; cache: number; reasoning: number }
  turns: { title: string; tokens: number; cost: string }[]
}

export interface GitState {
  branch?: string
  ahead: number
  behind: number
  changes: { path: string; status: ChangedFile['status'] }[]
  branches: string[]
  history: { hash: string; subject: string; when: string }[]
}

export interface TrustItem {
  id: string
  kind: 'hook' | 'command'
  title: string
  note: string
}

export interface SideMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  tools?: string[]
}

export interface SessionDetails {
  directory: string
  branch?: string
  baseBranch?: string
  origin: SessionOrigin
  created: string
  /** `on` — whether the connection is on in this chat; absent — the engine has no per-chat switch. */
  mcp: { name: string; ok: boolean; on?: boolean }[]
  lsp: string[]
}

export interface Automation {
  id: string
  title: string
  schedule: string
  next?: string
  paused: boolean
  runs: number
  last?: string
  state: 'idle' | 'running' | 'waiting'
}

export interface AutomationRun {
  id: string
  when: string
  source: 'manual' | 'schedule'
  status: 'done' | 'failed' | 'running' | 'waiting'
  summary?: string
}

export interface WorkflowArg {
  name: string
  type: 'string' | 'number' | 'boolean'
  required: boolean
  description?: string
}

export interface Workflow {
  id: string
  name: string
  description: string
  whenToUse?: string
  args: WorkflowArg[]
  lastRun?: string
}

export interface WorkflowRun {
  id: string
  label: string
  workflow?: string
  state: 'running' | 'done' | 'failed' | 'paused'
  elapsed: string
  tokens: { total: number; input: number; output: number; cache: number }
  files: {
    added: number
    modified: number
    deleted: number
    linesAdded: number
    linesDeleted: number
  }
  phases: { title: string; status: ToolStatus; actor?: string }[]
  waiting?: { actor: string }[]
  questions?: { id: string; actor: string; text: string }[]
  artifacts?: { name: string; version: number }[]
  result?: string
  log: string[]
  amended?: boolean
}

export interface SlashCommand {
  name: string
  description: string
  source: 'builtin' | 'project' | 'skill' | 'agent'
}

export type ScheduleKind = 'daily' | 'weekly' | 'monthly'

export interface AutomationDraft {
  title: string
  schedule: ScheduleKind
  /** 0 = Monday … 6 = Sunday, for a weekly schedule. */
  days: number[]
  dayOfMonth: number
  time: string
  task: string
  projectName?: string
  mode: PermissionMode
  modelName?: string
  /** The preview line: «ежедневно в 09:00 · следующий запуск — завтра 09:00». */
  preview?: string
}

/** The order of the projects (#938): the latest session first, or by name. */
export type ProjectSort = 'recent' | 'name'

/** What the machine's main screen lists (#938): recent sessions of all projects, or the projects. */
export type ProjectsView = 'recent' | 'projects'
