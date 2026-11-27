/** @jsxRuntime automatic */
/*
  The navigation drawer (#629, owner's review): the sidebar of the app, opened from the
  hamburger in every top bar. Installs with their status, then what the current install
  offers — the cabinet's sections or the machine's projects and recent sessions — and the
  app-level rows at the bottom. The bottom tab bar stays for quick switching inside an install.
*/
import { ReaderModal, useOverlay } from '../Sheet.tsx'
import '../strings/connections.ts'
import '../strings/plugins.ts'
import '../strings/memory.ts'
import '../strings/sidebar.ts'
import { useState } from 'react'
import { Pressable, ScrollView, View, type ViewStyle } from 'react-native'
import { Avatar } from '../Avatar.tsx'
import { Badge, StatusDot } from '../Badge.tsx'
import { Button, IconButton } from '../Button.tsx'
import { Icon } from '../Icon.tsx'
import type { IconName } from '../icons.ts'
import type { Install } from '../model.ts'
import { Text } from '../Text.tsx'
import { useT, useTheme } from '../theme.tsx'
import { KIND_ICON as PROJECT_ICON, KIND_LABEL as PROJECT_LABEL } from './cabinet/project-pick.tsx'
import type { ProjectRef } from './cabinet/model.ts'
import { installIcon } from './home.tsx'
import { statusLabel, statusTone } from './status.tsx'

export interface SidebarSection {
  id: string
  label: string
  icon: IconName
  badge?: number
}

export interface SidebarSession {
  id: string
  title: string
  running?: boolean
  attention?: boolean
}

/** A session of the machine's recents (#922): its project to open it in, and when its last message came. */
export interface SidebarRecent extends SidebarSession {
  projectId: string
  when: string
}

export interface SidebarProject {
  id: string
  name: string
  /** The sessions shown under the project when it is open (#952): its latest few. */
  sessions: SidebarSession[]
  /** How many sessions the project has: more than shown — a row leads to all of them. */
  total?: number
  /** The sessions have not come yet: an open project says so instead of «no sessions». */
  loading?: boolean
}

/** What the drawer lists under the current install. */
export type SidebarContent =
  | {
      kind: 'cabinet'
      sections: SidebarSection[]
      selected?: string
      /** The open section's project (#696): picked here, not on the page. */
      project?: ProjectRef
    }
  | {
      kind: 'machine'
      projects: SidebarProject[]
      /** The project open at first (#952): the one the drawer was opened from. */
      expanded?: string
      selectedSession?: string
      totalSessions: number
      /** Recents (#922): the machine's sessions in the order the app gives — the running and the waiting first. */
      recents?: SidebarRecent[]
      /** The machine's places (#654): projects, automations, workflows, Setup mode (#891); `place` is the open one. */
      place?:
        'projects' | 'automations' | 'workflows' | 'setup' | 'memory' | 'connections' | 'plugins'
    }

/** How many recent chats the drawer lists before «Все чаты». */
const RECENTS_SHOWN = 5

