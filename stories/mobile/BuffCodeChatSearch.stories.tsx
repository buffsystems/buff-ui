// The chat search on the phone (#1032): the same search as the web client's and the window's
// dialog, as a whole screen. Every state; the tablet keeps the reading column.
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import {
  ChatSearchScreen,
  ProjectsScreen,
  useChatSearch,
  useLocale,
  type SearchPage,
} from '../../src/native/index.ts'
import { fixtures, NOW } from '../search/fixtures.ts'
import { searchDay } from '../../src/shared/search/index.ts'
import { machine } from './fixtures-buffcode.ts'
import { withDevice, withPhone } from './PhoneFrame.tsx'

const meta: Meta = {
  title: 'Mobile/BuffCode/ChatSearch',
  parameters: { layout: 'centered' },
}
export default meta
type Story = StoryObj

const phone = { decorators: [withPhone] }

type Place = 'answers' | 'slow' | 'fails' | 'paged'

function Demo({
  typed,
  place = 'answers',
  bare,
}: {
  typed?: boolean | string
  place?: Place
  bare?: boolean
}) {
  const locale = useLocale()
  const data = fixtures(locale)
  const ask = (asked: string, after?: string): Promise<SearchPage> =>
    place === 'slow'
      ? new Promise(() => {})
      : place === 'fails'
        ? Promise.reject(new Error('offline'))
        : // The stories' machine holds the fixture's word only.
          !asked.toLowerCase().includes(data.query)
          ? Promise.resolve({ hits: [], next: null })
          : Promise.resolve(
              place === 'paged' && !after
                ? { hits: data.hits.slice(0, 2), next: 'next' }
                : { hits: place === 'paged' ? data.hits.slice(2) : data.hits, next: null },
            )
  const search = useChatSearch({
    open: true,
    chats: bare ? [] : data.chats,
    projects: bare ? [] : data.projects,
    actions: data.actions.filter((action) => action.lead),
    ask,
    pause: 0,
  })
  const { setQuery } = search
  const query = typed === true ? data.query : typed || ''
  useEffect(() => setQuery(query), [query, setQuery])
  return <ChatSearchScreen search={search} now={NOW} />
}

/** Before a word is typed: a new chat, the chats touched last, the projects. */
export const Recent: Story = { ...phone, render: () => <Demo /> }
/** A query: chats by title, projects, matches inside messages. */
export const Results: Story = { ...phone, render: () => <Demo typed /> }
export const Searching: Story = { ...phone, render: () => <Demo typed place="slow" /> }
export const Paged: Story = { ...phone, render: () => <Demo typed place="paged" /> }
export const NothingFound: Story = { ...phone, render: () => <Demo typed="zzzz" /> }
/** The machine cannot search messages now: what was found by title stays. */
export const TextUnavailable: Story = { ...phone, render: () => <Demo typed place="fails" /> }
export const UnavailableAndEmpty: Story = {
  ...phone,
  render: () => <Demo typed="zzzz" place="fails" />,
}
export const NoChats: Story = { ...phone, render: () => <Demo bare /> }

/** A tablet: the same screen, the content in the reading column. */
export const TabletResults: Story = {
  decorators: [withDevice('tablet')],
  render: () => <Demo typed />,
}

/** The way in: the field of «Недавние» opens the search instead of filtering the list. */
export const Entry: Story = {
  ...phone,
  render: function EntryStory() {
    const locale = useLocale()
    const [opened, setOpened] = useState(false)
    if (opened) return <Demo />
    const data = fixtures(locale)
    return (
      <ProjectsScreen
        install={machine}
        status={{ kind: 'online' }}
        projects={data.projects.map((p) => ({ id: p.id, name: p.name, path: '', sessions: 2 }))}
        view="recent"
        onView={() => {}}
        recents={data.chats.slice(0, 7).map((chat, at) => ({
          id: chat.id,
          projectId: chat.projectId ?? '',
          project: chat.project ?? '',
          title: chat.title,
          origin: 'phone' as const,
          when: searchDay(chat.updated, NOW, locale),
          group: at < 2 ? ('today' as const) : at < 3 ? ('yesterday' as const) : ('older' as const),
        }))}
        onSearch={() => setOpened(true)}
      />
    )
  },
}
