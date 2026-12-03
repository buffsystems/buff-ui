// A chat's records as the phone's timeline, the way the app folds them (#1064, #1072): the
// person's words, each piece of the turn — a caption over its work — and the answer.
import type { TimelineItem } from '../../src/native/screens/buffcode/index.ts'
import { activityOf, chatWords, foldChat, piecesOf } from '../../src/shared/chat/index.ts'
import type { WorkChat } from '../chat/work-states.ts'

export function itemsOf(chat: WorkChat): TimelineItem[] {
  const t = chatWords('ru')
  const items: TimelineItem[] = []
  for (const row of foldChat(chat.messages, { running: chat.running, waiting: false })) {
    if (row.kind !== 'turn') continue
    const { turn } = row
    if (turn.user)
      items.push({ kind: 'user', id: turn.user.id, text: turn.user.text, when: '14:02' })
    const pieces = piecesOf(turn)
    pieces.forEach((piece, n) => {
      if (piece.kind === 'said')
        items.push({ kind: 'assistant', id: piece.said.id, markdown: piece.said.text, said: true })
      if (piece.kind !== 'work') return
      const activity = activityOf(piece.turn, t, 'ru', new Set(), n === pieces.length - 1)
      if (activity) items.push(piece.caption ? { ...activity, caption: piece.caption } : activity)
    })
    if (turn.answer)
      items.push({ kind: 'assistant', id: turn.answer.id, markdown: turn.answer.text })
  }
  return items
}
