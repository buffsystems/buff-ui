/** @jsxRuntime automatic */
import { useEffect, useState } from 'react'
import { Check, Copy, Download, TextCursorInput, Trash2 } from 'lucide-react'
import { Button } from './Button.tsx'
import { Dialog, DialogBody, DialogFooter } from './Dialog.tsx'
import { useWords } from './words.ts'
import type { AttachmentShown } from '../shared/chat/attachment-view.ts'

export type { AttachmentShown }

/**
 * An attachment opened from its chip or its mark (#1201): a picture large, a text whole, any
 * other file by its name and size. In the box being written a pasted text expands back into the
 * message (`onExpand`) and any attachment comes off (`onRemove`); a sent one is only read, copied
 * or saved. Every action closes the dialog.
 */
export function AttachmentPreview({
  name,
  shown,
  onClose,
  onExpand,
  onRemove,
  onDownload,
}: {
  name: string
  shown: AttachmentShown
  onClose: () => void
  /** The box being written: the text goes where its mark stands. */
  onExpand?: () => void
  onRemove?: () => void
  onDownload?: () => void
}) {
  const words = useWords()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(id)
  }, [copied])
  const then = (act: () => void) => () => {
    act()
    onClose()
  }
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  const actions = [
    shown.view === 'text' && (
      <Button
        key="copy"
        variant="ghost"
        leadingIcon={copied ? Check : Copy}
        onClick={() => void copy(shown.text)}
      >
        {copied ? words.copied : words.copy}
      </Button>
    ),
    onDownload && (
      <Button key="download" variant="ghost" leadingIcon={Download} onClick={then(onDownload)}>
        {words.download}
      </Button>
    ),
    onRemove && (
      <Button key="remove" variant="ghost" leadingIcon={Trash2} onClick={then(onRemove)}>
        {words.remove}
      </Button>
    ),
    onExpand && shown.view === 'text' && (
      <Button key="expand" variant="primary" leadingIcon={TextCursorInput} onClick={then(onExpand)}>
        {words.expandIntoMessage}
      </Button>
    ),
  ].filter(Boolean)
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={name} size="lg">
      <DialogBody>
        {shown.view === 'picture' ? (
          <img className="ui-picture-whole" src={shown.src} alt={name} />
        ) : shown.view === 'text' ? (
          <pre className="ui-pasted-whole">{shown.text}</pre>
        ) : shown.view === 'file' ? (
          <p className="ui-attachment-preview__file">
            {[shown.size, shown.note ?? words.fileNotShown].filter(Boolean).join(' · ')}
          </p>
        ) : (
          <p className="ui-attachment-preview__file">{words.loading}</p>
        )}
      </DialogBody>
      {actions.length > 0 && <DialogFooter>{actions}</DialogFooter>}
    </Dialog>
  )
}
