/** @jsxRuntime automatic */
import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { Avatar, avatarColorOf } from '../../Avatar.tsx'
import { Badge } from '../../Badge.tsx'
import { Button, IconButton } from '../../Button.tsx'
import { ChatIconFilterButton, ChatIconFilterSheet } from '../../ChatIconSheets.tsx'
import { SectionHeader } from '../../Card.tsx'
import { EmptyState } from '../../Feedback.tsx'
import { Segmented } from '../../Field.tsx'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup } from '../../Row.tsx'
import '../../strings/project.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { chatIconKey, usedChatIcons } from '../../../shared/sidebar/chat-icon.ts'
import { IconFound } from './icon-found.tsx'
import type { BcProject, BcSession, ProjectsView, StarterOffer } from './model.ts'
import { ProjectSortButton, ProjectSortSheet, type ProjectSort } from './project-sort.tsx'
import { Recents } from './recents.tsx'
import type { RecentHit, TextSearch } from './search-hits.tsx'
import { Gutter, isLive, MachineShell, skeletonRows } from './shell.tsx'
import { MutedMark } from '../notifications/mute.tsx'

/** One project the service knows: what it is about, its branch and how many sessions it has. */
export function ProjectRow({
  project,
  disabled = false,
  onPress,
  onMore,
}: {
  project: BcProject
  disabled?: boolean
  onPress?: () => void
  /** The project's «…»: rename, delete — where the machine's projects are the person's to manage. */
  onMore?: () => void
}) {
  const t = useT()
  const branch = project.branch ? `⎇ ${project.branch} · ` : ''
  const meta = `${branch}${t('buffcode.sessionsCount', { n: project.sessions })}${project.lastActive ? ` · ${project.lastActive}` : ''}`
  const color = avatarColorOf(project.color)
  // #1008: what the project is about, one line under its name; the counts go under it.
  const about = project.description?.trim()
  return (
    <Row
      leading={<Avatar name={project.name} icon="folderGit" {...(color ? { color } : {})} />}
      title={project.name}
      {...(about ? { subtitle: about, subtitleLines: 1, footnote: meta } : { subtitle: meta })}
      {...(project.muted ? { label: `${project.name}, ${t('notif.mutedMark')}` } : {})}
      trailing={
        project.muted || !project.lastActive ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <MutedMark muted={project.muted} />
            {!project.lastActive && <Badge tone="neutral">{t('common.empty')}</Badge>}
          </View>
        ) : undefined
      }
      chevron={!onMore}
      {...(onMore
        ? {
            actions: (
              <IconButton icon="ellipsis" label={t('common.more')} onPress={onMore} size="sm" />
            ),
          }
        : {})}
      onPress={onPress}
      disabled={disabled}
    />
  )
}

export type { ProjectSort }

export type { ProjectsView }

/**
 * The main screen of a Buff Code machine. With `onView` (#938) it has two views: «Recent» — the
 * sessions of all the projects in one list with a search, the ones that wait for the person and
 * the running ones first, — and «Projects», in the order the person picked. Without it — the
 * projects alone, as the service reports them.
 */
