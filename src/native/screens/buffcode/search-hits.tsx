/** @jsxRuntime automatic */
import { Row, RowGroup } from '../../Row.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { Eyebrow, Gutter } from './shell.tsx'

/** A place in a chat's text the search found: the words around the match, as the machine cut them. */
export interface RecentHit {
  session: string
  projectId: string
  message: string
  title: string
  before: string
  match: string
  after: string
}

/** The search in the chats' text: asked, answered, or not to be had. */
export interface TextSearch {
  hits: RecentHit[]
  /** `searching` — the machine was asked; `failed` — it could not search (an old one, offline). */
  state?: 'searching' | 'failed'
}

/** Whether the text search has something to show: rows, or a word about itself. */
export const searchShows = (search: TextSearch | undefined): boolean =>
  !!search && (search.hits.length > 0 || search.state !== undefined)

/**
 * What the search found in the chats' text (IA-11), under the chats matched by title. While the
 * machine is asked it says so, and a search that could not be made is not «nothing found».
 */
export function SearchHits({
  search,
  onOpen,
}: {
  search: TextSearch
  onOpen?: (hit: RecentHit) => void
}) {
  const t = useT()
  const theme = useTheme()
  if (!searchShows(search)) return null
  return (
    <Gutter gap={theme.space(2)}>
      <Eyebrow>{t('buffcode.searchInText')}</Eyebrow>
      {search.hits.length > 0 && (
        <RowGroup>
          {search.hits.map((hit) => (
            <Row
              key={`${hit.session}:${hit.message}`}
              icon="search"
              title={hit.title}
              subtitle={`${hit.before}${hit.match}${hit.after}`}
              // The found word stands out among the words around it (C2-04).
              marked={[
                { text: hit.before },
                { text: hit.match, strong: true },
                { text: hit.after },
              ]}
              lines={3}
              onPress={() => onOpen?.(hit)}
            />
          ))}
        </RowGroup>
      )}
      {search.state && (
        <Text variant="caption" tone="muted" accessibilityLiveRegion="polite">
          {t(search.state === 'searching' ? 'buffcode.searchingText' : 'buffcode.searchTextFailed')}
        </Text>
      )}
    </Gutter>
  )
}
