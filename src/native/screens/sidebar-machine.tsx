/** @jsxRuntime automatic */
// The one sidebar on the phone (#1066): the drawer of what the phone is paired with — a
// computer's Buff Code, or the cloud. Its menu, its lists and what stays in place come from the
// shared map (shared/sidebar/menu.ts), the same the web and the window draw. The Buff Code mark
// opens a new chat in the pairing; under it the pairing itself, its state in words and in
// colour — a press changes the computer.
import { useState, type ComponentProps, type ReactNode } from 'react'
import { Pressable, RefreshControl, ScrollView, View } from 'react-native'
import {
  changedWords,
  chatIconKey,
  foldRuns,
  groupChats,
  hasAccountPlate,
  isRunGroup,
  runWords,
  sidebarItems,
  sidebarLists,
  usedChatIcons,
  type ChatIcon,
  type ChatState,
  type RunGroup,
  type RunOf,
  type ChatsView,
  type SidebarItem,
  type UsedIcon,
  type SidebarSurface,
} from '../../shared/sidebar/menu.ts'
import { BackgroundCount } from './buffcode/background-tasks.tsx'
import { UnreadCount, unreadIn } from './buffcode/unread-mark.tsx'
import { chatIconWords } from '../../shared/sidebar/chat-icon-words.ts'
import { ChatIconMark } from '../ChatIcon.tsx'
import { ChatIconFilterButton, ChatIconFilterSheet } from '../ChatIconSheets.tsx'
import { Badge, StatusDot, toneColors } from '../Badge.tsx'
import { IconButton } from '../Button.tsx'
import { Segmented } from '../Field.tsx'
import { Icon } from '../Icon.tsx'
import type { IconName } from '../icons.ts'
import type { Install } from '../model.ts'
import { Row, RowGroup } from '../Row.tsx'
import { Sheet } from '../Sheet.tsx'
import { Spinner } from '../Spinner.tsx'
import { Text } from '../Text.tsx'
import { chatWords } from '../../shared/chat/dictionary.ts'
import { useLocale, useT, useTheme } from '../theme.tsx'
import { InstallSwitcherSheet } from './home.tsx'
import { MutedMark, NoticesRow, type MuteView } from './notifications/mute.tsx'
import { DrawerRow, Heading, Note } from './sidebar-parts.tsx'
import { statusLabel, statusTone } from './status.tsx'

/** A chat as the drawer lists it: its state, and when it last changed. */
export interface DrawerChat {
  id: string
  title: string
  /** The project it is opened in. */
  projectId: string
  /** When it last changed, ms: its place in the list and the words at its row's end. */
  changedAt: number
  state?: ChatState
  /** How many background tasks it holds (#1226). */
  backgroundTasks?: number
  /** How many answers came since it was last looked at (#1233), on any of the person's clients. */
  unread?: number
  pinned?: boolean
  /** Its place among the pinned (#1241): the order they were pinned in. */
  pinOrder?: number
  /** The person's own icon (#1241), in place of the stock one. */
  icon?: ChatIcon
  /** A run of an automation (#1100): folded into that automation's row. */
  run?: RunOf
  /** Its notifications are off on this phone (#1243). */
  muted?: boolean
}

export interface DrawerProject {
  id: string
  name: string
  /** Its latest chats, shown while it is open. */
  chats: DrawerChat[]
  /** How many chats it has: more than shown — a row leads to all of them. */
  total?: number
  /** The chats have not come yet: an open project says so instead of «no chats». */
  loading?: boolean
  /** What silences its notifications on this phone (#1243); null or absent — they are on. */
  mute?: MuteView | null
}

/** A task on a schedule, among the chats: its schedule in words and how its last run went. */
export interface DrawerScheduled {
  id: string
  title: string
  /** «Ежедневно в 09:00», «На паузе». */
  when: string
  state?: ChatState
  /** The last run's chat; absent before the first run. */
  chat?: { projectId: string; id: string }
}

/** The pages of the menu a host can open: an id of the shared map, less the two actions. */
export type DrawerPage = Exclude<SidebarItem, 'search' | 'newChat'>

