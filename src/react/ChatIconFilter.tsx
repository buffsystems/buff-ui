/** @jsxRuntime automatic */
import { useState } from 'react'
import { Funnel } from 'lucide-react'
import type { UsedIcon } from '../shared/sidebar/menu.ts'
import { chatIconWords } from '../shared/sidebar/chat-icon-words.ts'
import { Button } from './Button.tsx'
import { ChatIconGlyph } from './ChatIcon.tsx'
import { cx } from './cx.ts'
import { useLocale } from './locale.tsx'
import { ResponsiveOverlay } from './ResponsiveOverlay.tsx'

/**
 * The quick search by a chat's icon (#1241), beside the switch of the chats' view: the icons in
 * use, each with how many chats carry it. A press leaves those chats alone in the list; the button
 * then wears the icon, and a second press on it shows every chat again. No icon in use — nothing.
 */
export function ChatIconFilter({
  used,
  value,
  onChange,
  defaultOpen = false,
}: {
  used: readonly UsedIcon[]
  /** The key of the icon looked for; null — every chat. */
  value: string | null
  onChange: (key: string | null) => void
  defaultOpen?: boolean
}) {
  const t = chatIconWords(useLocale())
  const [open, setOpen] = useState(defaultOpen)
  const chosen = used.find((u) => u.key === value)
  if (!used.length) return null
  const pick = (key: string | null) => {
    setOpen(false)
    onChange(key)
  }
  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={setOpen}
      title={t('filter')}
      tooltip={t('filter')}
      align="end"
      trigger={
        <button
          type="button"
          className={cx('ui-icon-filter', chosen && 'ui-icon-filter--on')}
          aria-label={t('filter')}
        >
          {chosen ? <ChatIconGlyph icon={chosen.icon} /> : <Funnel aria-hidden />}
        </button>
      }
    >
      <div className="ui-icon-filter__panel">
        <div className="ui-icon-filter__items" role="group" aria-label={t('filter')}>
          {used.map(({ key, icon, count }) => (
            <button
              key={key}
              type="button"
              className="ui-icon-filter__item"
              aria-pressed={key === value}
              aria-label={`${icon.type === 'emoji' ? icon.emoji : icon.type === 'lucide' ? icon.name : ''}, ${count}`}
              onClick={() => pick(key === value ? null : key)}
            >
              <ChatIconGlyph icon={icon} />
              {count}
            </button>
          ))}
        </div>
        {chosen && (
          <Button size="sm" variant="ghost" block onClick={() => pick(null)}>
            {t('filterOff')}
          </Button>
        )}
      </div>
    </ResponsiveOverlay>
  )
}
