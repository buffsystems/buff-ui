import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  ConnectionsScreen,
  DeleteProjectSheet,
  MemoryScreen,
  ProjectFilesScreen,
  ProjectsScreen,
  SessionScreen,
  SessionsScreen,
  type SessionScreenProps,
  type TimelineItem,
} from '../../src/native/screens/buffcode/index.ts'
import { Button, Input, Sheet, useT } from '../../src/native/index.ts'
import { DevicesScreen } from '../../src/native/screens/account/index.ts'
import { machine, projects, sessions, timeline } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * The places and states the phone got with #972: memory, connections, the account's devices, a
 * project's removal, and in a chat — «Повторить», «Сохранено в память», the plan, the limit.
 * Each in its filled, empty and «could not be read» state, to be looked at in both languages.
 */
const meta = {
  title: 'Mobile/BuffCode/ChatPlaces',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** The host's own words in a story follow the story's language, as the app's do. */
const en = (context: { globals: Record<string, unknown> }) => context.globals.locale === 'en'

const online = { kind: 'online' } as const
const cloud = { ...machine, name: 'Buff Cloud', cloud: true }

const account = {
  enabled: true,
  instructions: 'Отвечай коротко. Обращайся на «вы».',
  notes: [
    { id: 'n1', text: 'Любимый цвет — зелёный', when: 'вчера' },
    { id: 'n2', text: 'Работает дизайнером, отчёты нужны в PDF', when: '12 ноября' },
  ],
}

export const Memory: Story = {
  render: () => (
    <MemoryScreen
      install={cloud}
      status={online}
      enabled
      account={account}
      project={{ enabled: true, instructions: '', notes: [] }}
      projectName="Отчёты"
      useAccount
      onPickProject={() => undefined}
    />
  ),
}
export const MemoryOff: Story = {
  render: () => <MemoryScreen install={cloud} status={online} enabled={false} account={account} />,
}
export const MemoryFailed: Story = {
  render: () => (
    <MemoryScreen install={cloud} status={online} enabled failed onRetry={() => undefined} />
  ),
}

export const Connections: Story = {
  render: () => (
    <ConnectionsScreen
      install={cloud}
      status={online}
      connections={[
        { name: 'draw', enabled: true, status: 'connected', managed: true },
        {
          name: 'wiki',
          url: 'https://wiki.example.com/mcp',
          enabled: true,
          status: 'connected',
          managed: false,
        },
        {
          name: 'tracker',
          url: 'https://tracker.example.com/mcp',
          enabled: true,
          status: 'failed',
          managed: false,
        },
        {
          name: 'mail',
          url: 'https://mail.example.com/mcp',
          enabled: false,
          status: 'disabled',
          managed: false,
          headers: ['Authorization', 'X-Org'],
        },
        {
          name: 'solidcraft',
          kind: 'local',
          command: ['npx', '-y', 'solidcraft-mcp'],
          cwd: 'tools',
          environment: ['API_KEY'],
          enabled: true,
          status: 'connected',
          managed: false,
        },
      ]}
    />
  ),
}
export const ConnectionsEmpty: Story = {
  render: () => <ConnectionsScreen install={cloud} status={online} connections={[]} />,
}
export const ConnectionsFailed: Story = {
  render: () => (
    <ConnectionsScreen
      install={cloud}
      status={online}
      connections={[]}
      failed
      onRetry={() => undefined}
    />
  ),
}

const DEVICE_WORDS = {
  ru: {
    seen: (when: string) => `Последняя активность: ${when}`,
    since: (when: string) => `Вход: ${when}`,
    now: 'только что',
    yesterday: 'вчера',
    days: '3 дня назад',
    week: 'неделю назад',
    dates: ['26 ноября, 14:02', '25 ноября, 09:10', '12 ноября, 18:40', '2 ноября, 11:25'],
  },
  en: {
    seen: (when: string) => `Last active: ${when}`,
    since: (when: string) => `Signed in: ${when}`,
    now: 'just now',
    yesterday: 'yesterday',
    days: '3 days ago',
    week: 'a week ago',
    dates: ['26 November, 14:02', '25 November, 09:10', '12 November, 18:40', '2 November, 11:25'],
  },
}

export const Devices: Story = {
  render: (_args, context) => {
    const w = DEVICE_WORDS[context.globals.locale === 'en' ? 'en' : 'ru']
    const row = (id: string, name: string, buffcode: boolean, seen: string, i: number) => ({
      id,
      name,
      buffcode,
      lastSeen: w.seen(seen),
      since: w.since(w.dates[i]!),
      mine: i === 0,
    })
    return (
      <DevicesScreen
        devices={[
          row('a', 'Pixel 8', false, w.now, 0),
          row('b', 'Chrome · Linux', false, w.yesterday, 1),
          row('c', 'MacBook Pro', true, w.days, 2),
          row('d', '', false, w.week, 3),
        ]}
      />
    )
  },
}

export const ProjectDelete: Story = {
  render: (_args, context) => (
    <>
      <SessionsScreen install={cloud} status={online} project={projects[0]} sessions={sessions} />
      <DeleteProjectSheet
        name="Отчёты"
        chatsText={
          en(context)
            ? 'The project has 3 chats. What should happen to them?'
            : 'В проекте 3 чата. Что с ними сделать?'
        }
        confirmLabel={en(context) ? 'Delete the project and 3 chats' : 'Удалить проект и 3 чата'}
        deleteChats
      />
    </>
  ),
}

/** Search in a project's chats: a match in the text, its word marked. */
export const SearchInText: Story = {
  render: () => (
    <SessionsScreen
      install={cloud}
      status={online}
      project={projects[0]}
      sessions={sessions.slice(0, 1)}
      query="соль"
      search={{
        hits: [
          {
            session: 's2',
            projectId: 'p',
            message: 'm',
            title: 'Почему океан солёный',
            before: 'реки несут ',
            match: 'соль',
            after: ' в океан миллионы лет',
          },
        ],
      }}
    />
  ),
}

/** A project's page (PR-03): what its chats share — memory, files — over the chats. */
export const ProjectHome: Story = {
  render: () => (
    <SessionsScreen
      install={cloud}
      status={online}
      project={projects[0]}
      sessions={sessions}
      onProjectMemory={() => undefined}
      onProjectFiles={() => undefined}
    />
  ),
}

/** A project's files (PR-04): the folder its chats share, browsed from the project. */
export const ProjectFiles: Story = {
  render: (_args, context) => (
    <ProjectFilesScreen
      install={cloud}
      status={online}
      project="Отчёты"
      folder="reports"
      onUp={() => undefined}
      entries={[
        { name: '2026', kind: 'dir' },
        {
          name: 'logo.png',
          kind: 'file',
          meta: en(context) ? '312 KB · yesterday' : '312 КБ · вчера',
        },
        {
          name: 'report-november.pdf',
          kind: 'file',
          meta: en(context) ? '1.2 MB · 3 days ago' : '1,2 МБ · 3 дня назад',
        },
      ]}
    />
  ),
}

/** A cloud account with no chat yet (FL-09): where a chat starts, not an empty list. */
export const FirstScreen: Story = {
  render: () => (
    <ProjectsScreen
      install={cloud}
      status={online}
      projects={[]}
      recents={[]}
      view="recent"
      onView={() => undefined}
      onNewSession={() => undefined}
      onStart={() => undefined}
    />
  ),
}

/** The search is still asking the machine: the list says so instead of «nothing found». */
export const SearchAsking: Story = {
  render: () => (
    <SessionsScreen
      install={cloud}
      status={online}
      project={projects[0]}
      sessions={[]}
      query="соль"
      search={{ hits: [], state: 'searching' }}
    />
  ),
}

function UnsavedDemo() {
  const t = useT()
  return (
    <>
      <SessionsScreen install={cloud} status={online} project={projects[0]} sessions={sessions} />
      <Sheet
        title={t('memory.instructions')}
        unsaved
        onClose={() => undefined}
        footer={
          <Button variant="primary" block>
            {t('common.save')}
          </Button>
        }
      >
        <Input
          rows={4}
          value="Отвечай коротко. Обращайся на «вы»."
          onChangeText={() => undefined}
        />
      </Sheet>
    </>
  )
}

/** A sheet with text not saved yet, after a press on «✕»: the question, with «Save» still there. */
export const UnsavedSheet: Story = {
  render: () => <UnsavedDemo />,
  // The story opens already asked: the press is made for the viewer.
  play: ({ canvasElement }) => {
    canvasElement
      .querySelector<HTMLElement>('[aria-label="Закрыть"], [aria-label="Close"]')
      ?.click()
  },
}

const base: SessionScreenProps = {
  install: cloud,
  status: online,
  session: sessions[0],
  project: projects[0],
  items: timeline,
}
const stopped = (english: boolean): TimelineItem[] => [
  { kind: 'user', id: 'u', text: 'Напиши десять абзацев о реках', when: '14:02' },
  {
    kind: 'activity',
    id: 'u:activity',
    state: 'stopped',
    line: english ? 'Stopped by you · 14s' : 'Остановлено вами · 14 с',
    rows: [],
    retry: true,
  },
  {
    kind: 'assistant',
    id: 'a',
    markdown: 'Реки — это артерии суши. Они несут воду от истоков к морям и',
  },
]
export const StoppedTurn: Story = {
  render: (_args, context) => (
    <SessionScreen {...base} items={stopped(en(context))} onRetry={() => undefined} />
  ),
}

const saved = (english: boolean): TimelineItem[] => [
  { kind: 'user', id: 'u', text: 'Запомни: мой любимый цвет — зелёный', when: '14:02' },
  {
    kind: 'activity',
    id: 'u:activity',
    state: 'done',
    line: english ? 'Worked for 4s · 1 step' : 'Работал 4 с · 1 шаг',
    rows: [],
  },
  { kind: 'memory', id: 'm:1', text: 'Любимый цвет — зелёный', scope: 'account', status: 'saved' },
  { kind: 'assistant', id: 'a', markdown: 'Запомнил — ваш любимый цвет зелёный.' },
  { kind: 'memory', id: 'm:2', text: 'Отчёты нужны в PDF', scope: 'project', status: 'removed' },
]
export const SavedToMemory: Story = {
  render: (_args, context) => (
    <SessionScreen {...base} items={saved(en(context))} onForgetMemory={() => undefined} />
  ),
}

const planned: TimelineItem[] = [
  { kind: 'user', id: 'u', text: 'Спланируй переезд отчётов на новый шаблон', when: '14:02' },
  {
    kind: 'plan',
    id: 'p',
    markdown:
      '## План\n\n1. Собрать список отчётов\n2. Перенести шаблон\n3. Проверить на трёх примерах',
  },
]
export const PlanToApprove: Story = {
  render: (_args, context) => (
    <SessionScreen
      {...base}
      items={planned}
      dock={{
        kind: 'question',
        plan: true,
        index: 0,
        questions: [
          {
            text: en(context) ? 'The plan is ready. Go ahead?' : 'План готов. Выполнять?',
            options: [
              { value: 'yes', label: en(context) ? 'Go ahead' : 'Выполнять' },
              { value: 'no', label: en(context) ? 'Change it' : 'Изменить' },
            ],
          },
        ],
      }}
    />
  ),
}

export const LimitNear: Story = {
  render: (_args, context) => (
    <SessionScreen
      {...base}
      limit={{
        text: en(context) ? '8% left for these 5 hours' : 'Осталось 8% на эти 5 часов',
        closed: false,
      }}
    />
  ),
}
export const LimitUsedUp: Story = {
  render: (_args, context) => (
    <SessionScreen
      {...base}
      limit={{
        text: en(context)
          ? 'The limit for these 5 hours is used up'
          : 'Лимит на эти 5 часов исчерпан',
        lead: en(context) ? 'Messages go again at 19:00.' : 'Сообщения снова пойдут в 19:00.',
        closed: true,
      }}
    />
  ),
}

/** A connection went silent and the work was stopped (#1205): the step says why, so does the end. */
const idled = (english: boolean): TimelineItem[] => [
  { kind: 'user', id: 'u', text: 'Сделай рендер детали', when: '14:02' },
  {
    kind: 'activity',
    id: 'u:activity',
    state: 'stopped',
    line: english ? 'Stopped: no reply for long · 1h' : 'Прервано: долго не было ответа · 1 ч',
    rows: [
      {
        kind: 'step',
        id: 's',
        icon: 'connection',
        verb: english ? 'Connection “nx”: nx call' : 'Подключение «nx»: nx call',
        target: 'render',
        duration: english ? '1h' : '1 ч',
        status: 'error',
        statusLabel: english ? 'failed' : 'не удалось',
        details: [
          { label: english ? 'Input' : 'Что получил', text: 'tool: render' },
          {
            label: english ? 'Why it failed' : 'Почему не удалось',
            text: english
              ? 'The action gave no answer for a long time, and the work was stopped.'
              : 'Действие долго не отвечало, и работа была остановлена.',
            prose: true,
          },
        ],
      },
    ],
    retry: true,
    reason: english ? 'Stopped: no reply for long' : 'Прервано: долго не было ответа',
  },
]
export const IdledTurn: Story = {
  render: (_args, context) => (
    <SessionScreen {...base} items={idled(en(context))} onRetry={() => undefined} />
  ),
}
