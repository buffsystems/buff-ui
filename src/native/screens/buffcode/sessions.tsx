/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Badge, StatusDot } from '../../Badge.tsx'
import { IconButton } from '../../Button.tsx'
import { EmptyState } from '../../Feedback.tsx'
import { Input } from '../../Field.tsx'
import { Icon } from '../../Icon.tsx'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { ConfirmSheet, Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { SearchHits, searchShows, type RecentHit, type TextSearch } from './search-hits.tsx'
import type { BcProject, BcSession } from './model.ts'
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
  const onComputer = session.origin === 'window' || session.origin === 'console'
  return (
    <Row
      leading={
        <Icon
          name={onComputer ? ORIGIN_ICON[session.origin] : 'messageSquare'}
          size={20}
          color={theme.colors.mutedForeground}
        />
      }
      title={session.title}
      subtitle={[
        session.project,
        onComputer && originLabel(t, session.origin),
        session.when,
        session.running && t('buffcode.running'),
      ]
        .filter(Boolean)
        .join(' · ')}
      trailing={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {session.attention ? <Badge tone="crit">{session.attention}</Badge> : null}
          {session.running && <StatusDot tone="info" pulse />}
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
  const waiting = lead ? sessions.filter((s) => s.attention) : []
  const running = lead ? sessions.filter((s) => s.running && !s.attention) : []
  const rest = lead ? sessions.filter((s) => !s.running && !s.attention) : sessions
  const blocks = [
    { key: 'waiting', title: t('buffcode.groupWaiting'), items: waiting },
    { key: 'running', title: t('buffcode.groupRunning'), items: running },
    ...GROUPS.map((group) => ({
      key: group,
      title: t(GROUP_KEY[group]),
      items: rest.filter((s) => s.group === group),
    })),
  ]
  return (
    <>
      {blocks.map(({ key, title, items }) =>
        items.length === 0 ? null : (
          <Gutter key={key} gap={theme.space(2)}>
            <Eyebrow>{title}</Eyebrow>
            <RowGroup>
              {items.map((session) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  onPress={() => onOpen?.(session.id)}
                  onMore={onMore ? () => onMore(session.id) : undefined}
                />
              ))}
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
  sessions,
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
  onRepair,
}: {
  install: Install
  status: InstallStatus
  /** The project whose sessions these are; none in the Setup place. */
  project?: BcProject
  sessions: BcSession[]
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
  onRepair?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  const empty = !loading && sessions.length === 0
  const newLabel = t(setup ? 'buffcode.newSetup' : 'buffcode.newSession')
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
    <MachineShell
      install={install}
      status={status}
      title={setup ? t('buffcode.setupGroup') : (project?.name ?? '')}
      subtitle={!setup && project?.branch ? `⎇ ${project.branch} · ${install.name}` : install.name}
      onBack={onBack}
      onMenu={onMenu}
      onRepair={onRepair}
      scroll={!empty}
      actions={<IconButton icon="plus" label={newLabel} onPress={onNew} disabled={!live} />}
    >
      {empty && !query && !places ? (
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
        <View style={{ paddingTop: theme.space(3), gap: theme.space(3) }}>
          {places}
          <Gutter>
            <Input
              icon="search"
              placeholder={t('buffcode.searchSessions')}
              value={query}
              onChangeText={onQuery}
            />
          </Gutter>
          {loading ? (
            skeletonRows(theme, 5)
          ) : empty && !searchShows(search) ? (
            <Text tone="muted" align="center" style={{ padding: theme.space(6) }}>
              {t('buffcode.noResults')}
            </Text>
          ) : (
            <>
              {!empty && (
                <SessionGroups
                  sessions={sessions}
                  onOpen={onOpen}
                  onMore={live ? onMore : undefined}
                />
              )}
              {/* The same search as on the machine's main list (C1-22): the chats' text too. */}
              {search && (
                <SearchHits search={search} {...(onOpenHit ? { onOpen: onOpenHit } : {})} />
              )}
            </>
          )}
        </View>
      )}
    </MachineShell>
  )
}

/** The «…» of a session row: rename, export, delete — each offered only where the host can do it. */
export function SessionActionsSheet({
  session,
  onRename,
  onMove,
  onExport,
  onDelete,
  onClose,
}: {
  session: BcSession
  onRename?: () => void
  /** Into a project — a new one too (#999: «Сделать проектом» for a chat outside projects). */
  onMove?: () => void
  onExport?: () => void
  onDelete?: () => void
  onClose?: () => void
}) {
  const t = useT()
  return (
    <Sheet title={session.title} onClose={onClose}>
      <RowGroup>
        {onRename && <Row icon="pencil" title={t('common.rename')} onPress={onRename} />}
        {onMove && <Row icon="folderGit" title={t('buffcode.moveToProject')} onPress={onMove} />}
        {onExport && <Row icon="download" title={t('buffcode.actExport')} onPress={onExport} />}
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
