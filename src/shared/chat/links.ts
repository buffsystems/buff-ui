// Where a file named in a chat opens (#969). The host builds it — it knows the chat's folder and
// its own routes; the turn's components only ask.
export interface FileLinks {
  /** A handed-over file (a card): its address in the app. */
  href(path: string): string | null
  open(path: string): void
  /** A name in running text: its address only when it reads as a file. */
  textHref(path: string): string | null
  textOpen(path: string): void
}

/** What became of a note the agent saved in a chat: still there, changed since, taken out. */
export type NoteStatus = 'saved' | 'edited' | 'removed'