export function ProjectsScreen({
  install,
  status,
  projects,
  loading = false,
  view: asked = 'projects',
  onView,
  sort = 'recent',
  onSort,
  recents = [],
  marked = [],
  archived = [],
  recentsLoading = false,
  query = '',
  onQuery,
  onSearch,
  onOpen,
  onOpenSession,
  onMoreRecents,
  onSessionMore,
  onNewProject,
  onProjectMore,
  search,
  onOpenHit,
  onStart,
  starters,
  onNewSession,
  onMenu,
  onRepair,
  refreshing,
  onRefresh,
  notice,
}: {
  install: Install
  status: InstallStatus
  /** A quiet card over the lists: the chats coming over from Claude Code and Codex (#1138). */
  notice?: ReactNode
  /** The projects, already in the picked order. */
  projects: BcProject[]
  loading?: boolean
  view?: ProjectsView
  onView?: (view: ProjectsView) => void
  sort?: ProjectSort
  onSort?: (sort: ProjectSort) => void
  /** The recent sessions that match the search, the latest first; each names its project. */
  recents?: BcSession[]
  /** Every chat with an icon of its own (#1241), not only those `recents` holds: what the filter
   * beside the switch looks through. */
  marked?: BcSession[]
  /** The chats of all the projects in the archive (#1219), under the recent ones. */
  archived?: BcSession[]
  recentsLoading?: boolean
  query?: string
  onQuery?: (text: string) => void
  /** The «Recent» view's field opens the chat search (#1032). */
  onSearch?: () => void
  onOpen?: (id: string) => void
  onOpenSession?: (projectId: string, id: string) => void
  /** The «…» of a recent session's row: rename, archive (IA-10, #1219). */
  onSessionMore?: (projectId: string, id: string) => void
  /** What the search found in the chats' text (IA-11). */
  search?: TextSearch
  /** A new chat begun with this text, from the first screen of an account with no chat. */
  onStart?: (text: string) => void
  /** The host's starter offers for that first screen (#993); none — the built-in starters; null —
   * not known yet. */
  starters?: StarterOffer[] | null
  onOpenHit?: (hit: RecentHit) => void
  /** «Новый проект» under the list: a cloud machine's projects are made from the phone. */
  onNewProject?: () => void
  /** The «…» of a project's row. */
  onProjectMore?: (id: string) => void
  /** More recent sessions match than `recents` holds: «Show more» asks for the next ones. */
  onMoreRecents?: () => void
  onNewSession?: () => void
  onMenu?: () => void
  onRepair?: () => void
  /** Pull to refresh (#1220): `refreshing` — while the person's own pull is being answered. */
  refreshing?: boolean
  onRefresh?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const [sorting, setSorting] = useState(false)
  const [icon, setIcon] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const used = usedChatIcons(marked)
  // The last chat with the icon looked for has lost it: every chat again.
  const looked = used.find((u) => u.key === icon)
  const live = isLive(status)
  // A machine on a computer with no project has nothing to show. A cloud machine's chats need no
  // project (PR-02): with none made yet its chats and the way to a new one are all still there.
  const empty = !loading && projects.length === 0 && !install.cloud
  // A cloud account with nothing yet — no project, no chat (FL-09): the screen is where a chat
  // starts, with no «Recent / Projects» switch over two empty lists.
  const first =
    !!install.cloud &&
    !!onStart &&
    !loading &&
    !recentsLoading &&
    projects.length === 0 &&
    recents.length === 0 &&
    archived.length === 0 &&
    !query
  const view = first ? 'recent' : onView ? asked : 'projects'
  // #1008: a cloud machine still starting — its projects show as soon as it answers, and a new
  // one is filled in meanwhile (the sheet waits for the machine to make it).
  const starting = !!install.cloud && !live
  const canMake = live || starting
  return (
    <>
      <MachineShell
        install={install}
        status={status}
        title={t(
          first ? 'buffcode.sessions' : view === 'recent' ? 'buffcode.recent' : 'buffcode.projects',
        )}
        onMenu={onMenu}
        onRepair={onRepair}
        scroll={!empty || !!onRefresh}
        fill={empty}
        refreshing={refreshing}
        onRefresh={onRefresh}
        actions={
          <IconButton
            icon="plus"
            label={t('buffcode.newSession')}
            onPress={onNewSession}
            disabled={!live || empty}
          />
        }
      >
        {notice && (
          <View style={{ paddingTop: theme.space(3) }}>
            <Gutter>{notice}</Gutter>
          </View>
        )}
        {empty ? (
          <EmptyState
            icon="folderOpen"
            title={t(install.cloud ? 'buffcode.noProjectsCloud' : 'buffcode.noProjects')}
            text={t(install.cloud ? 'buffcode.noProjectsCloudText' : 'buffcode.noProjectsText')}
          />
        ) : (
          <>
            {onView && !first && (
              <View
                accessibilityLabel={t('buffcode.view')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.space(2),
                  paddingHorizontal: theme.space(4),
                  paddingTop: theme.space(3),
                }}
              >
                <View style={{ flex: 1 }}>
                  <Segmented
                    options={[
                      { id: 'recent', label: t('buffcode.recent') },
                      { id: 'projects', label: t('buffcode.projects') },
                    ]}
                    value={view}
                    onChange={(id) => onView(id as ProjectsView)}
                  />
                </View>
                {used.length > 0 && (
                  <ChatIconFilterButton
                    {...(looked ? { icon: looked.icon } : {})}
                    onPress={() => setPicking(true)}
                  />
                )}
              </View>
            )}
            {onView && !first && looked ? (
              <View style={{ paddingTop: theme.space(3) }}>
                <IconFound
                  sessions={marked.filter((s) => s.icon && chatIconKey(s.icon) === looked.key)}
                  {...(onOpenSession ? { onOpen: onOpenSession } : {})}
                  {...(live && onSessionMore ? { onMore: onSessionMore } : {})}
                />
              </View>
            ) : view === 'recent' ? (
              <Recents
                sessions={recents}
                archived={archived}
                loading={loading || recentsLoading}
                query={query}
                onQuery={onQuery}
                {...(onSearch ? { onSearch } : {})}
                onOpen={onOpenSession}
                {...(live && onSessionMore ? { onSessionMore } : {})}
                {...(search ? { search } : {})}
                {...(onOpenHit ? { onOpenHit } : {})}
                onMore={onMoreRecents}
                onNew={live ? onNewSession : undefined}
                {...(live && onStart ? { onStart } : {})}
                {...(starters !== undefined ? { starters } : {})}
                cloud={install.cloud}
              />
            ) : loading ? (
              <View style={{ paddingTop: theme.space(4) }}>{skeletonRows(theme, 4)}</View>
            ) : (
              <>
                <SectionHeader
                  title={t('buffcode.projects')}
                  count={projects.length}
                  action={
                    // «Новый проект» stands by the heading, as with the market's leaders (#999).
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {onSort && <ProjectSortButton sort={sort} onPress={() => setSorting(true)} />}
                      {onNewProject && (
                        <IconButton
                          icon="plus"
                          size="sm"
                          label={t('buffcode.projectNew')}
                          disabled={!canMake}
                          onPress={onNewProject}
                        />
                      )}
                    </View>
                  }
                />
                <Gutter>
                  <RowGroup>
                    {projects.map((project) => (
                      <ProjectRow
                        key={project.id}
                        project={project}
                        onPress={() => onOpen?.(project.id)}
                        {...(live && onProjectMore
                          ? { onMore: () => onProjectMore(project.id) }
                          : {})}
                      />
                    ))}
                  </RowGroup>
                  {/* A cloud machine's projects are made here (PR-01). */}
                  {install.cloud && projects.length === 0 && (
                    <Text variant="caption" tone="muted">
                      {t(starting ? 'project.machineStarting' : 'buffcode.noCloudProjects')}
                    </Text>
                  )}
                  {/* An empty list is where a first project is made (#999). */}
                  {onNewProject && projects.length === 0 && (
                    <Button
                      variant="outline"
                      block
                      leadingIcon="plus"
                      disabled={!canMake}
                      onPress={onNewProject}
                    >
                      {t('buffcode.projectNew')}
                    </Button>
                  )}
                  {/* How projects get here — on a computer; a cloud machine (#964) has none. */}
                  {!install.cloud && projects.length === 0 && (
                    <Text variant="caption" tone="muted">
                      {t('buffcode.noProjectsText')}
                    </Text>
                  )}
                </Gutter>
              </>
            )}
          </>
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
      {sorting && (
        <ProjectSortSheet sort={sort} onSort={onSort} onClose={() => setSorting(false)} />
      )}
    </>
  )
}
