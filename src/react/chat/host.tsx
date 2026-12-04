/** @jsxRuntime automatic */
// What the chat's components ask of the app that shows them (#972): its words and language, and
// the few things only it can do — read a file of the chat, name a model, tell a refusal's words.
// The web client and the desktop window each give their own; the components are one.
import { createContext, useContext, type ReactNode } from 'react'
import type { Locale, SentFileRec, Translate } from '../../shared/chat/index.ts'

export interface ChatHost {
  /** The shared chat words in the app's language (`chatWords(locale)`, or the app's own). */
  t: Translate
  locale: Locale
  /** The bytes of a file of the chat; absent — files are named and not shown or saved. */
  readFile?: (path: string) => Promise<Blob>
  /**
   * Which of these paths, as an answer writes them, are files of the chat's folder that are there
   * (#1048): only those are links. Absent — every path the app knows is a link.
   */
  fileExists?: (paths: string[]) => Promise<ReadonlySet<string>>
  /**
   * A picture of the chat made small (#1033): what its tile shows. Asked every time a tile comes
   * on screen and whenever `picturesStamp` changes, so the host answers with the file as it is
   * now — a picture rewritten since is never shown as it was. Rejects when there is nothing to
   * show small: the picture is then a file's card. Absent — the tile reads the file itself.
   */
  readThumb?: (file: { path: string; bytes: number }) => Promise<{ uri: string }>
  /** The preview the host already holds for a path: shown at once while it is asked again. */
  knownThumb?: (path: string) => { uri: string } | undefined
  /** Changes when the chat's files may have been rewritten (a turn ended, a file was handed over). */
  picturesStamp?: string | number
  /** Hands a file to the person; absent — the browser's download. */
  saveFile?: (blob: Blob, name: string) => void
  /**
   * The files of a request with their bytes (#1078): the transcript holds them back — the host
   * asks for the message whole, once. Listed as the turn lists them (no mentions). Absent — a
   * held-back file is named only.
   */
  wholeFiles?: (message: string) => Promise<SentFileRec[]>
  /** How the model of an answer is named beside it («Сильная», «Sonnet»); undefined — not named. */
  modelName?: (model: string | undefined) => string | undefined
  /** A failure's words for a person where it has them (a machine's refusal); null — it has none. */
  refusal?: (err: unknown) => string | null
}

const Host = createContext<ChatHost | null>(null)

export function ChatHostProvider({ host, children }: { host: ChatHost; children: ReactNode }) {
  return <Host.Provider value={host}>{children}</Host.Provider>
}

export function useChatHost(): ChatHost {
  const host = useContext(Host)
  if (!host) throw new Error('@buff/ui: wrap the chat in <ChatHostProvider>')
  return host
}

/** The browser's download of a blob: the default `saveFile`. */
export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
