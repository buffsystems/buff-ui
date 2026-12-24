/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
import { EmptyState } from '../../Feedback.tsx'
import { Input } from '../../Field.tsx'
import { ChatIconMark } from '../../ChatIcon.tsx'
import { ChatIconFilterButton, ChatIconFilterSheet } from '../../ChatIconSheets.tsx'
import { Icon } from '../../Icon.tsx'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { ConfirmSheet, Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import { chatIconKey, usedChatIcons } from '../../../shared/sidebar/chat-icon.ts'
import { chatIconWords } from '../../../shared/sidebar/chat-icon-words.ts'
import { improveWords } from '../../../shared/improve-words.ts'
import { SessionMark } from '../sidebar-parts.tsx'
import { SearchHits, searchShows, type RecentHit, type TextSearch } from './search-hits.tsx'
import type { BcProject, BcSession } from './model.ts'
import { ArchivedSessions } from './archive.tsx'
import { IconFound } from './icon-found.tsx'
import { BackgroundCount } from './background-tasks.tsx'
import { UnreadMark, unreadIn } from './unread-mark.tsx'
import { MutedMark, NoticesRow, type MuteView } from '../notifications/mute.tsx'
import { ProjectAbout } from './project-about.tsx'
import { foldRunsInPlace, type RunsInPlace } from '../../../shared/sidebar/menu.ts'
import '../../strings/runs.ts'
import '../../strings/sidebar.ts'
import {
  Eyebrow,
  Gutter,
  isLive,
  MachineShell,
  ORIGIN_ICON,
  originLabel,
  skeletonRows,
} from './shell.tsx'

const GROUPS: BcSession['group'][] = ['today', 'yesterday', 'older']
const GROUP_KEY: Record<BcSession['group'], string> = {
  today: 'common.today',
  yesterday: 'common.yesterday',
  older: 'buffcode.older',
}

type State = Pick<BcSession, 'running' | 'background' | 'attention'>

/**
 * «ждёт вашего ответа» (#1232) comes first: the turn stands until the person answers. Else
 * «работает», or «ждёт фоновую задачу» (#1215): the turn is over, the chat will go on by itself.
 */
const stateWord = (t: ReturnType<typeof useT>, { attention, running, background }: State) => {
  if (attention) return t('buffcode.waitsYou')
  if (running) return t('buffcode.running')
  return background ? t('buffcode.waitsBackground') : undefined
}

/** What a screen reader says of a row: the number on its icon is not read by itself. */
const rowLabel = (t: ReturnType<typeof useT>, title: string, unread = 0) =>
  unread > 0 ? `${title}, ${t('sidebar.unread', { n: unread })}` : title

/** The mark beside the word: the same as in the drawers. */
const StateMark = ({ state }: { state: State }) => (
  <SessionMark session={{ ...state, attention: !!state.attention }} />
)

/** One session: its title, where it was started, when; running and waiting marks. */
export function SessionRow({
  session,
  onPress,
  onMore,
}: {
  session: BcSession
  onPress?: () => void
  onMore?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  // Where a chat was started is worth a word only when it was the computer — its window or its
  // console; «с устройства» under every row of a cloud machine says nothing (IA-12).
  // A chat brought over from another service (#973) says where from instead.
  const onComputer =
    !session.imported && (session.origin === 'window' || session.origin === 'console')
  return (
    <Row
      leading={
        <UnreadMark count={session.unread}>
          {session.icon ? (
            <ChatIconMark icon={session.icon} />
          ) : (
            <Icon
              name={
                session.imported
                  ? 'archive'
                  : onComputer
                    ? ORIGIN_ICON[session.origin as 'window' | 'console']
                    : 'messageSquare'
              }
              size={20}
              color={theme.colors.mutedForeground}
            />
          )}
        </UnreadMark>
      }
      title={session.title}
      label={[rowLabel(t, session.title, session.unread), session.muted && t('notif.mutedMark')]
        .filter(Boolean)
        .join(', ')}
      subtitle={[
        session.project,
        session.imported
          ? t('buffcode.importedFrom', { source: session.imported })
          : onComputer && originLabel(t, session.origin),
        session.when,
        stateWord(t, session),
      ]
        .filter(Boolean)
        .join(' · ')}
      trailing={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <MutedMark muted={session.muted} />
          <BackgroundCount count={session.backgroundTasks ?? 0} />
          <StateMark state={session} />
        </View>
      }
      actions={
        onMore && <IconButton icon="ellipsis" label={t('common.more')} onPress={onMore} size="sm" />
      }
      onPress={onPress}
      lines={2}
    />
  )
}

/**
 * #1100: an automation's runs as one row of a project's chats — a press opens the newest run, the
 * chevron unfolds the runs under it.
 */
function RunsRows({
  group,
  onOpen,
  onMore,
}: {
  group: RunsInPlace<BcSession>
  onOpen?: (id: string) => void
  onMore?: (id: string) => void
}) {
  const t = useT()
  const theme = useTheme()
  const [open, setOpen] = useState(false)
  const newest = group.runs[0]
  if (!newest) return null
  const unread = unreadIn(group.runs)
  // A run that waits for the person is not always the newest one: the folded row says it for them all.
  const state = { ...newest, attention: group.runs.filter((run) => run.attention).length }
  return (
    <>
      <Row
        leading={
          <UnreadMark count={unread}>
            <Icon name="calendarClock" size={20} color={theme.colors.mutedForeground} />
          </UnreadMark>
        }
        title={group.title}
        label={rowLabel(t, group.title, unread)}
        subtitle={[
          t('runs.count', { n: group.runs.length }),
          newest.when,
          newest.runNote && t(newest.runNote === 'paused' ? 'runs.paused' : 'runs.deleted'),
          stateWord(t, state),
        ]
          .filter(Boolean)
          .join(' · ')}
        trailing={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <BackgroundCount
              count={group.runs.reduce((n, run) => n + (run.backgroundTasks ?? 0), 0)}
            />
            <StateMark state={state} />
          </View>
        }
        actions={
          <IconButton
            icon={open ? 'chevronDown' : 'chevronRight'}
            label={t('runs.of', { name: group.title })}
            onPress={() => setOpen(!open)}
            size="sm"
          />
        }
        onPress={() => onOpen?.(newest.id)}
        lines={2}
      />
      {open &&
        group.runs.map((run) => (
          <View key={run.id} style={{ paddingLeft: theme.space(6) }}>
            <SessionRow
              session={{ ...run, title: run.when, when: '', origin: 'phone' }}
              onPress={() => onOpen?.(run.id)}
              onMore={onMore ? () => onMore(run.id) : undefined}
            />
          </View>
        ))}
    </>
  )
}

/**
 * Sessions under day captions. `lead` (#938) — where the list spans projects: the ones that wait
 * for the person, then the running ones go first, each under its own caption.
 */
export function SessionGroups({
  sessions,
  lead = false,
  onOpen,
  onMore,
}: {
  sessions: BcSession[]
  lead?: boolean
  onOpen?: (id: string) => void
  onMore?: (id: string) => void
}) {
  const t = useT()
  const theme = useTheme()
  // #1241: the pinned stand over everything, in the order they were pinned.
  const pinned = sessions.filter((s) => s.pinned)
  const free = sessions.filter((s) => !s.pinned)
  const waiting = lead ? free.filter((s) => s.attention) : []
  const running = lead ? free.filter((s) => s.running && !s.attention) : []
  // #1100: an automation's runs are one row, in the day of its newest run.
  const rest = foldRunsInPlace(lead ? free.filter((s) => !s.running && !s.attention) : free)
  const dayOf = (item: (typeof rest)[number]) => ('runs' in item ? item.runs[0]?.group : item.group)
  const blocks = [
    { key: 'pinned', title: t('sidebar.pinned'), items: pinned },
    { key: 'waiting', title: t('buffcode.groupWaiting'), items: foldRunsInPlace(waiting) },
    { key: 'running', title: t('buffcode.groupRunning'), items: foldRunsInPlace(running) },
    ...GROUPS.map((group) => ({
      key: group,
      title: t(GROUP_KEY[group]),
      items: rest.filter((item) => dayOf(item) === group),
    })),
  ]
  return (
    <>
      {blocks.map(({ key, title, items }) =>
        items.length === 0 ? null : (
          <Gutter key={key} gap={theme.space(2)}>
            <Eyebrow>{title}</Eyebrow>
            <RowGroup>
              {items.map((item) =>
                'runs' in item ? (
                  <RunsRows key={`runs-${item.id}`} group={item} onOpen={onOpen} onMore={onMore} />
                ) : (
                  <SessionRow
                    key={item.id}
                    session={item}
                    onPress={() => onOpen?.(item.id)}
                    onMore={onMore ? () => onMore(item.id) : undefined}
                  />
                ),
              )}
            </RowGroup>
          </Gutter>
        ),
      )}
    </>
  )
}

/** The sessions of one project: existing ones continue (from any client), a new one starts. */
export function SessionsScreen({
  install,
  status,
  project,
  sessions: listed,
  marked = [],
  archived = [],
  loading = false,
  query = '',
  onBack,
  onMenu,
  onOpen,
  onMore,
  onNew,
  setup = false,
  onQuery,
  search,
  onOpenHit,
  onProjectMemory,
  onProjectFiles,
  onDetails,
  instructions,
  onInstructions,
  onProjectMore,
  onRepair,
  refreshing,
  onRefresh,
}: {
  install: Install
  status: InstallStatus
  /** The project whose sessions these are; none in the Setup place. */
  project?: BcProject
  sessions: BcSession[]
  /** The project's chats with an icon of their own (#1257), whatever `query` is: what the filter
   * beside the search looks through. */
  marked?: BcSession[]
  /** The project's chats put into the archive (#1219): a folded part under the list. */
  archived?: BcSession[]
  loading?: boolean
  query?: string
  onBack?: () => void
  /** The drawer — where there is no way back: the Setup place is a place of the machine. */
  onMenu?: () => void
  onOpen?: (id: string) => void
  onMore?: (id: string) => void
  onNew?: () => void
  /**
   * The machine's Setup place (#765, #891): the setup sessions of all its projects — there the agent
   * connects itself to what the user needs; «+» starts a new one.
   */
  setup?: boolean
  onQuery?: (text: string) => void
  /** The search in this project's chats' text; absent — titles only. */
  search?: TextSearch
  onOpenHit?: (hit: RecentHit) => void
  /**
   * The project's own places (#972: PR-03) — what its chats share: the memory and instructions
   * they are given, the files they have made. With either, the page is the project's home, not
   * only a list of its chats.
   */
  onProjectMemory?: () => void
  onProjectFiles?: () => void
  /** #1008: «Изменить сведения» — from the card of what the project is about, under the title. */
  onDetails?: () => void
  /** The project's instructions for the agent; absent — not known (yet): no row for them. */
  instructions?: string
  onInstructions?: () => void
  /** The project's «…» (#1008) in the top bar: details, instructions, memory, delete. */
  onProjectMore?: () => void
  onRepair?: () => void
  /** Pull to refresh (#1220): `refreshing` — while the person's own pull is being answered. */
  refreshing?: boolean
  onRefresh?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  const [icon, setIcon] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const used = usedChatIcons(marked)
  // The last chat with the icon looked for has lost it: every chat again.
  const looked = used.find((u) => u.key === icon)
  const wanted = query.trim().toLowerCase()
  const found = marked.filter((s) => s.icon && chatIconKey(s.icon) === looked?.key)
  const sessions = looked ? found.filter((s) => s.title.toLowerCase().includes(wanted)) : listed
  // With an icon looked for, the chats' text is searched among its chats alone.
  const textSearch =
    search && looked
      ? { ...search, hits: search.hits.filter((h) => found.some((s) => s.id === h.session)) }
      : search
  const empty = !loading && sessions.length === 0
  // The search looks through the list; the archive stands under it, not among the found.
  const shelf =
    archived.length > 0 && !loading && !query && !looked ? (
      <ArchivedSessions sessions={archived} onOpen={onOpen} onMore={live ? onMore : undefined} />
    ) : null
  const newLabel = t(setup ? 'buffcode.newSetup' : 'buffcode.newSession')
  const about =
    !setup && (onDetails || (onInstructions && instructions !== undefined)) ? (
      <ProjectAbout
        {...(project?.description ? { description: project.description } : {})}
        {...(instructions !== undefined ? { instructions } : {})}
        disabled={!live}
        {...(onDetails ? { onDetails } : {})}
        {...(onInstructions ? { onInstructions } : {})}
      />
    ) : null
  const places =
    onProjectMemory || onProjectFiles ? (
      <Gutter gap={theme.space(2)}>
        <Eyebrow>{t('buffcode.projectShared')}</Eyebrow>
        <RowGroup>
          {onProjectMemory && (
            <Row
              icon="star"
              title={t('buffcode.projectMemoryRow')}
              subtitle={t('buffcode.projectMemoryHint')}
              lines={2}
              chevron
              onPress={onProjectMemory}
            />
          )}
          {onProjectFiles && (
            <Row
              icon="folder"
              title={t('buffcode.projectFiles')}
              subtitle={t('buffcode.projectFilesHint')}
              lines={2}
              chevron
              onPress={onProjectFiles}
            />
          )}
        </RowGroup>
      </Gutter>
    ) : null
  return (
    <>
      <MachineShell
        install={install}
        status={status}
        title={setup ? t('buffcode.setupGroup') : (project?.name ?? '')}
        subtitle={
          !setup && project?.branch ? `⎇ ${project.branch} · ${install.name}` : install.name
        }
        onBack={onBack}
        onMenu={onMenu}
        onRepair={onRepair}
        scroll={!empty || !!shelf || !!onRefresh}
        fill={empty && !shelf}
        refreshing={refreshing}
        onRefresh={onRefresh}
        actions={
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {onProjectMore && !setup && (
              <IconButton
                icon="ellipsis"
                label={t('common.more')}
                onPress={onProjectMore}
                disabled={!live}
              />
            )}
            <IconButton icon="plus" label={newLabel} onPress={onNew} disabled={!live} />
          </View>
        }
      >
        {empty && !query && !places && !about && !shelf ? (
          <EmptyState
            icon={setup ? 'plug' : 'messageSquare'}
            title={t(setup ? 'buffcode.setupHint' : 'buffcode.noSessions')}
            text={t(
              setup
                ? 'buffcode.setupEmpty'
                : install.cloud
                  ? 'buffcode.noSessionsCloudText'
                  : 'buffcode.noSessionsText',
            )}
            action={live ? { label: newLabel, icon: 'plus', onPress: onNew } : undefined}
          />
        ) : (
          // Not scrolled while empty: the column takes the screen, so the empty state below the
          // project's head has room to centre in (on a phone it collapsed otherwise).
          <View
            style={{
              paddingTop: theme.space(3),
              gap: theme.space(3),
              flex: empty && !shelf ? 1 : undefined,
            }}
          >
            {about}
            {places}
            {/* Nothing to search in a project with no chat yet. */}
            {(!empty || query || loading) && (
              <Gutter gap={theme.space(3)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}>
                  <View style={{ flex: 1 }}>
                    <Input
                      icon="search"
                      placeholder={t('buffcode.searchSessions')}
                      value={query}
                      onChangeText={onQuery}
                    />
                  </View>
                  {used.length > 0 && (
                    <ChatIconFilterButton
                      {...(looked ? { icon: looked.icon } : {})}
                      onPress={() => setPicking(true)}
                    />
                  )}
                </View>
                {/* #1073: a project's new chat right under the search, in the accent — «+» in the
                  corner is easy to miss on a phone. */}
                {onNew && !setup && (
                  <Button
                    variant="primary"
                    block
                    leadingIcon="plus"
                    onPress={onNew}
                    disabled={!live}
                  >
                    {newLabel}
                  </Button>
                )}
              </Gutter>
            )}
            {loading ? (
              skeletonRows(theme, 5)
            ) : empty && !query ? (
              <EmptyState
                icon="messageSquare"
                title={t('buffcode.noSessions')}
                text={t(install.cloud ? 'buffcode.noSessionsCloudText' : 'buffcode.noSessionsText')}
                action={live ? { label: newLabel, icon: 'plus', onPress: onNew } : undefined}
              />
            ) : empty && !searchShows(textSearch) ? (
              <Text tone="muted" align="center" style={{ padding: theme.space(6) }}>
                {t('buffcode.noResults')}
              </Text>
            ) : (
              <>
                {looked && !empty && (
                  <IconFound
                    sessions={sessions}
                    onOpen={(_project, id) => onOpen?.(id)}
                    {...(live && onMore ? { onMore: (_project, id) => onMore(id) } : {})}
                  />
                )}
                {!looked && !empty && (
                  <SessionGroups
                    sessions={sessions}
                    onOpen={onOpen}
                    onMore={live ? onMore : undefined}
                  />
                )}
                {/* The same search as on the machine's main list (C1-22): the chats' text too. */}
                {textSearch && (
                  <SearchHits search={textSearch} {...(onOpenHit ? { onOpen: onOpenHit } : {})} />
                )}
              </>
            )}
            {shelf}
          </View>
        )}
      </MachineShell>
      {picking && (
        <ChatIconFilterSheet
          used={used}
          value={looked?.key ?? null}
          onChange={(key) => {
            setPicking(false)
            setIcon(key)
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  )
}

/**
 * The «…» of a session row: rename, move, export, archive — each offered only where the host can do
 * it. A chat in the archive (#1219) is restored or deleted instead.
 */
export function SessionActionsSheet({
  session,
  onRename,
  onPin,
  onIcon,
  onMove,
  onExport,
  onImprove,
  mute = null,
  onNotices,
  onArchive,
  onRestore,
  onDelete,
  onClose,
}: {
  session: BcSession
  onRename?: () => void
  /** «Закрепить» or «Открепить» (#1241), by what the chat is. */
  onPin?: () => void
  /** The choice of the chat's own icon (#1241). */
  onIcon?: () => void
  /** Into a project — a new one too (#999: «Сделать проектом» for a chat outside projects). */
  onMove?: () => void
  onExport?: () => void
  /** Hand the chat over to train our model (#1237). */
  onImprove?: () => void
  /** What silences the chat's notifications on this phone (#1243); null — they are on. */
  mute?: MuteView | null
  onNotices?: () => void
  onArchive?: () => void
  onRestore?: () => void
  onDelete?: () => void
  onClose?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  return (
    <Sheet title={session.title} onClose={onClose}>
      <RowGroup>
        {onRename && <Row icon="pencil" title={t('common.rename')} onPress={onRename} />}
        {onPin && (
          <Row
            icon={session.pinned ? 'pinOff' : 'pin'}
            title={t(session.pinned ? 'sidebar.unpin' : 'sidebar.pin')}
            onPress={onPin}
          />
        )}
        {onIcon && (
          <Row icon="smilePlus" title={chatIconWords(locale)('change')} onPress={onIcon} />
        )}
        {onMove && <Row icon="folderGit" title={t('buffcode.moveToProject')} onPress={onMove} />}
        {onExport && <Row icon="download" title={t('buffcode.actExport')} onPress={onExport} />}
        {onImprove && (
          <Row icon="sparkles" title={improveWords(locale)('action')} onPress={onImprove} />
        )}
        {onNotices && <NoticesRow target="chat" mute={mute} onPress={onNotices} />}
        {onArchive && <Row icon="archive" title={t('buffcode.toArchive')} onPress={onArchive} />}
        {onRestore && <Row icon="undo" title={t('buffcode.fromArchive')} onPress={onRestore} />}
        {onDelete && <Row icon="trash" title={t('common.delete')} onPress={onDelete} destructive />}
      </RowGroup>
    </Sheet>
  )
}

/** «Delete the session?» — it is deleted on the computer, not only hidden on the phone. */
export function DeleteSessionSheet({
  session,
  onConfirm,
  onClose,
}: {
  session: BcSession
  onConfirm?: () => void
  onClose?: () => void
}) {
  const t = useT()
  return (
    <ConfirmSheet
      title={t('buffcode.deleteSession')}
      text={t('buffcode.deleteSessionText', { name: session.title })}
      confirmLabel={t('common.delete')}
      destructive
      onConfirm={onConfirm}
      onClose={onClose}
    />
  )
}