export interface MachineDrawerContent {
  /** The cloud's menu or a computer's. */
  surface: Extract<SidebarSurface, 'phone-web' | 'phone-window'>
  /** How the chats are shown at first; the drawer keeps the person's choice through `onView`. */
  view: ChatsView
  projects: DrawerProject[]
  /** The project open at first: the one the drawer was opened from. */
  expanded?: string
  /** Every chat the list holds, newest first or not — the drawer groups them. */
  chats: DrawerChat[]
  /** The machine has more chats than the list holds: «Показать ещё» asks for them. */
  moreChats?: boolean
  scheduled?: DrawerScheduled[]
  /** #1241: the icon the chats are looked for by, at first. */
  iconFilter?: string
  /** #1100: what the automations' list says of a runs' row — paused, or deleted; else nothing. */
  runNotes?: Record<string, 'paused' | 'deleted'>
  /** #1100: the automations whose runs are unfolded at first. */
  runsOpen?: readonly string[]
  /** The page on screen, where it is one of the menu's. */
  page?: DrawerPage
  selectedChat?: string
  /** The clock the rows' words are counted from; absent — now. */
  now?: number
  /** The account's plate at the foot (the cloud): its name and how full the limit is. */
  account?: {
    name: string
    /** `value` — the share used, 0…1; `tone` — past the warning threshold, or spent. */
    usage?: { label: string; value: number; figure: string; tone?: 'warn' | 'crit' }
    /**
     * «Пригласить друга» (#976): a gift button right of the usage bar; without the bar, a marked
     * row. `label` names it («Скидка 500 ₽ вам и другу»), `badge` marks the row («−500 ₽»).
     * Absent — the programme is off.
     */
    invite?: { label: string; badge: string }
  }
}

const ICONS: Record<SidebarItem, IconName> = {
  search: 'search',
  automations: 'calendarClock',
  workflows: 'workflow',
  results: 'galleryVerticalEnd',
  files: 'folderOpen',
  phone: 'smartphone',
  settings: 'settings',
  newChat: 'squarePen',
}
const ITEM_KEY: Record<SidebarItem, string> = {
  search: 'sidebar.search',
  automations: 'buffcode.automations',
  workflows: 'buffcode.workflows',
  results: 'sidebar.results',
  files: 'sidebar.files',
  phone: 'sidebar.phone',
  settings: 'sidebar.settings',
  newChat: 'sidebar.newSession',
}
const DAY_KEY = {
  today: 'sidebar.dayToday',
  yesterday: 'sidebar.dayYesterday',
  week: 'sidebar.dayWeek',
  earlier: 'sidebar.dayEarlier',
} as const
const STATE_KEY: Record<ChatState, string> = {
  running: 'sidebar.stateRunning',
  waiting: 'sidebar.stateWaiting',
  background: 'sidebar.stateBackground',
  unread: 'sidebar.stateUnread',
  done: 'sidebar.stateDone',
  error: 'sidebar.stateError',
}

/** A chat's state as the icon before its name: the marks the web's `ChatStateIcon` draws. */
function StateIcon({ state }: { state: ChatState }) {
  const { colors: c } = useTheme()
  if (state === 'running') return <Spinner />
  if (state === 'waiting') return <Icon name="circleHelp" size={16} color={c.warning} />
  if (state === 'background') return <Icon name="clock" size={16} color={c.mutedForeground} />
  if (state === 'error') return <Icon name="alertTriangle" size={16} color={c.destructive} />
  if (state === 'done') return <Icon name="check" size={16} color={c.mutedForeground} />
  return <View style={{ width: 9, height: 9, borderRadius: 9, backgroundColor: c.primary }} />
}

