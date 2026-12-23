/** @jsxRuntime automatic */
// The start screen's part of the drawer (#994): a new chat, the search, the latest chats of Buff
// and of the computers — each says where it runs — and for a guest what an account gives.
import '../strings/buffcode.ts'
import '../strings/start.ts'
import '../strings/sidebar.ts'
import '../strings/project.ts'
import { View } from 'react-native'
import type { ChatIcon } from '../../shared/sidebar/menu.ts'
import { ChatIconGlyph } from '../ChatIcon.tsx'
import { Avatar, avatarColorOf } from '../Avatar.tsx'
import { Button, IconButton } from '../Button.tsx'
import { Card } from '../Card.tsx'
import { Text } from '../Text.tsx'
import { useT, useTheme } from '../theme.tsx'
import { BackgroundCount } from './buffcode/background-tasks.tsx'
import { UnreadCount } from './buffcode/unread-mark.tsx'
import { DrawerRow, Heading, Note, SessionMark } from './sidebar-parts.tsx'

/** A chat of the start drawer: where it runs (Buff or a computer) and how to open it. */
export interface StartRecent {
  id: string
  title: string
  when: string
  /** «Buff» or the computer's name. */
  place: string
  installId: string
  projectId: string
  running?: boolean
  /** The turn is over, its background task still goes (#1215). */
  background?: boolean
  /** How many background tasks it holds (#1226). */
  backgroundTasks?: number
  /** How many answers came since it was last looked at (#1233). */
  unread?: number
  /** Waits for the person: a permission, a question (#1232). */
  attention?: boolean
  /** Pinned where it runs (#1241): over everything, in the order given. */
  pinned?: boolean
  /** The person's own icon (#1241). */
  icon?: ChatIcon
}

/** A project of Buff (#1008): its page opens from the start drawer. */
export interface StartProject {
  id: string
  name: string
  /** One line of what it is about. */
  description?: string
  /** A name of the avatar palette. */
  color?: string
}

/** How many chats the start drawer lists. */
const SHOWN = 8

export function StartDrawerPart({
  recents,
  signedIn,
  loading = false,
  projects,
  projectsStarting = false,
  onNewChat,
  onSearch,
  onSelectRecent,
  onAllChats,
  onOpenProject,
  onNewProject,
  onRegister,
}: {
  recents: StartRecent[]
  signedIn: boolean
  loading?: boolean
  /** Buff's projects (#1008), as on the web: absent — no account, no section. */
  projects?: StartProject[]
  /** Buff is still starting: its projects come once it answers; a new one can be begun. */
  projectsStarting?: boolean
  onOpenProject?: (projectId: string) => void
  onNewProject?: () => void
  onNewChat?: () => void
  onSearch?: () => void
  onSelectRecent?: (installId: string, projectId: string, sessionId: string) => void
  /** «Все чаты» under the rows (#1036): Buff's whole list; absent — no Buff to open, no row. */
  onAllChats?: () => void
  onRegister?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const pinned = recents.filter((r) => r.pinned)
  const row = (r: StartRecent) => (
    <DrawerRow
      key={`${r.installId}/${r.id}`}
      label={r.title}
      {...(r.icon && r.icon.type !== 'none'
        ? {
            leading: (
              <View style={{ width: 20, alignItems: 'center' }}>
                <ChatIconGlyph icon={r.icon} />
              </View>
            ),
          }
        : {})}
      {...(r.unread ? { said: `${r.title}, ${t('sidebar.unread', { n: r.unread })}` } : {})}
      caption={[
        r.place,
        r.when,
        r.attention
          ? t('buffcode.waitsYou')
          : !r.running && r.background && t('buffcode.waitsBackground'),
      ]
        .filter(Boolean)
        .join(' · ')}
      trailing={
        <>
          <UnreadCount count={r.unread} />
          <BackgroundCount count={r.backgroundTasks} />
          <SessionMark session={r} />
        </>
      }
      onPress={() => onSelectRecent?.(r.installId, r.projectId, r.id)}
    />
  )
  return (
    <>
      {onNewChat && <DrawerRow icon="plus" label={t('sidebar.newSession')} onPress={onNewChat} />}
      {onSearch && (
        <DrawerRow icon="search" label={t('buffcode.searchSessions')} onPress={onSearch} />
      )}
      {/* #1241: the pinned first, as in every drawer — all of them, not a few. */}
      {pinned.length > 0 && <Heading>{t('sidebar.pinned')}</Heading>}
      {pinned.map(row)}
      {projects && (
        <>
          <Heading
            action={
              onNewProject && (
                <IconButton
                  icon="plus"
                  label={t('buffcode.projectNew')}
                  size="sm"
                  onPress={onNewProject}
                />
              )
            }
          >
            {t('buffcode.projects')}
          </Heading>
          {projects.map((p) => {
            const color = avatarColorOf(p.color)
            return (
              <DrawerRow
                key={p.id}
                leading={
                  <Avatar name={p.name} icon="folder" size={28} {...(color ? { color } : {})} />
                }
                label={p.name}
                {...(p.description ? { caption: p.description } : {})}
                onPress={() => onOpenProject?.(p.id)}
              />
            )
          })}
          {projects.length === 0 && (
            <Note>
              {t(
                projectsStarting
                  ? 'project.machineStarting'
                  : loading
                    ? 'sidebar.loading'
                    : 'buffcode.noProjectsCloud',
              )}
            </Note>
          )}
        </>
      )}
      {/* Every chat of every place, in a project or outside (#1036): the drawer is the start
          screen's only list of chats; the projects above are the way to their pages (#1008). */}
      <Heading>{t('start.chats')}</Heading>
      {recents
        .filter((r) => !r.pinned)
        .slice(0, SHOWN)
        .map(row)}
      {recents.length === 0 && signedIn && (
        <Note>{t(loading ? 'sidebar.loading' : 'sidebar.noSessions')}</Note>
      )}
      {/* The rows are a few of the newest of every place: Buff's whole list is one press away
          (#1036), as in a machine's drawer. */}
      {onAllChats && (
        <View style={{ paddingHorizontal: theme.space(2), paddingTop: theme.space(2) }}>
          <Button variant="ghost" size="sm" leadingIcon="history" onPress={onAllChats}>
            {t('sidebar.allSessions')}
          </Button>
        </View>
      )}
      {!signedIn && (
        <View style={{ paddingHorizontal: theme.space(2), paddingTop: theme.space(2) }}>
          <Card tone="muted">
            <View style={{ gap: theme.space(2) }}>
              <Text variant="label">{t('start.buffChats')}</Text>
              <Text variant="caption" tone="muted">
                {t('start.buffChatsText')}
              </Text>
              <Button variant="primary" block onPress={onRegister}>
                {t('start.register')}
              </Button>
            </View>
          </Card>
        </View>
      )}
    </>
  )
}
