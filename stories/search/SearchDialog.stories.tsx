// The chat search (#1032), web and window: every state of the dialog. Resize the canvas to see
// the phone's whole-screen form; the toolbar switches the language and the theme.
import type { Decorator, Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import { Settings, SquarePen } from 'lucide-react'
import {
  Kbd,
  LocaleProvider,
  SearchButton,
  SearchDialog,
  useChatSearch,
  useLocale,
  type Locale,
  type SearchPage,
} from '../../src/react/index.ts'
import { fixtures, NOW } from './fixtures.ts'

const withLocale: Decorator = (Story, context) => (
  <LocaleProvider locale={(context.globals.locale as Locale) ?? 'ru'}>
    <Story />
  </LocaleProvider>
)

const meta: Meta = {
  title: 'Search/SearchDialog',
  decorators: [withLocale],
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj

type Place = 'answers' | 'slow' | 'fails' | 'none' | 'paged'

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
  const [open, setOpen] = useState(true)
  const ask =
    place === 'none'
      ? undefined
      : (asked: string, after?: string): Promise<SearchPage> =>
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
    open,
    chats: bare ? [] : data.chats,
    projects: bare ? [] : data.projects,
    actions: data.actions,
    ...(ask ? { ask } : {}),
    pause: 0,
  })
  const { setQuery } = search
  const query = typed === true ? data.query : typed || ''
  useEffect(() => {
    if (open) setQuery(query)
  }, [open, query, setQuery])
  return (
    <div style={{ padding: 16, maxWidth: 260 }}>
      <SearchButton keys={['Ctrl', 'K']} onClick={() => setOpen(true)} />
      <SearchDialog
        open={open}
        onOpenChange={setOpen}
        search={search}
        onPick={() => {}}
        now={NOW}
        actionIcon={(id) =>
          id === 'settings' ? <Settings aria-hidden /> : <SquarePen aria-hidden />
        }
        actionHint={(id) => (id === 'newChat' ? <Kbd>Ctrl ⇧ O</Kbd> : null)}
      />
    </div>
  )
}

/** Before a word is typed: a new chat, the chats touched last, the projects. */
export const Recent: Story = { render: () => <Demo /> }
/** A query: chats by title, projects, matches inside messages. */
export const Results: Story = { render: () => <Demo typed /> }
/** The place is asked: titles are already here, the messages are on their way. */
export const Searching: Story = { render: () => <Demo typed place="slow" /> }
/** More matches than a page: «Показать ещё» asks for the next one. */
export const Paged: Story = { render: () => <Demo typed place="paged" /> }
export const NothingFound: Story = { render: () => <Demo typed="zzzz" /> }
/** The place cannot search messages now: what was found by title stays. */
export const TextUnavailable: Story = { render: () => <Demo typed place="fails" /> }
/** …and nothing matched by title either: not «nothing found». */
export const UnavailableAndEmpty: Story = { render: () => <Demo typed="zzzz" place="fails" /> }
/** A word that names an action of the client. */
export const Action: Story = {
  render: function ActionStory() {
    return <Demo typed={useLocale() === 'ru' ? 'тема' : 'theme'} />
  },
}
/** A place with no chat yet. */
export const NoChats: Story = { render: () => <Demo bare /> }