/** One row of the drawer: an icon or avatar, a label, a badge or mark; `active` is the current place. */
function DrawerRow({
  leading,
  icon,
  label,
  caption,
  trailing,
  aside,
  expanded,
  active = false,
  strong = false,
  indent = false,
  onPress,
}: {
  leading?: React.ReactNode
  icon?: IconName
  label: string
  /** A second line under the label, muted. */
  caption?: string
  trailing?: React.ReactNode
  /** A button of its own beside the row (#952): outside the row's press area, never nested in it. */
  aside?: React.ReactNode
  /** The row opens and closes what is under it: told to a screen reader. */
  expanded?: boolean
  active?: boolean
  /** The install the drawer is open on: named stronger, not highlighted. */
  strong?: boolean
  indent?: boolean
  /** Without it the row is a plain label: a heading row whose `trailing` may hold a button. */
  onPress?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const frame = (pressed: boolean): ViewStyle => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: theme.touch,
    paddingLeft: indent ? theme.space(10) : theme.space(4),
    paddingRight: theme.space(3),
    borderRadius: theme.radius.md,
    backgroundColor: active ? c.accent : pressed ? c.muted : 'transparent',
  })
  const body = (
    <>
      {leading ??
        (icon && (
          <Icon name={icon} size={20} color={active ? c.accentForeground : c.mutedForeground} />
        ))}
      <View style={{ flex: 1 }}>
        <Text
          variant="label"
          numberOfLines={1}
          style={{
            color: active ? c.accentForeground : c.foreground,
            ...(strong ? { fontWeight: '600' as const } : {}),
          }}
        >
          {label}
        </Text>
        {caption && (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {caption}
          </Text>
        )}
      </View>
      {trailing}
    </>
  )
  // A row that goes nowhere is no button — so a button in its `trailing` is not nested in one.
  if (!onPress) return <View style={frame(false)}>{body}</View>
  const row = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      aria-expanded={expanded}
      onPress={onPress}
      style={({ pressed }) => [frame(pressed), aside ? { flex: 1 } : null]}
    >
      {body}
    </Pressable>
  )
  if (!aside) return row
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: theme.space(3) }}>
      {row}
      {aside}
    </View>
  )
}

/** A line under an open project that is no row: its sessions are coming, or it has none. */
function Note({ children }: { children: string }) {
  const theme = useTheme()
  return (
    <Text
      variant="caption"
      tone="muted"
      style={{ paddingLeft: theme.space(10), paddingVertical: theme.space(2) }}
    >
      {children}
    </Text>
  )
}

/** A running session pulses; one waiting for the person is marked. */
function SessionMark({ session }: { session: SidebarSession }) {
  if (session.running) return <StatusDot tone="info" pulse />
  if (session.attention) return <StatusDot tone="crit" />
  return null
}

function Heading({ children }: { children: string }) {
  const theme = useTheme()
  return (
    <Text
      variant="caption"
      tone="muted"
      style={{
        paddingHorizontal: theme.space(4),
        paddingTop: theme.space(4),
        paddingBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
      }}
    >
      {children}
    </Text>
  )
}

