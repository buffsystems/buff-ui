/** @jsxRuntime automatic */
import { useCallback, useRef, useState, type DragEvent } from 'react'
import { Upload } from 'lucide-react'

/**
 * Shown over the chat while files are dragged above it (#969): one dashed frame with what a
 * drop does. It never takes the pointer — the surface under it hears the drop. Place it inside
 * a positioned element.
 */
export function DropOverlay({
  active,
  label,
  hint,
}: {
  active: boolean
  /** «Отпустите, чтобы прикрепить» */
  label: string
  /** «До 20 МБ на файл» */
  hint?: string
}) {
  if (!active) return null
  return (
    <div className="ui-drop" role="status">
      <div className="ui-drop__frame">
        <Upload aria-hidden className="ui-drop__icon" />
        <p className="ui-drop__label">{label}</p>
        {hint && <p className="ui-drop__hint">{hint}</p>}
      </div>
    </div>
  )
}

const hasFiles = (e: DragEvent): boolean => Array.from(e.dataTransfer.types).includes('Files')

/**
 * Hears files dragged over a surface: `active` while they hover, `onFiles` on the drop. Spread
 * `handlers` on the surface. Dragged text or links are left to the browser.
 */
export function useFileDrop(onFiles: (files: File[]) => void, disabled = false) {
  const [active, setActive] = useState(false)
  // Entering a child fires enter/leave pairs: count them.
  const depth = useRef(0)
  const onDragEnter = useCallback(
    (e: DragEvent) => {
      if (disabled || !hasFiles(e)) return
      e.preventDefault()
      depth.current += 1
      setActive(true)
    },
    [disabled],
  )
  const onDragOver = useCallback(
    (e: DragEvent) => {
      if (disabled || !hasFiles(e)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
    },
    [disabled],
  )
  const onDragLeave = useCallback(
    (e: DragEvent) => {
      if (disabled || !hasFiles(e)) return
      depth.current = Math.max(0, depth.current - 1)
      if (depth.current === 0) setActive(false)
    },
    [disabled],
  )
  const onDrop = useCallback(
    (e: DragEvent) => {
      if (disabled || !hasFiles(e)) return
      e.preventDefault()
      depth.current = 0
      setActive(false)
      const files = Array.from(e.dataTransfer.files)
      if (files.length) onFiles(files)
    },
    [disabled, onFiles],
  )
  return { active, handlers: { onDragEnter, onDragOver, onDragLeave, onDrop } }
}
