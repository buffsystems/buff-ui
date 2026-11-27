/** @jsxRuntime automatic */
// A chat's rows on screen (#969, #972): its turns, a context compaction's note between them,
// and — in the detailed view — a change of the context's limit. One composition for the web
// client and the desktop window; what differs between them comes in as the turn's actions and
// through the chat's host.
import type { Density, FileLinks, Row, Turn } from '../../shared/chat/index.ts'
import { NoticeRow } from '../ChatParts.tsx'
import { CompactionNote } from './CompactionNote.tsx'
import { useChatHost } from './host.tsx'
import { TurnView, type TurnActions } from './TurnView.tsx'

export function TranscriptRows({
  rows,
  density,
  now,
  busy,
  actions,
  links,
  onSteps,
  editing,
  summaryOf,
}: {
  /** The chat folded into rows (`foldChat`). */
  rows: readonly Row[]
  density: Density
  /** The clock of the running turn (ms). */
  now: number
  /** The chat is working: nothing can be asked again meanwhile. */
  busy: boolean
  actions: TurnActions
  links: FileLinks | null
  /** Opens a turn's steps beside the chat, where the app has room for that. */
  onSteps?: (turn: Turn) => void
  /** The turn whose request is being edited in the box. */
  editing?: string
  /** A compaction's summary for the model, asked when the person opens the note; null — not to be had. */
  summaryOf: ((id: string) => Promise<string>) | null
}) {
  const { t } = useChatHost()
  const last = [...rows].reverse().find((row) => row.kind === 'turn')
  return (
    <>
      {rows.map((row, i) => {
        if (row.kind === 'compaction')
          return (
            <CompactionNote
              key={row.id}
              status={row.status}
              summary={summaryOf ? () => summaryOf(row.id) : null}
            />
          )
        if (row.kind === 'context')
          return density === 'verbose' ? (
            <NoticeRow key={row.id}>{t('verbose.contextLimit')}</NoticeRow>
          ) : null
        // A model is named beside an answer only when it changed since the answer before.
        const before = rows
          .slice(0, i)
          .flatMap((r) => (r.kind === 'turn' && r.turn.tier ? [r.turn.tier] : []))
          .at(-1)
        return (
          <TurnView
            key={row.turn.id}
            turn={row.turn}
            last={row === last}
            now={row.turn.status === 'running' ? now : 0}
            density={density}
            busy={busy}
            previousModel={before}
            actions={actions}
            links={links}
            {...(onSteps ? { onSteps } : {})}
            editing={editing === row.turn.id}
          />
        )
      })}
    </>
  )
}
