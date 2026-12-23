/** @jsxRuntime automatic */
/*
  The chat search on the phone (#1032): the same search as the web client's and the window's
  dialog, as a whole screen — the field on top with the keyboard up, the groups under it.
  `SearchField` is the way in: shaped as the field it opens.
*/
import { Pressable, View } from 'react-native'
import { IconButton } from '../../Button.tsx'
import { EmptyState } from '../../Feedback.tsx'
import { Input } from '../../Field.tsx'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { Screen } from '../../Screen.tsx'
import { Spinner } from '../../Spinner.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import '../../strings/sidebar.ts'
import { column, useWide } from '../../wide.ts'
import {
  groupTitle,
  moreMatches,
  plain,
  searchCount,
  searchDay,
  searchTerms,
  searchWords,
  type ChatSearch,
  type SearchRow,
  type SearchWords,
} from '../../../shared/search/index.ts'
import type { Locale } from '../../../shared/locale.ts'
import type { ChatIcon } from '../../../shared/sidebar/menu.ts'
import { ChatIconGlyph } from '../../ChatIcon.tsx'
import { Eyebrow, Gutter } from './shell.tsx'

const KIND_ICON: Record<SearchRow['kind'], IconName> = {
  action: 'plus',
  chat: 'messageSquare',
  project: 'folder',
  message: 'textSearch',
}

/** The person's own icon (#1241) in the icon's place; «no icon» keeps the place empty. */
const ownIcon = (icon: ChatIcon | undefined) =>
  icon
    ? {
        leading: (
          <View style={{ width: 20, minHeight: 20, alignItems: 'center' }}>
            <ChatIconGlyph icon={icon} />
          </View>
        ),
      }
    : {}

function FoundRow({
  row,
  words,
  locale,
  now,
  onPress,
}: {
  row: SearchRow
  words: SearchWords
  locale: Locale
  now: number
  onPress: () => void
}) {
  if (row.kind === 'action')
    return (
      <Row
        icon={KIND_ICON.action}
        top
        title={plain(row.label)}
        titleMarked={row.label}
        {...(row.why ? { subtitle: plain(row.why), marked: row.why, subtitleLines: 1 } : {})}
        onPress={onPress}
      />
    )
  if (row.kind === 'project')
    return (
      <Row
        icon={KIND_ICON.project}
        top
        title={plain(row.title)}
        titleMarked={row.title}
        lines={2}
        onPress={onPress}
      />
    )
  const day = searchDay(row.time, now, locale)
  const date = (
    <Text variant="caption" tone="muted">
      {day}
    </Text>
  )
  if (row.kind === 'chat') {
    const title = plain(row.title) || words.untitled
    return (
      <Row
        icon={KIND_ICON.chat}
        {...ownIcon(row.icon)}
        title={title}
        {...(row.title.length ? { titleMarked: row.title } : {})}
        lines={2}
        titleEnd={date}
        top
        {...(row.place ? { subtitle: row.place, subtitleLines: 1 } : {})}
        label={`${title}, ${day}`}
        onPress={onPress}
      />
    )
  }
  const title = row.title || words.untitled
  // One line: who said it, how many more — and the project last, the part that may be cut.
  const place = [
    row.role === 'user' ? words.you : words.answer,
    moreMatches(row.more, locale),
    row.place,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <Row
      icon={KIND_ICON.message}
      {...ownIcon(row.icon)}
      top
      title={title}
      lines={2}
      titleEnd={date}
      subtitle={plain(row.snippet)}
      marked={row.snippet}
      subtitleTone="fg2"
      footnote={place}
      footnoteLines={1}
      label={`${title}, ${day}`}
      onPress={onPress}
    />
  )
}

/** A bar of a row still on its way: seen on a card in both themes. */
function Bar({ width, height = 14 }: { width: number | `${number}%`; height?: number }) {
  const theme = useTheme()
  return (
    <View
      accessibilityElementsHidden
      style={{
        width,
        height,
        borderRadius: theme.radius.sm,
        backgroundColor: theme.colors.borderStrong,
        opacity: 0.5,
      }}
    />
  )
}

/** While the place is asked: the «В сообщениях» group in outline, and the word for it. */
function Pending({ words }: { words: SearchWords }) {
  const theme = useTheme()
  return (
    <Gutter gap={theme.space(2)}>
      <Eyebrow>{words.messages}</Eyebrow>
      <View
        style={{
          gap: theme.space(4),
          padding: theme.space(4),
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.card,
          ...theme.raised,
        }}
      >
        {[0, 1].map((at) => (
          <View key={at} style={{ flexDirection: 'row', gap: theme.space(3) }}>
            <Bar width={20} height={20} />
            <View style={{ flex: 1, gap: theme.space(2), paddingTop: 3 }}>
              <Bar width={at ? '45%' : '60%'} />
              <Bar width={at ? '75%' : '90%'} height={12} />
            </View>
          </View>
        ))}
        <Text
          variant="caption"
          tone="muted"
          accessibilityLiveRegion="polite"
          style={{ paddingLeft: 20 + theme.space(3) }}
        >
          {words.searching}
        </Text>
      </View>
    </Gutter>
  )
}

