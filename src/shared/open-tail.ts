const FENCE = /^ {0,3}(```|~~~)/

/** A block of code is open: whatever is in it stands as typed. */
const inFence = (markdown: string): boolean =>
  (markdown.match(/^ {0,3}(```|~~~)/gm)?.length ?? 0) % 2 === 1

const times = (text: string, mark: string): number => text.split(mark).length - 1

/**
 * The text of an answer still being written, with the marks it stops in the middle of closed
 * (#1303): «see [the notes](https://exam» is «see the notes», «the `conf» — code, «a **bo» — bold.
 * Otherwise the reader sees the marks for a moment under every link, name and bold word.
 */
export function withClosedTail(markdown: string): string {
  const at = markdown.lastIndexOf('\n') + 1
  if (inFence(markdown) || FENCE.test(markdown.slice(at))) return markdown
  let line = markdown.slice(at).replace(/!?\[([^\]]*)\]\([^)]*$/, '$1')
  if (times(line, '`') % 2) line = line.endsWith('`') ? line.slice(0, -1) : `${line}\``
  if (times(line.replace(/`[^`]*`/g, ''), '**') % 2) {
    const words = line.trimEnd()
    if (words.endsWith('**')) line = words.slice(0, -2)
    else line = `${words}${/[^*]\*$/.test(words) ? '*' : '**'}`
  }
  return markdown.slice(0, at) + line
}
