import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Ellipsis, Folder, MessageSquare } from 'lucide-react'
import {
  AuthCard,
  avatarColor,
  Card,
  Facts,
  avatarColors,
  Button,
  Callout,
  ChatRow,
  ColorSwatches,
  IconButton,
  NoteRow,
  NotesList,
  ResultCard,
  ResultGrid,
  SectionHeader,
  SidebarNest,
  Switch,
  Textarea,
  useLocale,
} from '../../src/react/index.ts'
import { localeFrame, Mark } from './frame.tsx'

/**
 * What the agent made and what it remembers (#969): result cards with their source chat (a file
 * deleted since keeps its card and says so), memory notes with one being changed in place, a
 * project's colour, and a project's chats set in under it in a sidebar.
 */
const meta = {
  title: 'Chat/Library',
  decorators: [localeFrame],
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const PICTURE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f4f1ea"/><circle cx="160" cy="120" r="70" fill="#c0562b"/></svg>',
  )

const WORDS = {
  ru: {
    results: 'Результаты',
    from: 'Из чата',
    gone: 'Файл удалён',
    openVerb: 'Открыть',
    notes: 'Заметки памяти',
    actions: 'Действия',
    save: 'Сохранить',
    cancel: 'Отмена',
    field: 'Текст заметки',
    over: 'Заметок больше, чем помещается в чат: самые старые агент не видит. Удалите лишние.',
    colour: 'Цвет проекта',
    useAccount: 'Использовать память аккаунта',
    consent: 'Разрешить Buff Code доступ к вашему аккаунту?',
    consentLead: 'Buff Code на устройстве «MacBook Ивана» получит доступ к вашей подписке чата.',
    account: 'Аккаунт',
    device: 'Устройство',
    deviceHint: 'Имя устройства сообщила сама программа — оно не проверено.',
    warn: 'Разрешайте, только если начали вход сами. Если ссылку вам прислали — нажмите «Отклонить».',
    allow: 'Разрешить',
    deny: 'Отклонить',
    other: 'Войти под другим аккаунтом',
    project: 'Сайт кофейни',
    all: 'Все чаты проекта (12)',
    chats: ['Логотип в трёх вариантах', 'Меню на неделю'],
    files: [
      ['logo-coffee.png', 'PNG · 48 КБ · 3 дек.', 'Логотип в трёх вариантах'],
      ['menu.md', 'Markdown · 2 КБ · 2 дек.', 'Меню на неделю'],
      ['old-draft.html', '', 'Черновик лендинга с длинным названием'],
      ['poster.svg', 'SVG · 3 МБ · 1 дек.', 'Афиша к открытию летней веранды кофейни'],
    ],
    excerpt:
      '# Меню на неделю\n\nПонедельник — сырники, капучино\nВторник — омлет, латте\nСреда — каша, флэт уайт',
    noPreview: 'Превью не загрузилось',
    noteList: [
      ['Предпочитаю ответы таблицами, без вступлений.', '3 дек. · из чата «Меню на неделю»'],
      ['Пишу на TypeScript, тесты — node --test.', '28 нояб.'],
    ],
    colours: [
      'Оранжевый',
      'Жёлтый',
      'Бирюзовый',
      'Зелёный',
      'Красный',
      'Розовый',
      'Синий',
      'Фиолетовый',
      'Серый',
    ],
  },
  en: {
    results: 'Results',
    from: 'From the chat',
    gone: 'File deleted',
    openVerb: 'Open',
    notes: 'Memory notes',
    actions: 'Actions',
    save: 'Save',
    cancel: 'Cancel',
    field: 'Note text',
    over: 'There are more notes than fit into a chat: the agent does not see the oldest. Delete what you no longer need.',
    colour: 'Project colour',
    useAccount: 'Use account memory',
    consent: 'Allow Buff Code to use your account?',
    consentLead:
      'Buff Code on the device “Ivan’s MacBook” will get access to your chat subscription.',
    account: 'Account',
    device: 'Device',
    deviceHint: 'The device’s name comes from the program itself — it is not verified.',
    warn: 'Allow only a sign-in you started yourself. If the link was sent to you, press “Deny”.',
    allow: 'Allow',
    deny: 'Deny',
    other: 'Use another account',
    project: 'Coffee shop site',
    all: 'All chats of the project (12)',
    chats: ['Logo in three versions', 'Menu for the week'],
    files: [
      ['logo-coffee.png', 'PNG · 48 KB · Dec 3', 'Logo in three versions'],
      ['menu.md', 'Markdown · 2 KB · Dec 2', 'Menu for the week'],
      ['old-draft.html', '', 'Landing page draft with a long name'],
      ['poster.svg', 'SVG · 3 MB · Dec 1', 'Poster for the opening of the summer terrace'],
    ],
    excerpt:
      '# Menu for the week\n\nMonday — pancakes, cappuccino\nTuesday — omelette, latte\nWednesday — porridge, flat white',
    noPreview: 'Could not load the preview',
    noteList: [
      [
        'I prefer answers as tables, without introductions.',
        'Dec 3 · from the chat “Menu for the week”',
      ],
      ['I write TypeScript; tests run on node --test.', 'Nov 28'],
    ],
    colours: ['Orange', 'Yellow', 'Cyan', 'Green', 'Red', 'Pink', 'Blue', 'Purple', 'Grey'],
  },
}
const useWords = () => WORDS[useLocale()]

