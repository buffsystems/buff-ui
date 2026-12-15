/** @jsxRuntime automatic */
import { useRef } from 'react'
import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  TextAlignStart,
  TextQuote,
  X,
} from 'lucide-react'
import { cx } from './cx.ts'

export interface AttachmentChip {
  id: string
  name: string
  /** «120 КБ» */
  size?: string
  /** `text` — a pasted text folded into a block (#1146). */
  kind: 'image' | 'file' | 'text' | 'quote'
  /** The number of its mark in the text (#1146): «1» for «[Картинка 1]». */
  mark?: number
  state?: 'uploading' | 'ready' | 'failed'
  /** Why it failed, in the person's words; read out with the name. */
  problem?: string
  /** A picture's own small view (an object or data address): shown in place of the icon. */
  thumb?: string
}

/**
 * Files attached to the message being written (#969), inside the composer above the text: a
 * name, a size, a spinner while it goes up, ✕ to take it off. A failed one says why. A picture
 * shows itself small. In a sent message the same chips have no ✕ and open the file (`onOpen`).
 * Taking a file off by the keyboard moves the focus to the next one's ✕ — or, after the last,
 * wherever the screen says (`onEmptied`): it never falls to the page.
 */
export function AttachmentChips({
  label,
  items,
  removeLabel,
  onRemove,
  onEmptied,
  openLabel,
  onOpen,
}: {
  /** Names the list: «Прикреплённые файлы». */
  label: string
  items: AttachmentChip[]
  /** «Убрать {name}» — the name is put in place of `{name}`. */
  removeLabel: string
  onRemove?: (id: string) => void
  /** The last file was taken off: where the focus goes (the text box). */
  onEmptied?: () => void
  /** «Открыть {name}» — names the press that opens a file. */
  openLabel?: string
  /** A press on a file opens it: the chips of a sent message. */
  onOpen?: (id: string) => void
}) {
  const list = useRef<HTMLUListElement>(null)
  const remove = (id: string, index: number) => {
    onRemove?.(id)
    // The pressed ✕ is gone with its chip: the next one takes the focus, else the text box.
    requestAnimationFrame(() => {
      const left = list.current?.querySelectorAll<HTMLElement>('.ui-attachment__remove')
      const next = left?.[Math.min(index, left.length - 1)]
      if (next) next.focus()
      else onEmptied?.()
    })
  }
  if (items.length === 0) return null
  return (
    <ul ref={list} className="ui-attachments" aria-label={label}>
      {items.map(({ id, name, size, kind, state = 'ready', problem, thumb, mark }, index) => {
        const Icon =
          state === 'failed'
            ? AlertCircle
            : kind === 'image'
              ? ImageIcon
              : kind === 'text'
                ? TextAlignStart
                : kind === 'quote'
                  ? TextQuote
                  : FileText
        const face = (
          <>
            {mark !== undefined && (
              <>
                <span className="ui-attachment__n" aria-hidden>
                  {mark}
                </span>{' '}
              </>
            )}
            {state === 'uploading' && !thumb ? (
              <LoaderCircle aria-hidden className="ui-spinner ui-attachment__icon" />
            ) : thumb && state !== 'failed' ? (
              <img className="ui-attachment__thumb" src={thumb} alt="" />
            ) : (
              <Icon aria-hidden className="ui-attachment__icon" />
            )}
            <span className="ui-attachment__name">{name}</span>
          </>
        )
        return (
          <li
            key={id}
            className={cx(
              'ui-attachment',
              state === 'failed' && 'ui-attachment--failed',
              thumb && 'ui-attachment--thumb',
            )}
          >
            {onOpen ? (
              <button
                type="button"
                className="ui-attachment__open"
                // Named the way it reads, number first (axe label-content-name-mismatch).
                aria-label={(openLabel ?? '{name}').replace(
                  '{name}',
                  mark === undefined ? name : `${mark} ${name}`,
                )}
                onClick={() => onOpen(id)}
              >
                {face}
              </button>
            ) : (
              face
            )}
            {thumb && state === 'uploading' && (
              <LoaderCircle aria-hidden className="ui-spinner ui-attachment__icon" />
            )}
            {(problem ?? size) && <span className="ui-attachment__meta">{problem ?? size}</span>}
            {onRemove && (
              <button
                type="button"
                className="ui-attachment__remove"
                aria-label={removeLabel.replace('{name}', name)}
                onClick={() => remove(id, index)}
              >
                <X aria-hidden />
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
