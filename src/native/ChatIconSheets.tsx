/** @jsxRuntime automatic */
// The choice of a chat's icon and the search by it, on the phone (#1241): the web's
// `ChatIconPicker` and `ChatIconFilter` as sheets.
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import {
  CHAT_ICON_COLORS,
  findIconChoices,
  recentIcons,
  type ChatIcon,
  type ChatIconChoices,
  type ChatIconColor,
  type UsedIcon,
} from '../shared/sidebar/menu.ts'
import { chatIconColor, chatIconWords } from '../shared/sidebar/chat-icon-words.ts'
import { Button } from './Button.tsx'
import { ChatIconGlyph, useIconColor } from './ChatIcon.tsx'
import { Input, Segmented } from './Field.tsx'
import { Icon } from './Icon.tsx'
import { nearEnd } from './near-top.ts'
import { Sheet } from './Sheet.tsx'
import { Text } from './Text.tsx'
import { useLocale, useTheme } from './theme.tsx'

const PAGE = 140
const COLUMNS = 7

export function ChatIconSheet({
  value,
  choices,
  recent,
  onPick,
  onClose,
}: {
  value?: ChatIcon
  /** undefined — still on its way. */
  choices?: ChatIconChoices
  /** Picked lately, the last one first (#1263). */
  recent?: readonly ChatIcon[]
  /** undefined — the stock icon. `done` — false where only the colour of the icon changed. */
  onPick?: (icon: ChatIcon | undefined, done: boolean) => void
  onClose?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const locale = useLocale()
  const t = chatIconWords(locale)
  const colorOf = useIconColor()
  const [tab, setTab] = useState<'emoji' | 'icons'>(value?.type === 'lucide' ? 'icons' : 'emoji')
  const [query, setQuery] = useState('')
  const [color, setColor] = useState<ChatIconColor>(value?.type === 'lucide' ? value.color : 'blue')
  const [shown, setShown] = useState(PAGE)
  const groups = useMemo(
    () =>
      (tab === 'icons' ? [{ title: '', items: choices?.icons ?? [] }] : (choices?.emoji ?? []))
        .map((group) => ({ ...group, items: findIconChoices(group.items, query) }))
        .filter((group) => group.items.length),
    [choices, tab, query],
  )
  let left = shown
  const lately = query.trim() || !choices ? [] : recentIcons(recent, tab)
  const heading = (title: string) => (
    <Text variant="caption" tone="muted" style={{ paddingVertical: theme.space(1) }}>
      {title}
    </Text>
  )
  const cell = (icon: ChatIcon) => {
    if (icon.type === 'none') return null
    const id = icon.type === 'emoji' ? icon.emoji : icon.name
    const on =
      value?.type === 'emoji' ? value.emoji === id : value?.type === 'lucide' && value.name === id
    return (
      <Pressable
        key={id}
        accessibilityRole="button"
        accessibilityLabel={id}
        accessibilityState={{ selected: on }}
        onPress={() => onPick?.(icon, true)}
        style={({ pressed }) => ({
          width: `${100 / COLUMNS}%`,
          height: theme.touch,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: theme.radius.md,
          backgroundColor: on ? c.accent : pressed ? c.muted : 'transparent',
        })}
      >
        <ChatIconGlyph icon={icon} size={26} />
      </Pressable>
    )
  }
  return (
    <Sheet
      title={t('title')}
      onClose={onClose}
      footer={
        <View style={{ flexDirection: 'row', gap: theme.space(2) }}>
          <View style={{ flex: 1 }}>
            <Button
              block
              variant="outline"
              disabled={value?.type === 'none'}
              onPress={() => onPick?.({ type: 'none' }, true)}
            >
              {t('none')}
            </Button>
          </View>
          <View style={{ flex: 1 }}>
            <Button
              block
              variant="outline"
              disabled={!value}
              onPress={() => onPick?.(undefined, true)}
            >
              {t('reset')}
            </Button>
          </View>
        </View>
      }
    >
      <Segmented
        value={tab}
        onChange={(next) => (setTab(next as 'emoji' | 'icons'), setQuery(''), setShown(PAGE))}
        options={[
          { id: 'emoji', label: t('emoji') },
          { id: 'icons', label: t('icons') },
        ]}
      />
      <Input
        icon="search"
        placeholder={t(tab === 'emoji' ? 'searchEmoji' : 'searchIcons')}
        value={query}
        onChangeText={(text) => (setQuery(text), setShown(PAGE))}
      />
      {tab === 'icons' && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {CHAT_ICON_COLORS.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={chatIconColor(name, locale)}
              accessibilityState={{ selected: name === color }}
              hitSlop={6}
              onPress={() => {
                setColor(name)
                if (value?.type === 'lucide') onPick?.({ ...value, color: name }, false)
              }}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                borderWidth: 2,
                padding: 3,
                borderColor: name === color ? colorOf(name) : 'transparent',
              }}
            >
              <View style={{ flex: 1, borderRadius: 14, backgroundColor: colorOf(name) }} />
            </Pressable>
          ))}
        </View>
      )}
      <ScrollView
        style={{ height: 320 }}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={64}
        onScroll={(e) => nearEnd(e.nativeEvent) && setShown((n) => n + PAGE)}
      >
        {groups.length === 0 && <Text tone="muted">{t(choices ? 'nothing' : 'loading')}</Text>}
        {lately.length > 0 && (
          <View accessibilityLabel={t('recent')}>
            {heading(t('recent'))}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{lately.map(cell)}</View>
          </View>
        )}
        {groups.map((group) => {
          const items = group.items.slice(0, Math.max(0, left))
          left -= group.items.length
          return items.length ? (
            <View key={group.title}>
              {(group.title !== '' || lately.length > 0) && heading(group.title || t('icons'))}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {items.map(({ id }) =>
                  cell(
                    tab === 'emoji'
                      ? { type: 'emoji', emoji: id }
                      : { type: 'lucide', name: id, color },
                  ),
                )}
              </View>
            </View>
          ) : null
        })}
      </ScrollView>
    </Sheet>
  )
}