/** The place could not search the messages: said where their group would stand — a word about
 *  the group, not a row of it. */
function Notice({ words }: { words: SearchWords }) {
  const theme = useTheme()
  return (
    <Gutter gap={theme.space(2)}>
      <Eyebrow>{words.messages}</Eyebrow>
      <View
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', gap: theme.space(3), paddingHorizontal: theme.space(4) }}
      >
        <Icon name="info" size={20} color={theme.colors.mutedForeground} />
        <Text tone="muted" style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
          {words.unavailable}
        </Text>
      </View>
    </Gutter>
  )
}

export function ChatSearchScreen({
  search,
  onPick,
  onMenu,
  onBack,
  now,
}: {
  /** The search itself: `useChatSearch` of the same package. */
  search: ChatSearch
  onPick?: (row: SearchRow) => void
  onMenu?: () => void
  onBack?: () => void
  /** The moment the rows' days are counted from. */
  now?: number
}) {
  const theme = useTheme()
  const t = useT()
  const locale = useLocale()
  const words = searchWords(locale)
  const { wide } = useWide()
  const { groups, text, query } = search
  const typed = searchTerms(query).length > 0
  const count = searchCount(groups)
  const from = now ?? Date.now()
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={{ borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space(1),
            minHeight: 56,
            // The back button's own inset brings its arrow to the gutter the rows keep.
            paddingLeft: theme.space(2),
            paddingRight: theme.space(4),
            // On a tablet the field stands over the column the rows are in.
            ...column(wide),
          }}
        >
          <View style={{ flexDirection: 'row' }}>
            {onMenu && <IconButton icon="menu" label={t('sidebar.open')} onPress={onMenu} />}
            <IconButton icon="arrowLeft" label={words.back} onPress={onBack} />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              icon="search"
              value={query}
              placeholder={words.placeholder}
              accessibilityLabel={words.placeholder}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onChangeText={search.setQuery}
              trailing={
                query ? (
                  <IconButton
                    icon="x"
                    size="sm"
                    label={words.clear}
                    onPress={() => search.setQuery('')}
                  />
                ) : undefined
              }
            />
          </View>
        </View>
      </View>
      <Screen>
        <View style={{ paddingTop: theme.space(3), gap: theme.space(4) }}>
          {groups.map((group) => {
            const title = groupTitle(group.id, words)
            return (
              <Gutter key={group.id} gap={theme.space(2)}>
                {title && <Eyebrow>{title}</Eyebrow>}
                <RowGroup>
                  {[
                    ...group.rows.map((row) => (
                      <FoundRow
                        key={row.key}
                        row={row}
                        words={words}
                        locale={locale}
                        now={from}
                        onPress={() => onPick?.(row)}
                      />
                    )),
                    group.more && (
                      <Row
                        key="more"
                        {...(group.id === 'messages' && search.loadingMore
                          ? { leading: <Spinner /> }
                          : { icon: 'chevronDown' as const })}
                        title={words.more}
                        disabled={group.id === 'messages' && search.loadingMore}
                        onPress={() => search.more(group.id)}
                      />
                    ),
                  ]}
                </RowGroup>
              </Gutter>
            )
          })}
          {typed && text === 'searching' && <Pending words={words} />}
          {typed && text === 'failed' && count > 0 && <Notice words={words} />}
          {!typed && !groups.some((group) => group.id === 'recent') && (
            <EmptyState icon="messageSquare" title={words.emptyPlace} text={words.emptyPlaceHint} />
          )}
          {typed && count === 0 && text !== 'searching' && (
            <View accessibilityLiveRegion="polite">
              {text === 'failed' ? (
                // Not searched is not «not found»: its own sign.
                <EmptyState icon="info" title={words.unavailable} text={words.unavailableHint} />
              ) : (
                <EmptyState icon="search" title={words.nothing} text={words.nothingHint} />
              )}
            </View>
          )}
        </View>
      </Screen>
    </View>
  )
}

/** The way into the search, shaped as the field it opens. */
export function SearchField({ label, onPress }: { label?: string; onPress?: () => void }) {
  const theme = useTheme()
  const words = searchWords(useLocale())
  const text = label ?? words.placeholder
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        minHeight: theme.touch,
        paddingHorizontal: theme.space(3),
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.controlBorder,
        backgroundColor: theme.colors.card,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Icon name="search" size={18} color={theme.colors.mutedForeground} />
      <Text tone="muted" numberOfLines={1} style={{ flex: 1 }}>
        {text}
      </Text>
    </Pressable>
  )
}
