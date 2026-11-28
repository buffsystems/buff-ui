/** @jsxRuntime automatic */
// The start screen's part of the drawer (#994): a new chat, the search, the latest chats of Buff
// and of the computers — each says where it runs — and for a guest what an account gives.
import '../strings/start.ts'
import '../strings/sidebar.ts'
import { View } from 'react-native'
import { Avatar } from '../Avatar.tsx'
import { Button } from '../Button.tsx'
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

/** How many chats the start drawer lists. */
const SHOWN = 8

export function StartDrawerPart({
  recents,
  signedIn,
  loading = false,
  onNewChat,
  onSearch,
  onSelectRecent,
  onRegister,
}: {
  recents: StartRecent[]
  signedIn: boolean
  loading?: boolean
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

/** The account in the drawer's footer: who is signed in and their plan; a tap opens the account. */
export function DrawerAccount({
  login,
  caption,
  anonymous = false,
  onPress,
}: {
  login: string
  caption?: string
  /** The login names nobody (made up by the service): a person's icon, not letters (r2 m5). */
  anonymous?: boolean
  onPress?: () => void
}) {
  return (
    <DrawerRow
      leading={<Avatar name={login} size={28} {...(anonymous ? { icon: 'user' as const } : {})} />}
      label={login}
      {...(caption ? { caption } : {})}
      onPress={onPress}
    />
  )
}
