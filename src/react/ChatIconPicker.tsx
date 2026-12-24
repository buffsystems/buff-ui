/** @jsxRuntime automatic */
import { useMemo, useState, type UIEvent } from 'react'
import { Search } from 'lucide-react'
import {
  CHAT_ICON_COLORS,
  findIconChoices,
  recentIcons,
  type ChatIcon,
  type ChatIconChoices,
  type ChatIconColor,
} from '../shared/sidebar/menu.ts'
import { chatIconColor, chatIconWords } from '../shared/sidebar/chat-icon-words.ts'
import { Button } from './Button.tsx'
import { ChatIconGlyph } from './ChatIcon.tsx'
import { cx } from './cx.ts'
import { Input } from './Field.tsx'
import { useLocale } from './locale.tsx'
import { Segmented } from './Chip.tsx'

/** Drawn at once; the rest joins as the list is scrolled. */
const PAGE = 160

/**
 * The choice of a chat's icon (#1241): an emoji, or a Lucide icon in a colour; «Без иконки» and
 * the way back to the stock one under them. A press is the choice — the host keeps it and closes.
 * Stands in a popover or a sheet. The ones picked lately come first (#1263), until a search.
 */
export function ChatIconPicker({
  value,
  choices,
  recent,
  onPick,
}: {
  value?: ChatIcon
  /** undefined — still on its way. */
  choices?: ChatIconChoices
  /** Picked lately, the last one first. */
  recent?: readonly ChatIcon[]
  /** undefined — the stock icon. `done` — false where only the colour of the icon changed. */
  onPick: (icon: ChatIcon | undefined, done: boolean) => void
}) {
  const locale = useLocale()
  const t = chatIconWords(locale)
  const [tab, setTab] = useState<'emoji' | 'icons'>(value?.type === 'lucide' ? 'icons' : 'emoji')
  const [query, setQuery] = useState('')
  const [color, setColor] = useState<ChatIconColor>(value?.type === 'lucide' ? value.color : 'blue')
  const [shown, setShown] = useState(PAGE)
  const groups = useMemo(() => {
    if (!choices) return []
    if (tab === 'icons') return [{ title: '', items: findIconChoices(choices.icons, query) }]
    return choices.emoji
      .map((group) => ({ ...group, items: findIconChoices(group.items, query) }))
      .filter((group) => group.items.length)
  }, [choices, tab, query])
  const total = groups.reduce((n, group) => n + group.items.length, 0)
  const again = () => setShown(PAGE)
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (shown < total && el.scrollHeight - el.scrollTop - el.clientHeight < 200)
      setShown((n) => n + PAGE)
  }
  let left = shown
  const lately = query.trim() || !choices ? [] : recentIcons(recent, tab)
  const cell = (icon: ChatIcon) => {
    if (icon.type === 'none') return null
    const id = icon.type === 'emoji' ? icon.emoji : icon.name
    const chosen =
      value?.type === 'emoji' ? value.emoji === id : value?.type === 'lucide' && value.name === id
    return (
      <button
        key={id}
        type="button"
        className={cx('ui-icon-picker__item', chosen && 'ui-icon-picker__item--on')}
        aria-label={id}
        aria-pressed={chosen}
        onClick={() => onPick(icon, true)}
      >
        <ChatIconGlyph icon={icon} />
      </button>
    )
  }
  return (
    <div className="ui-icon-picker">
      <Segmented
        className="ui-segmented--track"
        label={t('title')}
        value={tab}
        onChange={(next) => (setTab(next), setQuery(''), again())}
        options={[
          { id: 'emoji', label: t('emoji') },
          { id: 'icons', label: t('icons') },
        ]}
      />
      <Input
        leadingIcon={Search}
        placeholder={t(tab === 'emoji' ? 'searchEmoji' : 'searchIcons')}
        aria-label={t(tab === 'emoji' ? 'searchEmoji' : 'searchIcons')}
        value={query}
        onChange={(e) => (setQuery(e.target.value), again())}
      />
      {tab === 'icons' && (
        <div className="ui-icon-picker__colors" role="group" aria-label={t('color')}>
          {CHAT_ICON_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className="ui-icon-picker__color"
              style={{ color: `var(--avatar-${c})` }}
              aria-label={chatIconColor(c, locale)}
              aria-pressed={c === color}
              onClick={() => {
                setColor(c)
                if (value?.type === 'lucide') onPick({ ...value, color: c }, false)
              }}
            />
          ))}
        </div>
      )}
      <div className="ui-icon-picker__list" onScroll={onScroll}>
        {!choices && <p className="ui-note">{t('loading')}</p>}
        {choices && total === 0 && <p className="ui-note">{t('nothing')}</p>}
        {lately.length > 0 && (
          <section aria-label={t('recent')}>
            <h3 className="ui-icon-picker__title">{t('recent')}</h3>
            <div className="ui-icon-picker__grid">{lately.map(cell)}</div>
          </section>
        )}
        {groups.map((group) => {
          const items = group.items.slice(0, Math.max(0, left))
          left -= group.items.length
          return items.length ? (
            <section key={group.title} aria-label={group.title || t('icons')}>
              {(group.title || lately.length > 0) && (
                <h3 className="ui-icon-picker__title">{group.title || t('icons')}</h3>
              )}
              <div className="ui-icon-picker__grid">
                {items.map(({ id }) =>
                  cell(
                    tab === 'emoji'
                      ? { type: 'emoji', emoji: id }
                      : { type: 'lucide', name: id, color },
                  ),
                )}
              </div>
            </section>
          ) : null
        })}
      </div>
      <div className="ui-icon-picker__foot">
        <Button
          size="sm"
          variant="ghost"
          disabled={value?.type === 'none'}
          onClick={() => onPick({ type: 'none' }, true)}
        >
          {t('none')}
        </Button>
        <Button size="sm" variant="ghost" disabled={!value} onClick={() => onPick(undefined, true)}>
          {t('reset')}
        </Button>
      </div>
    </div>
  )
}
