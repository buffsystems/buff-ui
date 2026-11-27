// Files the agent handed over in a turn, once each (#969). A picture drawn in a cloud chat leaves
// its record in the drawing call — and a model often hands the same file over again with
// send_file: the first names it from the machine's home, the second from the chat's folder. One
// file is one card. Pure.

export interface SentFileLike {
  path: string
  name: string
  bytes: number
  note?: string
}

/** The same file named two ways: equal paths, or one path ending with the other, relative, one. */
export function sameSent(a: SentFileLike, b: SentFileLike): boolean {
  if (a.name !== b.name || a.bytes !== b.bytes) return false
  if (a.path === b.path) return true
  const [long, short] = a.path.length >= b.path.length ? [a.path, b.path] : [b.path, a.path]
  return !short.startsWith('/') && long.endsWith(`/${short}`)
}

/**
 * `files` without repeats, in their first places. The card that stays carries the note of
 * whichever record has one — the drawing has none, the hand-over does.
 */
export function uniqueSent<F extends SentFileLike>(files: F[]): F[] {
  const out: F[] = []
  for (const file of files) {
    const at = out.findIndex((known) => sameSent(known, file))
    if (at < 0) out.push(file)
    else if (!out[at]!.note && file.note) out[at] = { ...out[at]!, note: file.note }
  }
  return out
}
