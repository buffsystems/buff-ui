/** @jsxRuntime automatic */
import { Undo2 } from 'lucide-react'
import { Button } from '../Button.tsx'
import { Callout } from '../Callout.tsx'
import { ConfirmDialog } from '../ConfirmDialog.tsx'
import { FileList, FileRow } from '../Files.tsx'
import {
  chatWords,
  revertedLine,
  revertFileNote,
  revertPrompt,
  type RevertPreview,
} from '../../shared/chat/index.ts'
import { useLocale } from '../locale.tsx'

/**
 * Вопрос перед откатом чата к сообщению (#1159) — один для окна и веба: что пропадёт, какие
 * файлы вернутся (или что они останутся как есть), «Только переписку» и «Откатить».
 */
export function RevertDialog({
  open,
  preview,
  busy = false,
  onRevert,
  onCancel,
}: {
  open: boolean
  /** Что откат сделает с файлами, как его посчитала машина. */
  preview: RevertPreview
  busy?: boolean
  /** `files` — вернуть и файлы; false — только переписку. */
  onRevert: (files: boolean) => void
  onCancel: () => void
}) {
  const t = chatWords(useLocale())
  const asked = revertPrompt(preview, t)
  return (
    <ConfirmDialog
      open={open}
      title={asked.title}
      message={asked.text}
      confirmLabel={asked.confirm}
      danger={asked.danger}
      busy={busy}
      onConfirm={() => onRevert(true)}
      onCancel={onCancel}
      {...(asked.chatOnly
        ? { secondaryLabel: asked.chatOnly, onSecondary: () => onRevert(false) }
        : {})}
    >
      {asked.chatOnly && (
        <FileList label={asked.title}>
          {preview.files.map((file) => (
            <FileRow key={file.path} name={file.path} kind="file" size={revertFileNote(file, t)} />
          ))}
        </FileList>
      )}
    </ConfirmDialog>
  )
}

/** Полоса над полем ввода после отката (#1159): что вернулось и «Вернуть как было». Слова — по
 *  языку интерфейса, без хозяина чата: полоса стоит и над полем ввода, вне ленты. */
export function RevertedBar({ files, onBringBack }: { files: number; onBringBack: () => void }) {
  const locale = useLocale()
  const t = chatWords(locale)
  return (
    <Callout
      compact
      icon={Undo2}
      role="status"
      action={
        <Button size="sm" variant="outline" onClick={onBringBack}>
          {t('reverted.back')}
        </Button>
      }
    >
      {revertedLine(files, t, locale)}
    </Callout>
  )
}
