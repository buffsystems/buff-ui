/** @jsxRuntime automatic */
// The chats of the machine that carry the icon looked for (#1241): in place of either list of its
// main screen, whatever project they are in.
import { View } from 'react-native'
import { chatIconWords } from '../../../shared/sidebar/chat-icon-words.ts'
import { RowGroup } from '../../Row.tsx'
import { useLocale, useTheme } from '../../theme.tsx'
import type { BcSession } from './model.ts'
import { SessionRow } from './sessions.tsx'
import { Eyebrow, Gutter } from './shell.tsx'

export function IconFound({
  sessions,
  onOpen,
  onMore,
}: {
  sessions: readonly BcSession[]
  onOpen?: (projectId: string, id: string) => void
  onMore?: (projectId: string, id: string) => void
}) {
  const t = chatIconWords(useLocale())
  const theme = useTheme()
  return (
    <View style={{ paddingTop: theme.space(3) }}>
      <Gutter gap={theme.space(2)}>
        <Eyebrow>{`${t('found')} · ${sessions.length}`}</Eyebrow>
        <RowGroup>
          {sessions.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              onPress={() => onOpen?.(session.projectId, session.id)}
              {...(onMore ? { onMore: () => onMore(session.projectId, session.id) } : {})}
            />
          ))}
        </RowGroup>
      </Gutter>
    </View>
  )
}
