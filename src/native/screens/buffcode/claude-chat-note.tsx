/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
import { Callout } from '../../Feedback.tsx'
import { Icon } from '../../Icon.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useTheme } from '../../theme.tsx'
import { chatWords } from '../../../shared/chat/dictionary.ts'

export interface ClaudeChatNoteProps {
  /** The person closed the explanation: one line stays, with the same two actions. */
  hidden?: boolean
  /** Closes the explanation; absent — it cannot be closed. */
  onHide?: () => void
  /** A branch of the whole chat: a chat of this app with the same history. */
  onBranch?: () => void
  /** The branch is on its way: its button waits. */
  branching?: boolean
  onNewChat?: () => void
}

/**
 * In place of the composer of a chat started in Claude Code (autonomous-dev/cloud-front#1198): the
 * chat is followed here and continued only there, so there is nothing to type into — the note says
 * so and offers the two ways to go on here, a branch or a new chat. Closed, it is one line.
 */
export function ClaudeChatNote({
  hidden = false,
  onHide,
  onBranch,
  branching = false,
  onNewChat,
}: ClaudeChatNoteProps) {
  // The same words as the web's note: the shared chat dictionary.
  const t = chatWords(useLocale())
  const theme = useTheme()
  if (hidden)
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space(2),
          paddingVertical: theme.space(2),
          paddingLeft: theme.space(4),
          paddingRight: theme.space(2),
        }}
      >
        <Icon name="eye" size={16} color={theme.colors.mutedForeground} />
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {t('claude.chatShort')}
        </Text>
        {onBranch && (
          <IconButton
            icon="gitBranch"
            label={t('claude.chatBranch')}
            disabled={branching}
            onPress={onBranch}
          />
        )}
        {onNewChat && <IconButton icon="plus" label={t('claude.chatNew')} onPress={onNewChat} />}
      </View>
    )
  const actions = (onBranch || onNewChat) && (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.space(2),
        paddingTop: theme.space(1),
      }}
    >
      {onBranch && (
        <Button
          size="sm"
          variant="outline"
          leadingIcon="gitBranch"
          loading={branching}
          onPress={onBranch}
        >
          {t('claude.chatBranch')}
        </Button>
      )}
      {onNewChat && (
        <Button size="sm" variant="ghost" onPress={onNewChat}>
          {t('claude.chatNew')}
        </Button>
      )}
    </View>
  )
  return (
    <View style={{ padding: theme.space(3) }}>
      <Callout
        tone="neutral"
        icon="eye"
        title={t('claude.chatTitle')}
        action={actions || undefined}
        {...(onHide ? { onDismiss: onHide, dismissLabel: t('claude.chatHide') } : {})}
      >
        {t('claude.chatText')}
      </Callout>
    </View>
  )
}
