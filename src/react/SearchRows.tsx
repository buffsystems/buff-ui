/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { ChevronDown, Folder, Info, MessageSquare, SquarePen, TextSearch } from 'lucide-react'
import {
  groupTitle,
  moreMatches,
  searchDay,
  type Mark,
  type SearchGroup,
  type SearchGroupId,
  type SearchRow,
  type SearchWords,
} from '../shared/search/index.ts'
import type { Locale } from '../shared/locale.ts'
import { ChatIconGlyph } from './ChatIcon.tsx'
import { Skeleton } from './Skeleton.tsx'
import { Spinner } from './Spinner.tsx'

/** A row of the search the keyboard can stand on: a found thing, or a group's «Показать ещё». */
export interface SearchOption {
  value: string
  row?: SearchRow
  more?: SearchGroupId
}

/** A text with its found parts marked. */
function Marked({ marks, fallback }: { marks: readonly Mark[]; fallback?: string }) {
  if (!marks.length) return <>{fallback}</>
  return (
    <>{marks.map((mark, at) => (mark.strong ? <mark key={at}>{mark.text}</mark> : mark.text))}</>
  )
}

const KIND_ICON = { chat: MessageSquare, project: Folder, message: TextSearch } as const

function RowBody({
  row,
  words,
  locale,
  now,
  actionIcon,
  actionHint,
}: {
  row: SearchRow
  words: SearchWords
  locale: Locale
  now: number
  actionIcon?: (id: string) => ReactNode
  actionHint?: (id: string) => ReactNode
}) {
  if (row.kind === 'action')
    return (
      <>
        <span className="ui-search__icon">{actionIcon?.(row.id) ?? <SquarePen aria-hidden />}</span>
        <span className="ui-search__text">
          <span className="ui-search__title">
            <Marked marks={row.label} />
          </span>
          {row.why && (
            <span className="ui-search__place">
              <Marked marks={row.why} />
            </span>
          )}
        </span>
        {actionHint && <span className="ui-search__hint">{actionHint(row.id)}</span>}
      </>
    )
  const Icon = KIND_ICON[row.kind]
  const place =
    row.kind === 'message'
      ? // The project last: the part a narrow row may cut.
        [row.role === 'user' ? words.you : words.answer, moreMatches(row.more, locale), row.place]
          .filter(Boolean)
          .join(' · ')
      : row.kind === 'chat'
        ? row.place
        : ''
  return (
    <>
      <span className="ui-search__icon">
        {row.kind !== 'project' && row.icon ? (
          <ChatIconGlyph icon={row.icon} />
        ) : (
          <Icon aria-hidden />
        )}
      </span>
      <span className="ui-search__text">
        <span className="ui-search__head">
          <span className="ui-search__title">
            {row.kind === 'message' ? (
              row.title || words.untitled
            ) : (
              <Marked marks={row.title} fallback={words.untitled} />
            )}
          </span>
          {row.kind !== 'project' && (
            <span className="ui-search__date">{searchDay(row.time, now, locale)}</span>
          )}
        </span>
        {row.kind === 'message' && (
          <span className="ui-search__snippet">
            <Marked marks={row.snippet} />
          </span>
        )}
        {place && <span className="ui-search__place">{place}</span>}
      </span>
    </>
  )
}

/** The found groups as a listbox the search field drives. */
export function SearchGroups({
  id,
  label,
  groups,
  options,
  active,
  optionId,
  onActive,
  onPick,
  loadingMore,
  words,
  locale,
  now,
  actionIcon,
  actionHint,
}: {
  id: string
  label: string
  groups: readonly SearchGroup[]
  options: readonly SearchOption[]
  active: SearchOption | undefined
  optionId: (option: SearchOption) => string
  onActive: (value: string) => void
  onPick: (option: SearchOption) => void
  loadingMore: boolean
  words: SearchWords
  locale: Locale
  now: number
  actionIcon?: (id: string) => ReactNode
  actionHint?: (id: string) => ReactNode
}) {
  const option = (value: string) => options.find((item) => item.value === value)!
  const row = (item: SearchOption, body: ReactNode, kind: string) => (
    <div
      key={item.value}
      id={optionId(item)}
      role="option"
      aria-selected={item === active}
      data-active={item === active || undefined}
      data-kind={kind}
      onMouseMove={(event) => {
        // A still pointer under rows the keyboard scrolls is not a choice.
        if (event.movementX === 0 && event.movementY === 0) return
        onActive(item.value)
      }}
      // The field keeps the focus.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onPick(item)}
      className="ui-search__row"
    >
      {body}
    </div>
  )
  return (
    <div id={`${id}-list`} role="listbox" aria-label={label} className="ui-search__list">
      {groups.map((group) => {
        const title = groupTitle(group.id, words)
        return (
          <div
            key={group.id}
            role="group"
            aria-labelledby={title ? `${id}-${group.id}` : undefined}
            aria-label={title ? undefined : words.newChat}
            className="ui-search__group"
          >
            {title && (
              <div id={`${id}-${group.id}`} className="ui-search__heading">
                {title}
              </div>
            )}
            {group.rows.map((found) =>
              row(
                option(found.key),
                <RowBody
                  row={found}
                  words={words}
                  locale={locale}
                  now={now}
                  actionIcon={actionIcon}
                  actionHint={actionHint}
                />,
                found.kind,
              ),
            )}
            {group.more &&
              row(
                option(`more:${group.id}`),
                <>
                  <span className="ui-search__icon">
                    {loadingMore && group.id === 'messages' ? (
                      <Spinner size={16} label={words.more} />
                    ) : (
                      <ChevronDown aria-hidden />
                    )}
                  </span>
                  <span className="ui-search__text">{words.more}</span>
                </>,
                'more',
              )}
          </div>
        )
      })}
    </div>
  )
}

/** While the place is asked: the «В сообщениях» group in outline, and the word for it. */
export function SearchPending({ words }: { words: SearchWords }) {
  return (
    <div className="ui-search__group" aria-hidden>
      <div className="ui-search__heading">{words.messages}</div>
      {[0, 1].map((at) => (
        <div key={at} className="ui-search__row">
          <Skeleton className="ui-search__skeleton-icon" />
          <span className="ui-search__text ui-search__bars">
            <Skeleton style={{ height: '0.875rem', width: at ? '38%' : '52%' }} />
            <Skeleton style={{ height: '0.75rem', width: at ? '70%' : '84%' }} />
          </span>
        </div>
      ))}
      <p className="ui-search__note">{words.searching}</p>
    </div>
  )
}

/** The place could not search the messages: said where their group would stand. */
export function SearchNotice({ words }: { words: SearchWords }) {
  return (
    <div className="ui-search__group">
      <div className="ui-search__heading">{words.messages}</div>
      <p className="ui-search__notice">
        <Info aria-hidden />
        {words.unavailable}
      </p>
    </div>
  )
}

/** Nothing to list: an icon, a sentence, what to do. */
export function SearchEmpty({
  icon,
  title,
  hint,
}: {
  icon: ReactNode
  title: string
  hint?: string
}) {
  return (
    <div className="ui-search__empty">
      {icon}
      <p className="ui-search__empty-title">{title}</p>
      {hint && <p>{hint}</p>}
    </div>
  )
}
