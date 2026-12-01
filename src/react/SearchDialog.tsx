/** @jsxRuntime automatic */
import { useId, useState, type ReactNode } from 'react'
import { ArrowLeft, Info, MessageSquare, Search, X } from 'lucide-react'
import {
  searchCount,
  searchTerms,
  searchWords,
  type ChatSearch,
  type SearchRow,
} from '../shared/search/index.ts'
import type { Locale } from '../shared/locale.ts'
import { cx } from './cx.ts'
import { Dialog } from './Dialog.tsx'
import { IconButton } from './IconButton.tsx'
import { Kbd } from './Kbd.tsx'
import { useLocale } from './locale.tsx'
import {
  SearchEmpty,
  SearchGroups,
  SearchNotice,
  SearchPending,
  type SearchOption,
} from './SearchRows.tsx'
import { useActiveOption } from './use-active-option.ts'

export interface SearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The search itself: `useChatSearch` of the same package. */
  search: ChatSearch
  /** A row was chosen; the dialog closes by itself. */
  onPick: (row: SearchRow) => void
  /** An action's own icon and key hint (an action is the client's, the search only lists it). */
  actionIcon?: (id: string) => ReactNode
  actionHint?: (id: string) => ReactNode
  /** The moment the rows' days are counted from. */
  now?: number
  locale?: Locale
  className?: string
}

/**
 * The chat search (#1032), one for the web client and the window: a large centred dialog — the
 * whole screen on a phone — with the field on top and the groups under it. Focus stays in the
 * field; ↑/↓ move through the rows, Enter opens, Esc closes.
 */
export function SearchDialog({
  open,
  onOpenChange,
  search,
  onPick,
  actionIcon,
  actionHint,
  now,
  locale: localeProp,
  className,
}: SearchDialogProps) {
  const locale = useLocale(localeProp)
  const words = searchWords(locale)
  const id = useId()
  const { groups, text, query } = search
  const typed = searchTerms(query).length > 0
  const options: SearchOption[] = groups.flatMap((group) => [
    ...group.rows.map((row) => ({ value: row.key, row })),
    ...(group.more ? [{ value: `more:${group.id}`, more: group.id }] : []),
  ])
  const optionId = (option: SearchOption) => `${id}-${options.indexOf(option)}`
  const pick = (option: SearchOption) => {
    if (option.more) {
      // The mark stays where the person was: on the last row before the new ones.
      const last = groups.find((group) => group.id === option.more)?.rows.at(-1)
      setActive(last?.key)
      return search.more(option.more)
    }
    if (!option.row) return
    onOpenChange(false)
    onPick(option.row)
  }
  const { active, setActive, onKeyDown } = useActiveOption(options, {
    idOf: optionId,
    onPick: pick,
  })
  // Where a finger points no row is «the chosen one» until a key has moved through the rows.
  const [keys, setKeys] = useState(false)
  const count = searchCount(groups)
  const nothing = typed && count === 0 && text !== 'searching'
  const said = !typed
    ? ''
    : text === 'searching'
      ? words.searching
      : count === 0
        ? text === 'failed'
          ? words.unavailable
          : words.nothing
        : words.found.replace('{n}', String(count))
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={words.title}
      hideTitle
      hideClose
      size="lg"
      phonePage
      className={cx('ui-search-dialog', className)}
    >
      <div className="ui-search" data-keys={keys || undefined}>
        <div className="ui-search__bar">
          <IconButton
            icon={ArrowLeft}
            aria-label={words.back}
            className="ui-search__back"
            onClick={() => onOpenChange(false)}
          />
          <Search aria-hidden className="ui-search__glass" />
          <input
            role="combobox"
            aria-label={words.placeholder}
            aria-expanded
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={active ? optionId(active) : undefined}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            autoFocus
            value={query}
            placeholder={words.placeholder}
            onChange={(event) => {
              search.setQuery(event.target.value)
              setActive(undefined)
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') setKeys(true)
              onKeyDown(event)
            }}
            className="ui-search__input"
          />
          {query && (
            <IconButton
              icon={X}
              size="sm"
              aria-label={words.clear}
              title={words.clear}
              className="ui-search__clear"
              // The field keeps the focus: the press only empties it.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                search.setQuery('')
                setActive(undefined)
              }}
            />
          )}
          <button
            type="button"
            className="ui-btn ui-btn--ghost ui-btn--sm ui-search__cancel"
            onClick={() => onOpenChange(false)}
          >
            {words.close}
          </button>
        </div>
        <div className="ui-search__scroll">
          <SearchGroups
            id={id}
            label={words.title}
            groups={groups}
            options={options}
            active={active}
            optionId={optionId}
            onActive={setActive}
            onPick={pick}
            loadingMore={search.loadingMore}
            words={words}
            locale={locale}
            now={now ?? Date.now()}
            actionIcon={actionIcon}
            actionHint={actionHint}
          />
          {typed && text === 'searching' && <SearchPending words={words} />}
          {typed && text === 'failed' && count > 0 && <SearchNotice words={words} />}
          {!typed && !groups.some((group) => group.id === 'recent') && (
            <SearchEmpty
              icon={<MessageSquare aria-hidden />}
              title={words.emptyPlace}
              hint={words.emptyPlaceHint}
            />
          )}
          {nothing && (
            <SearchEmpty
              // Not searched is not «not found»: its own sign.
              icon={text === 'failed' ? <Info aria-hidden /> : <Search aria-hidden />}
              title={text === 'failed' ? words.unavailable : words.nothing}
              hint={text === 'failed' ? words.unavailableHint : words.nothingHint}
            />
          )}
        </div>
        <div className="ui-search__footer" aria-hidden>
          {options.length > 0 && (
            <>
              <span>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> {words.keyMove}
              </span>
              <span>
                <Kbd>Enter</Kbd> {words.keyOpen}
              </span>
            </>
          )}
          <span>
            <Kbd>Esc</Kbd> {words.keyClose}
          </span>
        </div>
        <div role="status" aria-live="polite" className="ui-sr-only">
          {said}
        </div>
      </div>
    </Dialog>
  )
}

/**
 * The way into the search, shaped as the field it opens: a press «zooms» it into the dialog.
 * `keys` — the shortcut's caps («Ctrl», «K»), shown where there is a keyboard.
 */
export function SearchButton({
  label,
  keys,
  onClick,
  locale,
  className,
}: {
  /** Default: «Поиск». */
  label?: string
  keys?: readonly string[]
  onClick: () => void
  locale?: Locale
  className?: string
}) {
  const words = searchWords(useLocale(locale))
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={cx('ui-search-button', className)}
      onClick={onClick}
    >
      <Search aria-hidden />
      <span className="ui-search-button__label">{label ?? words.title}</span>
      {keys && keys.length > 0 && (
        <span className="ui-search-button__keys" aria-hidden>
          {keys.map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </span>
      )}
    </button>
  )
}
