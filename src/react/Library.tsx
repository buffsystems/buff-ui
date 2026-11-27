/** @jsxRuntime automatic */
import { cloneElement, type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { Check, FileText, FileX } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import * as RadioPrimitive from '@radix-ui/react-radio-group'
import { cx } from './cx.ts'
import { RadioGroup } from './RadioGroup.tsx'

/**
 * A file the agent handed over (#969): a picture of it (or its kind's icon), its name, a line of
 * facts, and where it came from. `open` is the press that shows it — a link or a button, given
 * without content; a file deleted since has none and says so with `missing`.
 */
export function ResultCard({
  name,
  meta,
  source,
  thumb,
  excerpt,
  thumbNote,
  icon: Icon = FileText,
  missing,
  open,
  openLabel,
  className,
}: {
  name: string
  /** «PNG · 12 КБ · 3 дек.» */
  meta?: ReactNode
  /** The chat it came from: a link. */
  source?: ReactNode
  /** An `<img>` of a picture. */
  thumb?: ReactNode
  /** The first lines of a text file, shown where a picture would be. */
  excerpt?: string
  /** A short line under the icon when the preview could not be made: «Превью не загрузилось». */
  thumbNote?: string
  icon?: LucideIcon
  /** «Файл удалён»: the card stays, nothing opens. */
  missing?: string
  open?: ReactElement<{ className?: string }>
  /**
   * What a press does, said to assistive tech before the card's text: «Открыть». The link is
   * named by its visible text after it — never by an `aria-label` that leaves that text out.
   */
  openLabel?: string
  className?: string
}) {
  const body = (
    <>
      {openLabel && <span className="ui-sr-only">{openLabel} </span>}
      {/* The picture place is the card's look: the link is named by its own label, which a
          visible note or excerpt here would contradict (WCAG 2.5.3). */}
      <span className="ui-result__thumb" aria-hidden>
        {missing ? (
          <FileX aria-hidden />
        ) : thumb ? (
          thumb
        ) : excerpt ? (
          <span className="ui-result__excerpt" aria-hidden>
            {excerpt}
          </span>
        ) : (
          <>
            <Icon aria-hidden />
            {thumbNote && <span className="ui-result__thumb-note">{thumbNote}</span>}
          </>
        )}
      </span>
      <span className="ui-result__text">
        <span className="ui-result__name" title={name}>
          {name}
        </span>
        {missing ? (
          <span className="ui-result__meta ui-result__meta--missing">{missing}</span>
        ) : (
          meta && <span className="ui-result__meta">{meta}</span>
        )}
      </span>
    </>
  )
  return (
    <article className={cx('ui-result', missing && 'ui-result--missing', className)}>
      {open && !missing ? (
        cloneElement(open, { className: 'ui-result__open' }, body)
      ) : (
        <div className="ui-result__open">{body}</div>
      )}
      {source && <p className="ui-result__source">{source}</p>}
    </article>
  )
}

/** Result cards in columns that fit the width: two on a phone, more on wider screens. */
export function ResultGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="list" aria-label={label} className="ui-result-grid">
      {children}
    </div>
  )
}

/**
 * One thing memory holds (#969): its text as it was saved, a quiet line under it (when, from
 * which chat), a «…» of actions. While `editing`, the text is a field the person changes in place.
 */
export function NoteRow({
  text,
  meta,
  menu,
  editor,
  className,
}: {
  text: string
  meta?: ReactNode
  menu?: ReactNode
  /** In place of the text while the note is being changed: a field with its buttons. */
  editor?: ReactNode
  className?: string
}) {
  return (
    <li className={cx('ui-note-row', editor !== undefined && 'ui-note-row--editing', className)}>
      {editor ?? (
        <>
          <div className="ui-note-row__text">
            <p className="ui-note-row__body">{text}</p>
            {meta && <p className="ui-note-row__meta">{meta}</p>}
          </div>
          {menu && <span className="ui-note-row__menu">{menu}</span>}
        </>
      )}
    </li>
  )
}

/** The notes of one scope, newest first. */
export function NotesList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="ui-notes">
      {children}
    </ul>
  )
}

export interface SwatchOption {
  value: string
  /** «Синий»: what a screen reader says. */
  label: string
  /** A CSS colour from the tokens: `avatarColor('blue')`. */
  color: string
}

/** A colour out of a few (a project's), as round swatches; arrows move and pick. */
export function ColorSwatches({
  label,
  value,
  onValueChange,
  options,
  className,
}: {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: SwatchOption[]
  className?: string
}) {
  return (
    <RadioGroup
      aria-label={label}
      orientation="horizontal"
      value={value}
      onValueChange={onValueChange}
      className={cx('ui-swatches', className)}
    >
      {options.map((o) => (
        <RadioPrimitive.Item
          key={o.value}
          value={o.value}
          aria-label={o.label}
          title={o.label}
          className="ui-swatch"
          style={{ '--ui-swatch': o.color } as CSSProperties}
        >
          <span className="ui-swatch__dot">
            <RadioPrimitive.Indicator asChild>
              <Check aria-hidden className="ui-swatch__check" />
            </RadioPrimitive.Indicator>
          </span>
        </RadioPrimitive.Item>
      ))}
    </RadioGroup>
  )
}

/** Rows set in under the row above them: a project's chats under the project in a sidebar. */
export function SidebarNest({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="ui-side-nest">
      {children}
    </div>
  )
}

/** Facts as name–value pairs (#969): an account and a device on a consent page, a chat's details. */
export function Facts({
  items,
  className,
}: {
  items: { label: ReactNode; value: ReactNode; hint?: ReactNode }[]
  className?: string
}) {
  return (
    <dl className={cx('ui-facts', className)}>
      {items.map((item, i) => (
        <div key={i} className="ui-facts__row">
          <dt className="ui-facts__label">{item.label}</dt>
          <dd className="ui-facts__value">
            {item.value}
            {item.hint && <span className="ui-facts__hint">{item.hint}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
