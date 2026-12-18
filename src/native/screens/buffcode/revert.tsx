/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Callout } from '../../Feedback.tsx'
import { Icon } from '../../Icon.tsx'
import { ConfirmSheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useTheme } from '../../theme.tsx'
import { chatWords } from '../../../shared/chat/dictionary.ts'
import {
  revertedLine,
  revertFileNote,
  revertPrompt,
  type RevertPreview,
} from '../../../shared/chat/revert.ts'

/**
 * Вопрос перед откатом чата к сообщению (#1159) — те же слова, что в окне и вебе: что пропадёт,
 * какие файлы вернутся, «Откатить», «Только переписку», «Отмена».
 */
export function RevertSheet({
  preview,
  onRevert,
  onClose,
}: {
  /** Что откат сделает с файлами, как его посчитала машина. */
  preview: RevertPreview
  /** `files` — вернуть и файлы; false — только переписку. */
  onRevert: (files: boolean) => void
  onClose: () => void
}) {
  const theme = useTheme()
  const t = chatWords(useLocale())
  const asked = revertPrompt(preview, t)
  return (
    <ConfirmSheet
      title={asked.title}
      text={asked.text}
      confirmLabel={asked.confirm}
      destructive={asked.danger}
      onConfirm={() => onRevert(true)}
      onClose={onClose}
      {...(asked.chatOnly
        ? { secondaryLabel: asked.chatOnly, onSecondary: () => onRevert(false) }
        : {})}
    >
      {asked.chatOnly && (
        <View style={{ gap: theme.space(1), paddingTop: theme.space(2) }}>
          {preview.files.map((file) => {
            const note = revertFileNote(file, t)
            return (
              <View
                key={file.path}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.space(2),
                  paddingVertical: theme.space(1.5),
                  paddingHorizontal: theme.space(2),
                  borderRadius: theme.radius.sm,
                  backgroundColor: theme.colors.muted,
                }}
              >
                <Icon name="file" size={16} color={theme.colors.fg2} />
                <Text variant="mono" numberOfLines={1} style={{ flex: 1 }}>
                  {file.path}
                </Text>
                {note && (
                  <Text variant="caption" tone={file.external ? 'warning' : 'muted'}>
                    {note}
                  </Text>
                )}
              </View>
            )
          })}
        </View>
      )}
    </ConfirmSheet>
  )
}

/** Полоса над полем ввода после отката (#1159): что вернулось и «Вернуть как было». */
export function RevertedBar({ files, onBringBack }: { files: number; onBringBack: () => void }) {
  const locale = useLocale()
  const t = chatWords(locale)
  return (
    <Callout
      tone="info"
      icon="undo"
      title={revertedLine(files, t, locale)}
      action={
        <Button size="sm" variant="outline" onPress={onBringBack}>
          {t('reverted.back')}
        </Button>
      }
    />
  )
}