export function SidebarDrawer({
  installs,
  currentId,
  content,
  user,
  notifications = 0,
  onSelectInstall,
  onSelectSection,
  onSelectSession,
  onNewSession,
  onNewChat,
  onSearch,
  onOpenProject,
  onAllSessions,
  onHome,
  onNotifications,
  onSettings,
  onAddInstall,
  onPickProject,
  onClose,
}: {
  installs: Install[]
  currentId?: string
  content?: SidebarContent
  user?: string
  notifications?: number
  onSelectInstall?: (id: string) => void
  onSelectSection?: (id: string) => void
  onSelectSession?: (projectId: string, sessionId: string) => void
  onNewSession?: (projectId: string) => void
  /** «Новый чат» at the top of a machine's drawer: the host opens its new-chat page. */
  onNewChat?: () => void
  /** «Поиск по чатам» at the top of a machine's drawer: the host opens the list with its search. */
  onSearch?: () => void
  /** The page of a project's sessions (#952): a second tap on an open project, or «all its sessions». */
  onOpenProject?: (projectId: string) => void
  onAllSessions?: () => void
  /** The footer rows: required, so no route can leave one of them dead (#696). */
  onHome: () => void
  onNotifications: () => void
  onSettings: () => void
  onAddInstall: () => void
  /** Another project for the open section. */
  onPickProject?: () => void
  onClose?: () => void
}) {
  const t = useT()
  // The drawer is an overlay like a sheet: Android's «back» closes it, a screen reader's focus
  // goes into it and back to the menu button (AX-01, R1-07).
  const head = useOverlay(onClose)
  const theme = useTheme()
  const c = theme.colors
  const current = installs.find((i) => i.id === currentId)
  // #952: one project is open at a time — a tree, as in the desktop window's list.
  const [open, setOpen] = useState(content?.kind === 'machine' ? content.expanded : undefined)
  return (
    <ReaderModal {...(onClose ? { onClose } : {})}>
      <View
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row' }}
      >
        <View
          accessibilityViewIsModal
          {...(onClose ? { onAccessibilityEscape: onClose } : {})}
          style={{
            width: '84%',
            maxWidth: 340,
            backgroundColor: c.background,
            borderRightWidth: 1,
            borderRightColor: c.border,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.space(2),
              paddingLeft: theme.space(4),
              paddingRight: theme.space(2),
              height: 52,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
            }}
          >
            <Icon name="brain" size={20} color={c.primary} strokeWidth={2.25} />
            <View ref={head} accessible accessibilityRole="header" style={{ flex: 1 }}>
              <Text variant="heading" numberOfLines={1}>
                {user ?? 'Buff'}
              </Text>
            </View>
            <IconButton icon="x" label={t('common.close')} onPress={onClose} size="sm" />
          </View>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: theme.space(2),
              paddingBottom: theme.space(2),
            }}
          >
            <Heading>{t('sidebar.installs')}</Heading>
            {installs.map((install) => {
              const live = install.status.kind === 'online'
              return (
                <DrawerRow
                  key={install.id}
                  leading={<Avatar name={install.name} icon={installIcon(install)} size={28} />}
                  label={install.name}
                  // One row is «where I am» (IA-13): with the machine's places listed under it,
                  // that is the place; the machine itself is only named stronger.
                  active={install.id === currentId && !content}
                  strong={install.id === currentId}
                  trailing={
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {install.attention > 0 && (
                        <Badge tone={live ? 'crit' : 'neutral'}>{install.attention}</Badge>
                      )}
                      <StatusDot tone={statusTone(install.status)} pulse={live} />
                    </View>
                  }
                  onPress={() => onSelectInstall?.(install.id)}
                />
              )
            })}
            {current && content?.kind === 'cabinet' && (
              <>
                <Heading>{t('sidebar.sections')}</Heading>
                {content.sections.map((s) => (
                  <DrawerRow
                    key={s.id}
                    icon={s.icon}
                    label={s.label}
                    active={s.id === content.selected}
                    trailing={s.badge ? <Badge tone="crit">{s.badge}</Badge> : undefined}
                    onPress={() => onSelectSection?.(s.id)}
                  />
                ))}
                {content.project && (
                  <>
                    <Heading>{t(PROJECT_LABEL[content.project.kind ?? 'dev'])}</Heading>
                    <DrawerRow
                      icon={PROJECT_ICON[content.project.kind ?? 'dev']}
                      label={content.project.name}
                      trailing={<Icon name="chevronDown" size={18} color={c.mutedForeground} />}
                      onPress={onPickProject}
                    />
                  </>
                )}
              </>
            )}
            {current && content?.kind === 'machine' && (
              <>
                {/* What a person opens the drawer for most stands first (IA-05): a new chat, a search. */}
                {onNewChat && (
                  <DrawerRow icon="plus" label={t('sidebar.newSession')} onPress={onNewChat} />
                )}
                {onSearch && (
                  <DrawerRow
                    icon="search"
                    label={t('buffcode.searchSessions')}
                    onPress={onSearch}
                  />
                )}
                <DrawerRow
                  icon="folderGit"
                  label={t('buffcode.projects')}
                  active={content.place === 'projects' && !content.selectedSession}
                  onPress={() => onSelectSection?.('projects')}
                />
                <Heading>{t('sidebar.projects')}</Heading>
                {content.projects.map((project) => {
                  const shown = project.id === open
                  const rest = (project.total ?? 0) > project.sessions.length
                  return (
                    <View key={project.id}>
                      <DrawerRow
                        icon="folderGit"
                        label={project.name}
                        expanded={shown}
                        trailing={
                          <Icon
                            name={shown ? 'chevronDown' : 'chevronRight'}
                            size={18}
                            color={c.mutedForeground}
                          />
                        }
                        aside={
                          <IconButton
                            icon="plus"
                            label={t('sidebar.newSession')}
                            size="sm"
                            onPress={() => onNewSession?.(project.id)}
                          />
                        }
                        // The first tap opens the project's sessions here, the second goes to their page.
                        onPress={() => (shown ? onOpenProject?.(project.id) : setOpen(project.id))}
                      />
                      {shown &&
                        project.sessions.map((s) => (
                          <DrawerRow
                            key={s.id}
                            indent
                            label={s.title}
                            active={s.id === content.selectedSession}
                            trailing={<SessionMark session={s} />}
                            onPress={() => onSelectSession?.(project.id, s.id)}
                          />
                        ))}
                      {shown && project.sessions.length === 0 && (
                        <Note>{t(project.loading ? 'sidebar.loading' : 'sidebar.noSessions')}</Note>
                      )}
                      {shown && rest && (
                        <DrawerRow
                          indent
                          label={t('sidebar.projectSessions', { n: project.total ?? 0 })}
                          onPress={() => onOpenProject?.(project.id)}
                        />
                      )}
                    </View>
                  )
                })}
                {!!content.recents?.length && <Heading>{t('sidebar.recents')}</Heading>}
                {/* A few of the newest: the whole list is one press away («Все чаты»), and what
                  stands under it must stay in reach (found on a phone: dozens of rows here). */}
                {content.recents?.slice(0, RECENTS_SHOWN).map((s) => (
                  <DrawerRow
                    key={s.id}
                    label={s.title}
                    caption={s.when}
                    active={s.id === content.selectedSession}
                    trailing={<SessionMark session={s} />}
                    onPress={() => onSelectSession?.(s.projectId, s.id)}
                  />
                ))}
                <View style={{ paddingHorizontal: theme.space(2), paddingTop: theme.space(2) }}>
                  <Button variant="ghost" size="sm" leadingIcon="history" onPress={onAllSessions}>
                    {t('sidebar.moreSessions', { n: content.totalSessions })}
                  </Button>
                </View>
                {/* What few people need every day stands below the chats, under its own caption (IA-04). */}
                <Heading>{t('sidebar.more')}</Heading>
                {(
                  [
                    ['automations', 'calendar', 'buffcode.automations'],
                    ['workflows', 'workflow', 'buffcode.workflows'],
                    ['setup', 'plug', 'buffcode.setupGroup'],
                    ['memory', 'star', 'memory.title'],
                    ['connections', 'link', 'conn.title'],
                    ['plugins', 'sparkles', 'plugins.title'],
                  ] as const
                ).map(([id, icon, key]) => (
                  <DrawerRow
                    key={id}
                    icon={icon}
                    label={t(key)}
                    active={content.place === id}
                    onPress={() => onSelectSection?.(id)}
                  />
                ))}
              </>
            )}
            {current && current.status.kind !== 'online' && (
              <Text
                variant="caption"
                tone="muted"
                style={{ paddingHorizontal: theme.space(4), paddingTop: theme.space(2) }}
              >
                {statusLabel(t, current.status)}
              </Text>
            )}
          </ScrollView>
          <View style={{ borderTopWidth: 1, borderTopColor: c.border, padding: theme.space(2) }}>
            <DrawerRow icon="inbox" label={t('sidebar.home')} onPress={onHome} />
            <DrawerRow
              icon="bell"
              label={t('sidebar.notifications')}
              trailing={notifications ? <Badge tone="crit">{notifications}</Badge> : undefined}
              onPress={onNotifications}
            />
            <DrawerRow icon="settings" label={t('sidebar.settings')} onPress={onSettings} />
            <DrawerRow icon="plus" label={t('sidebar.addInstall')} onPress={onAddInstall} />
          </View>
        </View>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
          style={{ flex: 1, backgroundColor: 'rgba(5, 8, 16, 0.5)' }}
        />
      </View>
    </ReaderModal>
  )
}