/** One chat: its state before the name, when it changed at the row's end. */
function ChatLine({
  chat,
  current,
  indent,
  aside,
  onPress,
  onLongPress,
}: {
  chat: Pick<
    DrawerChat,
    'title' | 'state' | 'pinned' | 'icon' | 'backgroundTasks' | 'unread' | 'muted'
  > & {
    end: string
    caption?: string
  }
  current?: boolean
  indent?: boolean
  /** A control at the row's very end, beside the row's own press: a runs' row's chevron. */
  aside?: ReactNode
  onPress?: () => void
  /** A finger held on the row (#1241): the chat's actions. */
  onLongPress?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const unread = chat.unread ?? 0
  // Only an answer waits: its number is the state. Beside another state it stands at the row's end.
  const own = chat.icon && chat.icon.type !== 'none' ? chat.icon : undefined
  const bare = chat.icon?.type === 'none'
  const counted = unread > 0 && chat.state === 'unread' && (!chat.pinned || !!chat.icon)
  const said = [
    chat.state && chat.state !== 'done' && !(chat.state === 'unread' && unread)
      ? t(STATE_KEY[chat.state])
      : '',
    unread ? t('sidebar.unread', { n: unread }) : '',
  ]
    .filter(Boolean)
    .join(', ')
  const words = chatWords(useLocale())
  const tasks = chat.backgroundTasks ? words('tasks.count', { n: chat.backgroundTasks }) : ''
  const row = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        said,
        chat.title,
        chat.caption,
        chat.muted && t('notif.mutedMark'),
        tasks,
        chat.end,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityState={{ selected: !!current }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        flex: aside ? 1 : undefined,
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        minHeight: theme.touch,
        marginLeft: indent && !aside ? theme.space(6) : 0,
        paddingLeft: theme.space(4),
        paddingRight: aside ? theme.space(1) : theme.space(3),
        borderRadius: theme.radius.md,
        backgroundColor: current ? c.accent : pressed ? c.muted : 'transparent',
      })}
    >
      <View style={{ width: 20, alignItems: 'center' }}>
        {/* The pin gives way to a chat that waits for the person (#1232). */}
        {own ? (
          <ChatIconMark icon={own} state={chat.state} unread={unread} />
        ) : counted ? (
          <UnreadCount count={unread} />
        ) : bare && (!chat.state || chat.state === 'done') ? null : chat.pinned &&
          !bare &&
          chat.state !== 'waiting' ? (
          <Icon name="pin" size={16} color={c.mutedForeground} />
        ) : chat.state ? (
          <StateIcon state={chat.state} />
        ) : (
          <Icon name="clock" size={16} color={c.mutedForeground} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1}>{chat.title}</Text>
        {chat.caption && (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {chat.caption}
          </Text>
        )}
      </View>
      <MutedMark muted={chat.muted} />
      {!counted && <UnreadCount count={unread} />}
      <BackgroundCount count={chat.backgroundTasks ?? 0} />
      {chat.end !== '' && (
        <Text variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {chat.end}
        </Text>
      )}
    </Pressable>
  )
  if (!aside) return row
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: indent ? theme.space(6) : 0,
      }}
    >
      {row}
      {aside}
    </View>
  )
}

export interface MachineDrawerActions {
  onNewChat?: () => void
  onSearch?: () => void
  /** A page of the menu. */
  onPage?: (page: DrawerPage) => void
  onView?: (view: ChatsView) => void
  onSelectChat?: (projectId: string, chatId: string) => void
  /** A finger held on a chat (#1241): its actions — pin, icon, rename. */
  onChatMore?: (projectId: string, chatId: string) => void
  /** «+» beside a project: a new chat with the project chosen. */
  onNewInProject?: (projectId: string) => void
  /** «Подробнее»: the project's page. */
  onProjectDetails?: (projectId: string) => void
  /** «Уведомления» of a project (#1243); absent — the machine cannot turn them off. */
  onProjectNotices?: (projectId: string) => void
  /** «Удалить»; absent — the machine cannot remove projects. */
  onRemoveProject?: (projectId: string) => void
  onNewProject?: () => void
  onMoreChats?: () => void
  /** The account's plate: the settings. */
  onAccount?: () => void
  /** The usage row above the plate (#1112): the usage page; absent — the row is no button. */
  onUsage?: () => void
  /** «Пригласить друга» (#976): its section. */
  onInvite?: () => void
  onSelectInstall?: (id: string) => void
  onAddInstall?: () => void
  /** Pull to refresh the chats (#1220). */
  refreshing?: boolean
  onRefresh?: () => void
  onClose?: () => void
}

/** What the drawer opens over itself: the computers to change to, or a project's actions. */
export type MachineDrawerSheet =
  | { kind: 'switch' }
  | { kind: 'project'; project: DrawerProject }
  | {
      kind: 'icons'
      used: readonly UsedIcon[]
      value: string | null
      onChange: (key: string | null) => void
    }

/**
 * The drawer's sheets. They stand beside the panel, not inside it: a sheet is as wide as the
 * screen, the panel is not.
 */