/** Two files that are there and one deleted since: the deleted one keeps its card. */
export const Results: Story = {
  render: function Render() {
    const w = useWords()
    return (
      <div style={{ maxWidth: 760 }}>
        <ResultGrid label={w.results}>
          {w.files.map(([name, facts, chat], i) => (
            <div role="listitem" key={name}>
              <ResultCard
                name={name!}
                meta={facts}
                thumb={i === 0 ? <img src={PICTURE} alt="" /> : undefined}
                {...(i === 1 ? { excerpt: w.excerpt } : {})}
                {...(i === 3 ? { thumbNote: w.noPreview } : {})}
                missing={i === 2 ? w.gone : undefined}
                openLabel={w.openVerb}
                open={<button type="button" />}
                source={
                  <a href="#chat">
                    {w.from} «{chat}»
                  </a>
                }
              />
            </div>
          ))}
        </ResultGrid>
      </div>
    )
  },
}

/** Notes newest first, the second being changed in place; the over-limit notice above. */
export const Notes: Story = {
  render: function Render() {
    const w = useWords()
    const [on, setOn] = useState(true)
    return (
      <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <SectionHeader
          title={w.notes}
          action={<Switch aria-label={w.useAccount} checked={on} onCheckedChange={setOn} />}
        />
        <Callout tone="warn" compact>
          {w.over}
        </Callout>
        <NotesList label={w.notes}>
          <NoteRow
            text={w.noteList[0]![0]!}
            meta={w.noteList[0]![1]}
            menu={<IconButton icon={Ellipsis} aria-label={w.actions} size="sm" />}
          />
          <NoteRow
            text={w.noteList[1]![0]!}
            editor={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Textarea aria-label={w.field} defaultValue={w.noteList[1]![0]} rows={2} />
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <Button variant="outline" size="sm">
                    {w.cancel}
                  </Button>
                  <Button variant="primary" size="sm">
                    {w.save}
                  </Button>
                </div>
              </div>
            }
          />
        </NotesList>
      </div>
    )
  },
}

/**
 * A project's name pressed to rename it, its colour, and the project with its chats set in under
 * it in a sidebar, ending in a quiet link to the rest.
 */
export const ProjectColour: Story = {
  render: function Render() {
    const w = useWords()
    const [colour, setColour] = useState('blue')
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 300 }}>
        <h1 className="ui-title ui-title--lg">
          <button type="button" className="ui-title-button">
            {w.project}
          </button>
        </h1>
        <ColorSwatches
          label={w.colour}
          value={colour}
          onValueChange={setColour}
          options={avatarColors.map((c, i) => ({
            value: c,
            label: w.colours[i] ?? c,
            color: avatarColor(c),
          }))}
        />
        <div>
          <ChatRow
            title={w.project}
            current
            mark={<Folder aria-hidden style={{ color: avatarColor(colour as 'blue') }} />}
          >
            <a href="#project" />
          </ChatRow>
          <SidebarNest label={w.project}>
            {w.chats.map((c) => (
              <ChatRow key={c} title={c} mark={<MessageSquare aria-hidden />}>
                <a href="#chat" />
              </ChatRow>
            ))}
            <a href="#project" className="ui-side-more">
              {w.all}
            </a>
          </SidebarNest>
        </div>
      </div>
    )
  },
}

/**
 * A chat dragged onto a project in the sidebar (desktop): every project that takes it is outlined,
 * the one under the pointer fills; the dragged chat fades.
 */
export const DropOnProject: Story = {
  render: function Render() {
    const w = useWords()
    return (
      <div style={{ maxWidth: 280 }}>
        <ChatRow title={w.project} drop="over" mark={<Folder aria-hidden />}>
          <a href="#project" />
        </ChatRow>
        <ChatRow title={w.chats[1]!} drop="ready" mark={<Folder aria-hidden />}>
          <a href="#project" />
        </ChatRow>
        <ChatRow title={w.chats[0]!} dragging>
          <a href="#chat" />
        </ChatRow>
      </div>
    )
  },
}

/** The consent of a desktop sign-in: a card with the brand, the facts, the warning, two choices. */
export const Consent: Story = {
  render: function Render() {
    const w = useWords()
    return (
      <Card style={{ maxWidth: 480, padding: 24 }}>
        <AuthCard mark={<Mark />} name="Buff Code" title={w.consent} lead={w.consentLead}>
          <Facts
            items={[
              { label: w.account, value: 'chat966a' },
              { label: w.device, value: 'MacBook', hint: w.deviceHint },
            ]}
          />
          <Callout tone="warn" compact>
            {w.warn}
          </Callout>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="primary">{w.allow}</Button>
            <Button variant="outline">{w.deny}</Button>
          </div>
          <Button variant="ghost">{w.other}</Button>
        </AuthCard>
      </Card>
    )
  },
}
