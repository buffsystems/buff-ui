// Pictures in a chat's rows (#1033): files the agent handed over one after another, each with a
// small view (or one on its way), become one row of tiles. A picture without one stays a file's
// card, as any other file. Pure.
import type { TimelineItem } from './chat-model.ts'

type FileItem = Extract<TimelineItem, { kind: 'file' }>

const tile = (item: TimelineItem): item is FileItem =>
  item.kind === 'file' && item.mime.startsWith('image/') && Boolean(item.preview || item.pending)

/** The rows with every run of picture files folded into one `pictures` row, named by its first. */
export function groupPictures(items: readonly TimelineItem[]): TimelineItem[] {
  const rows: TimelineItem[] = []
  for (const item of items) {
    const last = rows[rows.length - 1]
    if (!tile(item)) rows.push(item)
    else if (last?.kind === 'pictures')
      rows[rows.length - 1] = { ...last, files: [...last.files, item] }
    else rows.push({ kind: 'pictures', id: item.id, files: [item] })
  }
  return rows
}