export function MachineDrawerSheets({
  sheet,
  install,
  installs,
  onDone,
  onSelectInstall,
  onAddInstall,
  onProjectDetails,
  onProjectNotices,
  onRemoveProject,
}: Pick<
  MachineDrawerActions,
  'onSelectInstall' | 'onAddInstall' | 'onProjectDetails' | 'onProjectNotices' | 'onRemoveProject'
> & {
  sheet: MachineDrawerSheet | null
  install: Install
  installs: Install[]
  /** The sheet is closed, or its choice is made. */
  onDone: () => void
}) {
  const t = useT()
  if (!sheet) return null
  if (sheet.kind === 'switch')
    return (
      <InstallSwitcherSheet
        installs={installs}
        currentId={install.id}
        onSelect={(id) => {
          onDone()
          onSelectInstall?.(id)
        }}
        onAdd={() => {
          onDone()
          onAddInstall?.()
        }}
        onClose={onDone}
      />
    )
  if (sheet.kind === 'icons')
    return (
      <ChatIconFilterSheet
        used={sheet.used}
        value={sheet.value}
        onChange={(key) => {
          onDone()
          sheet.onChange(key)
        }}
        onClose={onDone}
      />
    )
  const project = sheet.project
  return (
    <Sheet title={project.name} onClose={onDone}>
      <RowGroup>
        <Row
          icon="info"
          title={t('sidebar.projectDetails')}
          onPress={() => {
            onDone()
            onProjectDetails?.(project.id)
          }}
        />
        {onProjectNotices && (
          <NoticesRow
            target="project"
            mute={project.mute ?? null}
            onPress={() => {
              onDone()
              onProjectNotices(project.id)
            }}
          />
        )}
        {onRemoveProject && (
          <Row
            icon="trash"
            title={t('sidebar.projectRemove')}
            destructive
            onPress={() => {
              onDone()
              onRemoveProject(project.id)
            }}
          />
        )}
      </RowGroup>
    </Sheet>
  )
}

/** Every chat the drawer knows, once: the list's and the projects' own. */
const every = (content: MachineDrawerContent): Map<string, DrawerChat> =>
  new Map(
    [...content.projects.flatMap((p) => p.chats), ...content.chats].map((chat) => [chat.id, chat]),
  )

