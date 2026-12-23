/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { IconButton } from '../../Button.tsx'
import { Choice } from '../../Choice.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Screen, TopBar } from '../../Screen.tsx'
import { ConfirmSheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useTheme } from '../../theme.tsx'
import type { ImproveSentChat } from '../../../shared/improve-model.ts'
import { improveWords } from '../../../shared/improve-words.ts'

/** Settings → «Помочь улучшить модель»: the offer on or off, what was sent, its deletion. */
export function ImproveSettingsScreen({
  ask,
  every,
  sent,
  signedIn,
  closed = false,
  confirming = false,
  onAsk,
  onPick,
  onRemove,
  onRemoveAll,
  onMenu,
  onBack,
}: {
  ask: boolean
  /** The offer comes back after this many new chats. */
  every: number
  sent: ImproveSentChat[]
  /** Whether the machine is signed in: without an account only it can delete what it sent. */
  signedIn: boolean
  /** Chats are not accepted now: only what was sent can be looked after. */
  closed?: boolean
  /** The question about deleting everything is open. */
  confirming?: boolean
  onAsk?: (next: boolean) => void
  onPick?: () => void
  onRemove?: (id: string) => void
  onRemoveAll?: () => void
  onMenu?: () => void
  onBack?: () => void
}) {
  const theme = useTheme()
  const say = improveWords(useLocale())
  const [asking, setAsking] = useState(confirming)
  const line = (chat: ImproveSentChat) =>
    chat.state === 'sending'
      ? say('sending')
      : say(chat.state === 'sent' ? 'sentOn' : 'waiting', { when: chat.when ?? '' })
  return (
    <>
      <TopBar title={say('action')} onMenu={onMenu} onBack={onBack} />
      <Screen scroll>
        <View style={{ padding: theme.space(4), gap: theme.space(5) }}>
          <Choice
            multiple
            picked={ask}
            label={say('ask')}
            hint={say.every(every)}
            onPress={() => onAsk?.(!ask)}
          />
          <RowGroup>
            <Row
              title={say('sendChats')}
              subtitle={say(closed ? 'closed' : 'pickHint')}
              chevron={!closed}
              onPress={closed ? undefined : onPick}
            />
          </RowGroup>
          {sent.length > 0 && (
            <>
              {!signedIn && (
                <Text variant="caption" tone="muted">
                  {say('noAccount')}
                </Text>
              )}
              <RowGroup title={say('sentChats')}>
                {[
                  <Row
                    key="all"
                    icon="trash"
                    destructive
                    title={say('removeAll')}
                    subtitle={say('sentCount', { count: sent.length })}
                    onPress={() => setAsking(true)}
                  />,
                  ...sent.map((chat) => (
                    <Row
                      key={chat.id}
                      title={chat.title}
                      subtitle={line(chat)}
                      actions={
                        <IconButton
                          icon="trash"
                          label={`${say('remove')}: ${chat.title}`}
                          onPress={() => onRemove?.(chat.id)}
                        />
                      }
                    />
                  )),
                ]}
              </RowGroup>
            </>
          )}
        </View>
      </Screen>
      {asking && (
        <ConfirmSheet
          title={say('removeAllTitle')}
          text={say('removeAllText')}
          confirmLabel={say('removeAll')}
          destructive
          onConfirm={() => (setAsking(false), onRemoveAll?.())}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  )
}
