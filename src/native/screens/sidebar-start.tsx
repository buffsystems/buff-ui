/** @jsxRuntime automatic */
// The start screen's part of the drawer (#994): a new chat, the search, the latest chats of Buff
// and of the computers — each says where it runs — and for a guest what an account gives.
import '../strings/start.ts'
import '../strings/sidebar.ts'
import '../strings/project.ts'
import { View } from 'react-native'
import { Avatar, avatarColorOf } from '../Avatar.tsx'
import { Button, IconButton } from '../Button.tsx'
import { Card } from '../Card.tsx'
import { Text } from '../Text.tsx'
import { useT, useTheme } from '../theme.tsx'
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
  attention?: boolean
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
  onRegister?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <>
      {onNewChat && <DrawerRow icon="plus" label={t('sidebar.newSession')} onPress={onNewChat} />}
      {onSearch && (
        <DrawerRow icon="search" label={t('buffcode.searchSessions')} onPress={onSearch} />
      )}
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
      {/* With projects above, these are the chats outside them (#1008), as on the web. */}
      <Heading>{t('start.chats')}</Heading>
      {recents.slice(0, SHOWN).map((r) => (
        <DrawerRow
          key={`${r.installId}/${r.id}`}
          label={r.title}
          caption={`${r.place} · ${r.when}`}
          trailing={<SessionMark session={r} />}
          onPress={() => onSelectRecent?.(r.installId, r.projectId, r.id)}
        />
      ))}
      {recents.length === 0 && signedIn && (
        <Note>{t(loading ? 'sidebar.loading' : 'sidebar.noSessions')}</Note>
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
