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
import '../strings/import.ts'
import '../strings/memory.ts'
import '../strings/sidebar.ts'
import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { Avatar } from '../Avatar.tsx'
import { Badge, StatusDot } from '../Badge.tsx'
import { Button, IconButton } from '../Button.tsx'
import { Icon } from '../Icon.tsx'
import type { IconName } from '../icons.ts'
import type { Install } from '../model.ts'
import { Text } from '../Text.tsx'
import { DrawerRow, Heading, Note, SessionMark } from './sidebar-parts.tsx'
import { StartDrawerPart, type StartProject, type StartRecent } from './sidebar-start.tsx'
import { useT, useTheme } from '../theme.tsx'
import { KIND_ICON as PROJECT_ICON, KIND_LABEL as PROJECT_LABEL } from './cabinet/project-pick.tsx'
import type { ProjectRef } from './cabinet/model.ts'
import { installIcon } from './home.tsx'
import { statusLabel, statusTone } from './status.tsx'
import { useDrawerSwipe } from '../drawer-swipe.ts'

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
        | 'projects'
        | 'automations'
        | 'workflows'
        | 'setup'
        | 'memory'
        | 'connections'
        | 'plugins'
        | 'import'
    }
  | {
      /** The start screen's drawer (#994): the chats of Buff and of the computers, newest first. */
      kind: 'start'
      recents: StartRecent[]
      signedIn: boolean
      loading?: boolean
      /** Buff's projects (#1008); absent — no section. */
      projects?: StartProject[]
      projectsStarting?: boolean
    }

/** How many recent chats the drawer lists before «Все чаты». */
const RECENTS_SHOWN = 5

export function SidebarDrawer({
  installs,
  currentId,
  content,
  user,
  onSelectInstall,
  onSelectSection,
  onSelectSession,
  onNewSession,
  onNewChat,
  onSearch,
  onOpenProject,
  onAllSessions,
  onHome,
  onSettings,
  onAddInstall,
  onPickProject,
  onSelectRecent,
  onNewProject,
  onRegister,
  onClose,
}: {
  installs: Install[]
  currentId?: string
  content?: SidebarContent
  user?: string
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
  /** «Все чаты»: the machine's whole list; in the start drawer (#1036) — Buff's. */
  onAllSessions?: () => void
  /** The drawer's name: back to the start screen (#1009). Required, as the footer rows (#696). */
  onHome: () => void
  onSettings: () => void
  onAddInstall: () => void
  /** Another project for the open section. */
  onPickProject?: () => void
  /** A chat of the start drawer (#994): on which install, in which project. */
  onSelectRecent?: (installId: string, projectId: string, sessionId: string) => void
  /** «+» by the start drawer's «Проекты» (#1008): a new project of Buff. */
  onNewProject?: () => void
  /** A guest's «Создать аккаунт» in the start drawer. */
  onRegister?: () => void
  onClose?: () => void
}) {
  const t = useT()
  // The drawer is an overlay like a sheet: Android's «back» closes it, a screen reader's focus
  // goes into it and back to the menu button (AX-01, R1-07).
  const head = useOverlay(onClose)
  // A swipe to the left over the drawer closes it (#1010).
  const swipe = useDrawerSwipe('left', onClose)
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
          {...swipe}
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
            {/* The name leads to the start screen (#1009): the drawer has no «Главная» row. */}
            <Pressable
              ref={head}
              accessibilityRole="button"
              accessibilityLabel={t('sidebar.toStart', { name: user ?? 'Buff' })}
              onPress={onHome}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}
            >
              <Icon name="brain" size={20} color={c.primary} strokeWidth={2.25} />
              <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
                {user ?? 'Buff'}
              </Text>
            </Pressable>
            <IconButton icon="x" label={t('common.close')} onPress={onClose} size="sm" />
          </View>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: theme.space(2),
              paddingBottom: theme.space(2),
            }}
          >
            {content?.kind === 'start' && (
              <StartDrawerPart
                recents={content.recents}
                signedIn={content.signedIn}
                {...(content.loading ? { loading: true } : {})}
                {...(content.projects ? { projects: content.projects } : {})}
                projectsStarting={!!content.projectsStarting}
                onNewChat={onNewChat}
                onSearch={onSearch}
                onSelectRecent={onSelectRecent}
                {...(onAllSessions ? { onAllChats: onAllSessions } : {})}
                {...(onOpenProject ? { onOpenProject } : {})}
                {...(onNewProject ? { onNewProject } : {})}
                onRegister={onRegister}
              />
            )}
            {/* The start drawer names them as the start screen does (review m1). */}
            {/* The «+» by the heading connects another (#1007): no row for it at the bottom. */}
            <Heading
              action={
                <IconButton
                  icon="plus"
                  label={t(
                    content?.kind === 'start' ? 'start.connectComputer' : 'sidebar.addInstall',
                  )}
                  size="sm"
                  onPress={onAddInstall}
                />
              }
            >
              {t(content?.kind === 'start' ? 'start.computersHeading' : 'sidebar.installs')}
            </Heading>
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
                    ['import', 'upload', 'import.title'],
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
            {/* Little room on a phone (#1009): the account is in Settings, the notifications are the
                bell in the top bar, the start screen is the drawer's name. */}
            <DrawerRow icon="settings" label={t('sidebar.settings')} onPress={onSettings} />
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
