/** @jsxRuntime automatic */
import { Image, ScrollView, View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Spinner } from '../../Feedback.tsx'
import { Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import type { AttachmentShown } from '../../../shared/chat/attachment-view.ts'

/**
 * An attachment opened on the phone (#1201) — from its chip or its mark in the box, or from a
 * sent message: a picture, a text whole (selectable), any other file by its size. In the box a
 * pasted text expands back into the message and any attachment comes off; a sent one is shared.
 * Every action closes the sheet.
 */
export function AttachmentSheet({
  name,
  shown,
  onClose,
  onExpand,
  onRemove,
  onShare,
}: {
  name: string
  shown: AttachmentShown
  onClose: () => void
  /** The box being written: the text goes where its mark stands. */
  onExpand?: () => void
  onRemove?: () => void
  /** A sent file handed to another app or saved (the host's share sheet). */
  onShare?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const then = (act: () => void) => () => {
    act()
    onClose()
  }
  return (
    <Sheet title={name} onClose={onClose}>
      {shown.view === 'picture' ? (
        <Image
          source={{ uri: shown.src }}
          accessibilityLabel={name}
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          style={{ width: '100%', height: 360, borderRadius: theme.radius.md }}
        />
      ) : shown.view === 'text' ? (
        <ScrollView
          style={{
            maxHeight: 420,
            backgroundColor: theme.colors.muted,
            borderRadius: theme.radius.md,
          }}
          contentContainerStyle={{ padding: theme.space(3) }}
        >
          <Text selectable variant="caption" style={{ fontFamily: theme.font.mono }}>
            {shown.text}
          </Text>
        </ScrollView>
      ) : shown.view === 'file' ? (
        <Text tone="fg2">
          {[shown.size, shown.note ?? t('buffcode.attachmentNotShown')].filter(Boolean).join(' · ')}
        </Text>
      ) : (
        <View style={{ paddingVertical: theme.space(6), alignItems: 'center' }}>
          <Spinner />
        </View>
      )}
      <View style={{ gap: 8, paddingTop: 8 }}>
        {onExpand && shown.view === 'text' && (
          <Button variant="primary" block leadingIcon="fileText" onPress={then(onExpand)}>
            {t('buffcode.expandIntoMessage')}
          </Button>
        )}
        {onShare && shown.view !== 'loading' && (
          <Button block leadingIcon="share" onPress={then(onShare)}>
            {t('common.share')}
          </Button>
        )}
        {onRemove && (
          <Button block variant="ghost" leadingIcon="trash" onPress={then(onRemove)}>
            {t('buffcode.attachmentRemove')}
          </Button>
        )}
      </View>
    </Sheet>
  )
}
