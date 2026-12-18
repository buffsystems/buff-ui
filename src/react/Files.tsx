/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { ChevronRight, File, Folder, FolderOpen } from 'lucide-react'
import { cx } from './cx.ts'
import { InlineInput } from './InlineInput.tsx'
import { Meter } from './Usage.tsx'
import { Skeleton, SkeletonBlock } from './Skeleton.tsx'

/** A folder's listing (#969): rows of files and folders, a folder's own rows set in under it. */
export function FileList({
  label,
  nested = false,
  className,
  children,
}: {
  /** Names the outer list for assistive tech; inner ones are named by their folder. */
  label?: string
  nested?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <ul aria-label={label} className={cx('ui-files', nested && 'ui-files--nested', className)}>
      {children}
    </ul>
  )
}

/** The listing's own actions over it: upload, a new folder, hidden entries. */
export function FileListBar({ children }: { children: ReactNode }) {
  return <div className="ui-files-bar">{children}</div>
}

export interface FileRowProps {
  name: string
  kind: 'file' | 'directory'
  /** «12 КБ». */
  size?: string
  /** «24 ноя». */
  date?: string
  /** A folder: its rows are shown (pass them as `children`). */
  open?: boolean
  /** The file shown in the preview. */
  current?: boolean
  /** Without it the row only names the file (a list to read, not to open). */
  onOpen?: () => void
  /** At the row's end: a «…» menu. */
  actions?: ReactNode
  /** The name is a field (rename, a new folder). */
  editing?: boolean
  onRename?: (name: string) => void
  onCancelRename?: () => void
  renameLabel?: string
  /** An open folder's listing: a nested `FileList`. */
  children?: ReactNode
}

/** One file or folder: a button that opens it, its size and date, its actions. */
export function FileRow({
  name,
  kind,
  size,
  date,
  open = false,
  current = false,
  onOpen,
  actions,
  editing = false,
  onRename,
  onCancelRename,
  renameLabel,
  children,
}: FileRowProps) {
  const folder = kind === 'directory'
  const Icon = folder ? (open ? FolderOpen : Folder) : File
  return (
    <li className="ui-files__item">
      <div className={cx('ui-file-row', current && 'ui-file-row--current')}>
        {editing ? (
          <span className="ui-file-row__open">
            <Icon aria-hidden className="ui-file-row__icon" />
            <InlineInput
              autoFocus
              className="ui-file-row__field"
              aria-label={renameLabel}
              defaultValue={name}
              maxLength={200}
              onFocus={(e) => {
                // The name without its extension is what a rename usually changes.
                const dot = folder ? -1 : name.lastIndexOf('.')
                e.currentTarget.setSelectionRange(0, dot > 0 ? dot : name.length)
              }}
              onCommit={(value) => onRename?.(value)}
              onCancel={onCancelRename}
            />
          </span>
        ) : onOpen ? (
          <button
            type="button"
            className="ui-file-row__open"
            aria-expanded={folder ? open : undefined}
            aria-current={current ? 'true' : undefined}
            onClick={onOpen}
          >
            {folder && <ChevronRight aria-hidden className="ui-file-row__chevron" />}
            <Icon aria-hidden className="ui-file-row__icon" />
            <span className="ui-file-row__name">{name}</span>
            {size && <span className="ui-file-row__size">{size}</span>}
            {date && <span className="ui-file-row__date">{date}</span>}
          </button>
        ) : (
          <span className="ui-file-row__open">
            <Icon aria-hidden className="ui-file-row__icon" />
            <span className="ui-file-row__name">{name}</span>
            {size && <span className="ui-file-row__size">{size}</span>}
            {date && <span className="ui-file-row__date">{date}</span>}
          </span>
        )}
        {!editing && actions && <span className="ui-file-row__actions">{actions}</span>}
      </div>
      {folder && open && children}
    </li>
  )
}

/** A listing on its way: rows of skeletons, announced once. */
export function FileListSkeleton({ label, rows = 5 }: { label: string; rows?: number }) {
  return (
    <SkeletonBlock label={label} className="ui-files ui-files--loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} style={{ height: '1rem', width: `${[62, 48, 71, 40, 55][i % 5]}%` }} />
      ))}
    </SkeletonBlock>
  )
}

/**
 * A file shown beside the chat (#969): its name and facts over the content — text, a picture,
 * a page in a sandboxed frame — or a line about why there is nothing to show.
 */
export function FilePreview({
  name,
  meta,
  actions,
  progress,
  progressLabel,
  className,
  children,
}: {
  name: string
  /** «PNG · 12 КБ · 24 ноября». */
  meta?: ReactNode
  /** Download, open in a tab. */
  actions?: ReactNode
  /** While the bytes arrive: percent, 0–100. */
  progress?: number
  /** «Загружается: 40 %». */
  progressLabel?: string
  className?: string
  /** `FilePreviewText`, `FilePreviewImage`, `FilePreviewPage`, or a note. */
  children?: ReactNode
}) {
  return (
    <div className={cx('ui-preview', className)}>
      <div className="ui-preview__head">
        <div className="ui-preview__title">
          <span className="ui-preview__name" title={name}>
            {name}
          </span>
          {meta && <span className="ui-preview__meta">{meta}</span>}
        </div>
        {actions && <div className="ui-preview__actions">{actions}</div>}
      </div>
      {progress !== undefined && (
        <div className="ui-preview__progress" role="status">
          <Meter value={progress} label={progressLabel} />
          {progressLabel && <span>{progressLabel}</span>}
        </div>
      )}
      <div className="ui-preview__body">{children}</div>
    </div>
  )
}

/** A text file as it is: monospace, long lines scroll sideways inside the block. */
export function FilePreviewText({ text, label }: { text: string; label?: string }) {
  return (
    <pre className="ui-preview__text" tabIndex={0} aria-label={label}>
      {text}
    </pre>
  )
}

export function FilePreviewImage({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="ui-preview__image">
      <img src={src} alt={alt} />
    </div>
  )
}

/**
 * A page the agent made, in a frame that cannot reach the app: scripts run in an opaque origin,
 * with no access to the person's session, storage or the page around it. Give the page's own
 * text as `html` (preferred: nothing of it gets an address) or an address as `src`.
 */
export function FilePreviewPage({
  html,
  src,
  title,
}: {
  html?: string
  src?: string
  title: string
}) {
  return (
    <iframe
      className="ui-preview__page"
      {...(html !== undefined ? { srcDoc: html } : { src })}
      title={title}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
    />
  )
}

/** Nothing to show in place: a file too large or of a kind a browser does not draw. */
export function FilePreviewNote({ children }: { children: ReactNode }) {
  return <p className="ui-preview__note">{children}</p>
}
