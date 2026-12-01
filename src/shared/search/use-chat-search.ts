/*
  The chat search as a client runs it (#1032): the query, the pause before the place is asked
  for matches inside messages, answers to an older query dropped, the next page, «Показать ещё».
  One hook for the web client, the window and the phone app.
*/
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  SEARCH_FROM,
  SEARCH_GROUP,
  SEARCH_PAUSE_MS,
  searchGroups,
  type SearchAction,
  type SearchChat,
  type SearchGroup,
  type SearchGroupId,
  type SearchHit,
  type SearchProject,
} from './model.ts'

/** A page of matches inside messages; `next` — where the following page starts, null — none. */
export interface SearchPage {
  hits: SearchHit[]
  next?: string | null
}

export interface ChatSearchInput {
  /** While false the query and what was found are forgotten. */
  open: boolean
  chats: readonly SearchChat[]
  projects: readonly SearchProject[]
  actions?: readonly SearchAction[]
  /** Asks the place for matches inside messages. Absent — the place cannot search them. */
  ask?: (query: string, after?: string) => Promise<SearchPage>
  pause?: number
}

/** `off` — message text is not asked for (a short query, a place that cannot search). */
export type TextState = 'off' | 'searching' | 'failed' | 'done'

export interface ChatSearch {
  query: string
  setQuery: (query: string) => void
  groups: SearchGroup[]
  text: TextState
  /** «Показать ещё» of a group. */
  more: (group: SearchGroupId) => void
  /** The next page of message matches is on its way. */
  loadingMore: boolean
}

interface Found {
  query: string
  hits: SearchHit[]
  next: string | null
  failed: boolean
}

export function useChatSearch(input: ChatSearchInput): ChatSearch {
  const { open, chats, projects, actions, pause = SEARCH_PAUSE_MS } = input
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Found | null>(null)
  const [shown, setShown] = useState({ chats: SEARCH_GROUP, projects: SEARCH_GROUP })
  const [loadingMore, setLoadingMore] = useState(false)
  const ask = useRef(input.ask)
  ask.current = input.ask
  const can = Boolean(input.ask)
  const wanted = query.trim()
  const asks = open && can && wanted.length >= SEARCH_FROM
  // The query the answers on screen must belong to: a page that comes late is not this one's.
  const current = useRef(wanted)
  current.current = asks ? wanted : ''

  useEffect(() => {
    if (open) return
    setQuery('')
    setFound(null)
  }, [open])
  useEffect(() => {
    setShown({ chats: SEARCH_GROUP, projects: SEARCH_GROUP })
    setLoadingMore(false)
  }, [wanted])
  useEffect(() => {
    if (!asks) return
    let live = true
    const timer = setTimeout(() => {
      const run = ask.current
      if (!run) return
      run(wanted).then(
        (page) =>
          live &&
          setFound({ query: wanted, hits: page.hits, next: page.next ?? null, failed: false }),
        () => live && setFound({ query: wanted, hits: [], next: null, failed: true }),
      )
    }, pause)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [asks, wanted, pause])

  const mine = asks && found?.query === wanted ? found : null
  const more = useCallback(
    (group: SearchGroupId) => {
      if (group === 'chats' || group === 'projects')
        return setShown((now) => ({ ...now, [group]: now[group] + SEARCH_GROUP }))
      const run = ask.current
      if (group !== 'messages' || !run || !mine?.next || loadingMore) return
      const asked = mine.query
      setLoadingMore(true)
      run(asked, mine.next)
        .then(
          (page) =>
            current.current === asked &&
            setFound((now) =>
              now?.query === asked
                ? { ...now, hits: [...now.hits, ...page.hits], next: page.next ?? null }
                : now,
            ),
          // The rows already here stay; the page may be asked for again.
          () => undefined,
        )
        .finally(() => current.current === asked && setLoadingMore(false))
    },
    [mine, loadingMore],
  )

  const groups = useMemo(
    () =>
      searchGroups({
        query,
        chats,
        projects,
        ...(actions ? { actions } : {}),
        hits: mine?.hits ?? [],
        hitsMore: Boolean(mine?.next),
        shown,
      }),
    [query, chats, projects, actions, mine, shown],
  )
  const text: TextState = !asks ? 'off' : !mine ? 'searching' : mine.failed ? 'failed' : 'done'
  return { query, setQuery, groups, text, more, loadingMore }
}