/** Beside the switch of the chats' view: wears the icon looked for. */
export function ChatIconFilterButton({ icon, onPress }: { icon?: ChatIcon; onPress?: () => void }) {
  const theme = useTheme()
  const c = theme.colors
  const t = chatIconWords(useLocale())
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('filter')}
      accessibilityState={{ selected: !!icon }}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 38,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.md,
        borderWidth: icon ? 1 : 0,
        borderColor: c.primary,
        backgroundColor: icon ? c.accent : pressed ? c.muted : 'transparent',
      })}
    >
      {icon ? (
        <ChatIconGlyph icon={icon} />
      ) : (
        <Icon name="filter" size={20} color={c.mutedForeground} />
      )}
    </Pressable>
  )
}

export function ChatIconFilterSheet({
  used,
  value,
  onChange,
  onClose,
}: {
  used: readonly UsedIcon[]
  value: string | null
  onChange?: (key: string | null) => void
  onClose?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const t = chatIconWords(useLocale())
  return (
    <Sheet
      title={t('filter')}
      onClose={onClose}
      {...(value
        ? {
            footer: (
              <Button block variant="outline" onPress={() => onChange?.(null)}>
                {t('filterOff')}
              </Button>
            ),
          }
        : {})}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space(2) }}>
        {used.map(({ key, icon, count }) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`${icon.type === 'emoji' ? icon.emoji : icon.type === 'lucide' ? icon.name : ''}, ${count}`}
            accessibilityState={{ selected: key === value }}
            onPress={() => onChange?.(key === value ? null : key)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.space(2),
              height: theme.touch,
              paddingHorizontal: theme.space(3),
              borderRadius: theme.radius.md,
              backgroundColor: key === value ? c.accent : c.muted,
            }}
          >
            <ChatIconGlyph icon={icon} size={22} />
            <Text tone="fg2">{String(count)}</Text>
          </Pressable>
        ))}
      </View>
    </Sheet>
  )
}