export function MachineDrawer({
  content,
  install,
  headRef,
  onSheet,
  ...on
}: MachineDrawerActions & {
  content: MachineDrawerContent
  /** The pairing the menu belongs to. */
  install: Install
  /** A sheet of the drawer is asked for: the frame shows it over the whole screen. */
  onSheet: (sheet: MachineDrawerSheet) => void
  /** Where a screen reader's focus lands when the drawer opens. */
  headRef?: ComponentProps<typeof Pressable>['ref']
}) {
  const t = useT()
  const now = content.now ?? Date.now()
  const iconWords = chatIconWords(useLocale())
  const locale = useLocale() === 'en' ? 'en' : 'ru'
  const theme = useTheme()
  const c = theme.colors
  const [view, setView] = useState(content.view)
  const [open, setOpen] = useState(content.expanded)
  const used = usedChatIcons([...every(content).values()])
  const [icon, setIcon] = useState<string | null>(content.iconFilter ?? null)
  // The last chat with the icon looked for has lost it: every chat again.
  const looked = used.find((u) => u.key === icon)
  const inProjects = new Set(content.projects.map((p) => p.id))
  const inList = new Set(content.chats.map((chat) => chat.id))
  // Under the projects the list holds the chats outside them; alone it holds every chat.
  // #1241: the pinned stand over them all, whatever project they are in.
  const listed = [...every(content).values()].filter(
    (chat) =>
      chat.pinned ||
      (inList.has(chat.id) && (view === 'recents' || !inProjects.has(chat.projectId))),
  )
  const groups = groupChats(foldRuns(listed), now)
  const found = looked
    ? [...every(content).values()]
        .filter((chat) => chat.icon && chatIconKey(chat.icon) === looked.key)
        .sort((a, b) => b.changedAt - a.changedAt)
    : null
  const tone = statusTone(install.status)
  const [runsOpen, setRunsOpen] = useState<readonly string[]>(content.runsOpen ?? [])
  const line = (chat: DrawerChat, indent = false) => (
    <ChatLine
      key={chat.id}
      chat={{
        ...chat,
        state: chat.state ?? 'done',
        end: changedWords(chat.changedAt, now, locale),
      }}
      current={chat.id === content.selectedChat}
      indent={indent}
      onPress={() => on.onSelectChat?.(chat.projectId, chat.id)}
      {...(on.onChatMore ? { onLongPress: () => on.onChatMore?.(chat.projectId, chat.id) } : {})}
    />
  )
  // #1100: an automation's runs as one row — a press opens the newest run, the chevron unfolds them.
  const runs = (runGroup: RunGroup<DrawerChat>, indent = false) => {
    const shown = runsOpen.includes(runGroup.id)
    const note = content.runNotes?.[runGroup.id]
    const newest = runGroup.runs[0]
    return (
      <View key={`runs-${runGroup.id}`}>
        <ChatLine
          chat={{
            title: runGroup.title,
            caption: [
              t('sidebar.runs', { n: runGroup.runs.length }),
              note && t(note === 'paused' ? 'sidebar.runsPaused' : 'sidebar.runsDeleted'),
            ]
              .filter(Boolean)
              .join(' · '),
            ...(runGroup.state && runGroup.state !== 'done' ? { state: runGroup.state } : {}),
            unread: unreadIn(runGroup.runs),
            backgroundTasks: runGroup.runs.reduce((n, run) => n + (run.backgroundTasks ?? 0), 0),
            end: changedWords(runGroup.changedAt, now, locale),
          }}
          current={newest?.id === content.selectedChat}
          indent={indent}
          onPress={() => newest && on.onSelectChat?.(newest.projectId, newest.id)}
          aside={
            <IconButton
              icon={shown ? 'chevronDown' : 'chevronRight'}
              label={t('sidebar.runsOf', { name: runGroup.title })}
              size="sm"
              onPress={() =>
                setRunsOpen((ids) =>
                  shown ? ids.filter((id) => id !== runGroup.id) : [...ids, runGroup.id],
                )
              }
            />
          }
        />
        {shown &&
          runGroup.runs.map((run) => (
            <ChatLine
              key={run.id}
              chat={{
                title: runWords(run.changedAt, now, locale),
                state: run.state ?? 'done',
                end: '',
              }}
              current={run.id === content.selectedChat}
              indent
              onPress={() => on.onSelectChat?.(run.projectId, run.id)}
            />
          ))}
        {shown && note !== 'deleted' && (
          <DrawerRow
            indent
            label={t('sidebar.allRuns')}
            onPress={() => on.onPage?.('automations')}
          />
        )}
      </View>
    )
  }
  const entry = (item: DrawerChat | RunGroup<DrawerChat>, indent = false) =>
    isRunGroup(item) ? runs(item, indent) : line(item, indent)
  const group = (label: string, chats: (DrawerChat | RunGroup<DrawerChat>)[]) =>
    chats.length > 0 && (
      <View key={label}>
        <Text
          variant="caption"
          tone="muted"
          style={{
            paddingHorizontal: theme.space(4),
            paddingTop: theme.space(2),
            paddingBottom: 2,
          }}
        >
          {label}
        </Text>
        {chats.map((chat) => entry(chat))}
      </View>
    )
  return (
    <>
      {/* The mark and «свернуть» stay at the top; everything under them scrolls as one. */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          paddingLeft: theme.space(4),
          paddingRight: theme.space(2),
        }}
      >
        <Pressable
          ref={headRef}
          accessibilityRole="button"
          accessibilityLabel={`Buff Code: ${t('sidebar.newSession')}`}
          onPress={on.onNewChat}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}
        >
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: c.primary,
            }}
          >
            <Icon name="brain" size={20} color={c.primaryForeground} />
          </View>
          <Text variant="label" style={{ fontSize: 18, fontWeight: '600' }}>
            Buff Code
          </Text>
        </Pressable>
        <IconButton icon="panelLeftClose" label={t('sidebar.collapse')} onPress={on.onClose} />
      </View>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          on.onRefresh ? (
            <RefreshControl
              refreshing={!!on.refreshing}
              onRefresh={on.onRefresh}
              tintColor={c.mutedForeground}
            />
          ) : undefined
        }
        contentContainerStyle={{ paddingHorizontal: theme.space(2), paddingBottom: theme.space(2) }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${install.name}, ${statusLabel(t, install.status)}${install.muted ? `, ${t('notif.mutedMark')}` : ''}. ${t('sidebar.switchPairing')}`}
          onPress={() => onSheet({ kind: 'switch' })}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space(3),
            minHeight: theme.touch,
            paddingLeft: theme.space(4),
            paddingRight: theme.space(3),
            borderRadius: theme.radius.md,
            backgroundColor: pressed ? c.muted : 'transparent',
          })}
        >
          <Icon
            name={content.surface === 'phone-web' ? 'cloud' : 'cpu'}
            color={c.mutedForeground}
          />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1}>{install.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <StatusDot tone={tone} pulse={install.status.kind === 'online'} />
              <Text
                variant="caption"
                numberOfLines={1}
                style={{ flexShrink: 1, color: toneColors(theme, tone).dot }}
              >
                {statusLabel(t, install.status)}
              </Text>
            </View>
          </View>
          <MutedMark muted={install.muted} />
          <Icon name="chevronDown" size={16} color={c.mutedForeground} />
        </Pressable>
        <View style={{ height: 1, backgroundColor: c.border, marginVertical: theme.space(1) }} />
        {sidebarItems(content.surface).map((item) => (
          <DrawerRow
            key={item}
            icon={ICONS[item]}
            label={t(ITEM_KEY[item])}
            active={item === content.page && !content.selectedChat}
            onPress={() =>
              item === 'newChat'
                ? on.onNewChat?.()
                : item === 'search'
                  ? on.onSearch?.()
                  : on.onPage?.(item)
            }
          />
        ))}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space(2),
            paddingHorizontal: theme.space(3),
            paddingVertical: theme.space(2),
          }}
        >
          <View style={{ flex: 1 }}>
            <Segmented
              value={view}
              onChange={(id) => {
                const next = id as ChatsView
                setView(next)
                on.onView?.(next)
              }}
              options={[
                { id: 'projects', label: t('buffcode.projects') },
                { id: 'recents', label: t('sidebar.recents') },
              ]}
            />
          </View>
          {used.length > 0 && (
            <ChatIconFilterButton
              {...(looked ? { icon: looked.icon } : {})}
              onPress={() =>
                onSheet({ kind: 'icons', used, value: looked?.key ?? null, onChange: setIcon })
              }
            />
          )}
        </View>
        {found && group(`${iconWords('found')} · ${found.length}`, found)}
        {!found && groups.pinned.length > 0 && (
          <View>
            <Heading>{t('sidebar.pinned')}</Heading>
            {groups.pinned.map((chat) => entry(chat))}
          </View>
        )}
        {!found && sidebarLists(view).includes('projects') && (
          <View>
            <Heading
              {...(on.onNewProject
                ? {
                    action: (
                      <IconButton
                        icon="plus"
                        label={t('sidebar.newProject')}
                        size="sm"
                        onPress={on.onNewProject}
                      />
                    ),
                  }
                : {})}
            >
              {t('buffcode.projects')}
            </Heading>
            {content.projects.length === 0 && <Note>{t('sidebar.noProjects')}</Note>}
            {content.projects.map((project) => {
              const shown = project.id === open
              return (
                <View key={project.id}>
                  <DrawerRow
                    icon={shown ? 'folderOpen' : 'folder'}
                    label={project.name}
                    expanded={shown}
                    {...(project.mute?.scope === 'project'
                      ? {
                          said: `${project.name}, ${t('notif.mutedMark')}`,
                          trailing: <MutedMark muted />,
                        }
                      : {})}
                    // One press opens the project's chats, the next one folds them.
                    onPress={() => setOpen(shown ? undefined : project.id)}
                    // #1068: the folder is the state (closed or open) — no chevron beside it; the
                    // two buttons stand close, each still a finger wide to press.
                    aside={
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <IconButton
                          icon="plus"
                          label={`${t('sidebar.newInProject')}: ${project.name}`}
                          size="sm"
                          onPress={() => on.onNewInProject?.(project.id)}
                        />
                        <View style={{ marginLeft: -theme.space(2) }}>
                          <IconButton
                            icon="ellipsis"
                            label={`${t('sidebar.projectActions')}: ${project.name}`}
                            size="sm"
                            onPress={() => onSheet({ kind: 'project', project })}
                          />
                        </View>
                      </View>
                    }
                  />
                  {shown &&
                    foldRuns(project.chats.filter((chat) => !chat.pinned))
                      .sort((a, b) => b.changedAt - a.changedAt)
                      .map((chat) => entry(chat, true))}
                  {shown && project.chats.length === 0 && (
                    <Note>{t(project.loading ? 'sidebar.loading' : 'sidebar.noSessions')}</Note>
                  )}
                  {shown && (project.total ?? 0) > project.chats.length && (
                    <DrawerRow
                      indent
                      label={t('sidebar.projectSessions', { n: project.total ?? 0 })}
                      onPress={() => on.onProjectDetails?.(project.id)}
                    />
                  )}
                </View>
              )
            })}
          </View>
        )}
        {!found && (
          <>
            <Heading>{t('sidebar.chats')}</Heading>
            {!!content.scheduled?.length && (
              <View>
                <Text
                  variant="caption"
                  tone="muted"
                  style={{
                    paddingHorizontal: theme.space(4),
                    paddingTop: theme.space(2),
                    paddingBottom: 2,
                  }}
                >
                  {t('sidebar.scheduled')}
                </Text>
                {content.scheduled.map((task) => (
                  <ChatLine
                    key={task.id}
                    chat={{
                      title: task.title,
                      caption: task.when,
                      end: '',
                      ...(task.state && task.state !== 'done' ? { state: task.state } : {}),
                    }}
                    onPress={() =>
                      task.chat
                        ? on.onSelectChat?.(task.chat.projectId, task.chat.id)
                        : on.onPage?.('automations')
                    }
                  />
                ))}
              </View>
            )}
            {groups.days.map((day) => group(t(DAY_KEY[day.day]), day.chats))}
            {listed.length === 0 && !content.scheduled?.length && (
              <Note>{t('sidebar.noSessions')}</Note>
            )}
            {content.moreChats && on.onMoreChats && (
              <DrawerRow label={t('sidebar.moreChats')} onPress={on.onMoreChats} />
            )}
          </>
        )}
      </ScrollView>
      {/* The account's plate stays at the foot (the cloud); a press opens the settings. */}
      {hasAccountPlate(content.surface) && content.account && (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: c.border,
            paddingHorizontal: theme.space(2),
            paddingVertical: theme.space(2),
          }}
        >
          {content.account.usage && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable
                disabled={!on.onUsage}
                {...(on.onUsage
                  ? {
                      accessibilityRole: 'button' as const,
                      accessibilityLabel: t('sidebar.usage', {
                        label: content.account.usage.label,
                        figure: content.account.usage.figure,
                      }),
                      onPress: on.onUsage,
                    }
                  : {})}
                style={({ pressed }) => ({
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.space(3),
                  paddingHorizontal: theme.space(4),
                  minHeight: on.onUsage ? theme.touch : 32,
                  borderRadius: theme.radius.md,
                  backgroundColor: pressed ? c.muted : 'transparent',
                })}
              >
                <Text variant="caption" tone="muted">
                  {content.account.usage.label}
                </Text>
                <View style={{ flex: 1, height: 4, borderRadius: 4, backgroundColor: c.muted2 }}>
                  <View
                    style={{
                      width: `${Math.round(Math.min(1, Math.max(0, content.account.usage.value)) * 100)}%`,
                      height: 4,
                      borderRadius: 4,
                      backgroundColor:
                        content.account.usage.tone === 'crit'
                          ? c.destructive
                          : content.account.usage.tone === 'warn'
                            ? c.warning
                            : c.primary,
                    }}
                  />
                </View>
                <Text variant="caption" tone="muted">
                  {content.account.usage.figure}
                </Text>
              </Pressable>
              {content.account.invite && on.onInvite && (
                <IconButton
                  icon="gift"
                  label={`${t('sidebar.invite')}: ${content.account.invite.label}`}
                  onPress={on.onInvite}
                />
              )}
            </View>
          )}
          {!content.account.usage && content.account.invite && on.onInvite && (
            <DrawerRow
              icon="gift"
              label={t('sidebar.invite')}
              onPress={on.onInvite}
              trailing={<Badge tone="info">{content.account.invite.badge}</Badge>}
            />
          )}
          <DrawerRow
            icon="circleUser"
            label={content.account.name}
            onPress={on.onAccount}
            trailing={<Icon name="settings" size={18} color={c.mutedForeground} />}
          />
        </View>
      )}
    </>
  )
}
