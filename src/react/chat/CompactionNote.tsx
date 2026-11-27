/** @jsxRuntime automatic */
// The note where a chat was compacted (#969, W14): the earlier messages became a summary; the
// summary itself opens on a press, read whole from the machine (session.compaction).
import { useState } from 'react'
import { History } from 'lucide-react'
import { Button } from '../Button.tsx'
import { NoticeRow } from '../ChatParts.tsx'
import { Spinner } from '../Spinner.tsx'
import { useChatHost } from './host.tsx'

export function CompactionNote({
  status,
  summary,
}: {
  status?: 'running' | 'completed' | 'failed'
  /** Reads the summary; null — the machine cannot say it. */
  summary: (() => Promise<string>) | null
}) {
  const { t } = useChatHost()
  const [text, setText] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  if (status === 'running')
    return (
      <NoticeRow>
        <span className="inline-flex items-center gap-2">
          <Spinner size={14} label={t('chat.compacting')} /> {t('chat.compacting')}
        </span>
      </NoticeRow>
    )
  const toggle = () => {
    if (open) return setOpen(false)
    setOpen(true)
    if (text !== null || !summary) return
    setBusy(true)
    summary().then(
      (got) => {
        setText(got || t('compact.noSummary'))
        setBusy(false)
      },
      () => {
        setText(t('compact.noSummary'))
        setBusy(false)
      },
    )
  }
  return (
    <div className="flex flex-col gap-2">
      <NoticeRow
        icon={History}
        action={
          summary && (
            <Button variant="ghost" size="sm" aria-expanded={open} loading={busy} onClick={toggle}>
              {t(open ? 'compact.hide' : 'compact.show')}
            </Button>
          )
        }
      >
        {t('chat.compacted')}
      </NoticeRow>
      {open && text !== null && (
        <p className="ui-note border-l-2 border-(--border) pl-3 whitespace-pre-wrap">{text}</p>
      )}
    </div>
  )
}
