// A chat's messages as a machine hands them to a client (#972): the shapes the shared chat
// logic reads. One definition for every client — the phone's and the web's machine API
// (`machine-api.ts` re-exports these) and the desktop window, whose engine stores the same.

export interface ToolPartRec {
  type: 'tool'
  id: string
  name: string
  state: {
    status: 'streaming' | 'running' | 'completed' | 'error'
    input?: unknown
    content?: { type: string; text?: string }[]
    error?: { type?: string; message?: string }
    metadata?: unknown
  }
  /** When the call was made, started running and settled — a step's duration is `completed - ran`. */
  time?: { created: number; ran?: number; completed?: number }
  /** Long output was cut: `session.message` returns the message whole. */
  clipped?: boolean
}

export type PartRec =
  | {
      type: 'text'
      text: string
      clipped?: boolean
      /** Still being written: `text` is what the model wrote so far and grows with every push. */
      streaming?: boolean
    }
  | {
      type: 'reasoning'
      text: string
      clipped?: boolean
      /** The model is thinking right now: the text grows with every push. */
      streaming?: boolean
      time?: { created: number; completed?: number }
    }
  | ToolPartRec

export interface ExplainedRec {
  text: string
  action?: string
  details: string
}
export type FailureRec = Partial<Record<'ru' | 'en', ExplainedRec>>

export interface SentFileRec {
  mime?: string
  name?: string
  data?: string
  mention?: unknown
  /** Its bytes (#1078): the transcript names a file without them; the whole message has them. */
  size?: number
  withheld?: boolean
}

/** A file the agent handed over: `metadata.sent` of a tool call or of a nested Code Mode call. */
export interface SentRec {
  /** A path inside the chat's folder, or absolute under the machine's home. */
  file: string
  name: string
  mime: string
  bytes: number
  note?: string
}

/** One message of a chat as the machine sends it; the same shape `toTimeline` reads. */
export type MessageRec =
  | {
      type: 'user'
      id: string
      text: string
      files?: SentFileRec[]
      clipped?: boolean
      time: { created: number }
    }
  | {
      type: 'assistant'
      id: string
      content: PartRec[]
      model?: { id: string; providerID?: string }
      error?: { type?: string; message?: string; status?: number }
      failure?: FailureRec
      time: { created: number; completed?: number }
      /** What the answer used, as the engine counts it (shown only in the detailed view). */
      tokens?: { input?: number; output?: number; reasoning?: number }
    }
  | {
      type: 'synthetic'
      id: string
      description?: string
      text?: string
      metadata?: { source?: string; summary?: string; childID?: string }
      failure?: FailureRec
      time: { created: number }
    }
  | {
      type: 'compaction'
      id: string
      status?: 'running' | 'completed' | 'failed'
      summary?: string
      time: { created: number }
    }
  | {
      /** The turn's end: `interrupted` — stopped, by the person unless `reason` says otherwise. */
      type: 'idle'
      id: string
      outcome: 'succeeded' | 'failed' | 'interrupted'
      /** Why it was interrupted (#1106): `inactivity` — nothing happened for long, the engine stopped it. */
      reason?: 'user' | 'superseded' | 'inactivity'
      time: { created: number }
    }
  | {
      /** The chat's context cap changed; no limit — back to the whole window. */
      type: 'context-switched'
      id: string
      limit?: { context: number }
      time: { created: number }
    }

export type MemoryScope = 'account' | 'project'

/**
 * The record of a `memory_save` call (`metadata.memory` of its tool part): what the agent saved.
 * The transcript shows it as «saved to memory» with an undo — `memory.note.remove` by `id`.
 */
export interface MemorySavedRec {
  action: 'saved'
  scope: MemoryScope
  id: string
  text: string
}
