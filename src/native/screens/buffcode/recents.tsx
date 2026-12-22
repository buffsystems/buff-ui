/** @jsxRuntime automatic */
import { Pressable, View } from 'react-native'
import { Button } from '../../Button.tsx'
import { EmptyState } from '../../Feedback.tsx'
import { Input } from '../../Field.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import type { BcSession, StarterOffer } from './model.ts'
import { ArchivedSessions } from './archive.tsx'
import { SessionGroups } from './sessions.tsx'
import { SearchHits, searchShows, type RecentHit, type TextSearch } from './search-hits.tsx'
import { SearchField } from './chat-search.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Eyebrow, Gutter, skeletonRows } from './shell.tsx'

/** What a person may ask first when the host offers nothing (#993): the built-in four. */
const STARTERS = [
  'buffcode.starterLogo',
  'buffcode.starterTable',
  'buffcode.starterScript',
  'buffcode.starterExplain',
] as const

/** The «Recent» view of the machine's main screen (#938): a search over the sessions of all the projects, then the sessions. */
export function Recents({
  sessions,
  archived = [],
  loading,
  query,
  onQuery,
  onSearch,
  onOpen,
  onSessionMore,
  search,
  onOpenHit,
  onMore,
  onNew,
  onStart,
  starters = [],
  cloud = false,
}: {
  sessions: BcSession[]
  /** The chats of all the projects in the archive (#1219): a folded part under the list. */
  archived?: BcSession[]
  loading: boolean
  query: string
  onQuery?: (text: string) => void
  /** The field opens the chat search (#1032) instead of filtering this list in place. */
  onSearch?: () => void
  onOpen?: (projectId: string, id: string) => void
  /** The search in the chats' text (IA-11); absent — nothing is searched. */
  search?: TextSearch
  onOpenHit?: (hit: RecentHit) => void
  /** The «…» of a session's row: rename, delete (IA-10). */
  onSessionMore?: (projectId: string, id: string) => void
  /** There are more sessions than shown: «Show more» asks for the next ones. */
  onMore?: () => void
  onNew?: () => void
  /** A new chat begun with this text — empty: just the box (FL-09). */
  onStart?: (text: string) => void
  /** The host's starter offers (#993); none — the built-in starters; null — not known yet. */
  starters?: StarterOffer[] | null
  /** A cloud machine (#964): no window and no console to start a session from. */
  cloud?: boolean
}) {
  const t = useT()
  const theme = useTheme()
  const inProject = (act?: (projectId: string, id: string) => void) => (id: string) => {
    const found = [...sessions, ...archived].find((s) => s.id === id)
    if (found) act?.(found.projectId, id)
  }
  const shelf =
    archived.length > 0 && !loading && !query ? (
      <ArchivedSessions
        sessions={archived}
        onOpen={inProject(onOpen)}
        {...(onSessionMore ? { onMore: inProject(onSessionMore) } : {})}
      />
    ) : null
  // A cloud account with no chat yet (FL-09): not an empty list with a «+», but where a chat
  // starts — the text box and a few things to ask, as the web client's first screen.
  if (!loading && sessions.length === 0 && !query && !shelf && cloud && onStart)
    return (
      <Gutter gap={theme.space(4)}>
        <View style={{ gap: theme.space(1), paddingTop: theme.space(6) }}>
          <Text variant="heading">{t('buffcode.startTitle')}</Text>
          <Text tone="fg2">{t('buffcode.startLead')}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('buffcode.newSession')}
          onPress={() => onStart('')}
          style={({ pressed }) => ({
            minHeight: 88,
            padding: theme.space(3),
            borderRadius: theme.radius.lg,
            borderWidth: 1,
            borderColor: theme.colors.controlBorder,
            backgroundColor: theme.colors.card,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Text tone="muted">{t('buffcode.promptPlaceholder')}</Text>
        </Pressable>
        {starters && (
          <View style={{ gap: theme.space(2) }}>
            <Eyebrow>{t('buffcode.starters')}</Eyebrow>
            <RowGroup>
              {(starters.length > 0
                ? starters
                : STARTERS.map((key) => ({ id: key, label: t(key), prompt: t(key) }))
              ).map((offer) => (
                <Row
                  key={offer.id}
                  icon="sparkles"
                  title={offer.label}
                  lines={2}
                  chevron
                  onPress={() => onStart(offer.prompt)}
                />
              ))}
            </RowGroup>
          </View>
        )}
      </Gutter>
    )
  if (!loading && sessions.length === 0 && !query)
    return (
      <>
        <EmptyState
          icon="messageSquare"
          title={t('buffcode.noSessions')}
          text={t(cloud ? 'buffcode.noSessionsCloudText' : 'buffcode.noSessionsText')}
          action={
            onNew ? { label: t('buffcode.newSession'), icon: 'plus', onPress: onNew } : undefined
          }
        />
        {shelf}
      </>
    )
  return (
    <View style={{ paddingTop: theme.space(3), gap: theme.space(3) }}>
      <Gutter>
        {onSearch ? (
          <SearchField onPress={onSearch} />
        ) : (
          <Input
            icon="search"
            placeholder={t('buffcode.searchRecent')}
            value={query}
            onChangeText={onQuery}
          />
        )}
      </Gutter>
      {loading ? (
        skeletonRows(theme, 5)
      ) : sessions.length === 0 && !searchShows(search) ? (
        <Text tone="muted" align="center" style={{ padding: theme.space(6) }}>
          {t('buffcode.noResults')}
        </Text>
      ) : (
        <>
          <SessionGroups
            sessions={sessions}
            lead
            onOpen={inProject(onOpen)}
            {...(onSessionMore ? { onMore: inProject(onSessionMore) } : {})}
          />
          {onMore && (
            <Gutter>
              <Button variant="ghost" onPress={onMore}>
                {t('common.showMore')}
              </Button>
            </Gutter>
          )}
          {search && <SearchHits search={search} {...(onOpenHit ? { onOpen: onOpenHit } : {})} />}
          {shelf}
        </>
      )}
    </View>
  )
}
