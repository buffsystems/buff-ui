/** @jsxRuntime automatic */
import { Image, Pressable, View } from 'react-native'
import { IconButton } from '../../Button.tsx'
import { sizeLabel } from '../../download.ts'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import type { Attachment } from '../../model.ts'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import type { PermissionMode } from './model.ts'
import { MODE_KEY } from './new-session.tsx'

/** An attachment in the composer: a thumbnail or a file mark, the name, the upload progress. */

export function AttachmentChip({
  attachment,
  disabled = false,
  onRemove,
}: {
  attachment: Attachment
  disabled?: boolean
  onRemove?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const theme = useTheme()
  const c = theme.colors
  const uploading = attachment.progress !== undefined && attachment.progress < 1
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 8,
        paddingRight: 2,
        height: 40,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.muted,
        maxWidth: 220,
      }}
    >
      {attachment.preview ? (
        // The picture itself, not an icon of a picture (R2-12).
        <Image
          source={{ uri: attachment.preview }}
          accessibilityIgnoresInvertColors
          style={{ width: 26, height: 26, borderRadius: 6 }}
        />
      ) : (
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 6,
            backgroundColor: attachment.kind === 'image' ? c.primary : c.muted2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon
            name={attachment.kind === 'image' ? 'image' : 'fileText'}
            size={14}
            color={attachment.kind === 'image' ? '#fff' : c.mutedForeground}
          />
        </View>
      )}
      <View style={{ flexShrink: 1 }}>
        <Text variant="caption" numberOfLines={1}>
          {attachment.name}
        </Text>
        <Text variant="caption" tone="muted" style={{ fontSize: 10, lineHeight: 12 }}>
          {uploading
            ? t('buffcode.uploading', { percent: Math.round((attachment.progress ?? 0) * 100) })
            : sizeLabel(attachment.size, locale)}
        </Text>
        {uploading && (
          <View style={{ height: 2, backgroundColor: c.muted2, borderRadius: 2, marginTop: 2 }}>
            <View
              style={{
                width: `${Math.round((attachment.progress ?? 0) * 100)}%`,
                height: 2,
                backgroundColor: c.primary,
                borderRadius: 2,
              }}
            />
          </View>
        )}
      </View>
      <IconButton
        icon="x"
        label={t('buffcode.removeAttachment')}
        onPress={onRemove}
        size="sm"
        disabled={disabled}
      />
    </View>
  )
}

/** A small chip in the composer's bottom row: the model, the mode, the branch. */

export function ComposerChip({
  icon,
  label,
  accent = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  chevron = false,
}: {
  icon?: Parameters<typeof Icon>[0]['name']
  label: string
  /** A picker behind the chip (#994): the down arrow says it opens a choice. */
  chevron?: boolean
  /** What a screen reader says when the label alone does not tell what the chip is for. */
  accessibilityLabel?: string
  accent?: boolean
  disabled?: boolean
  onPress?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const fg = accent ? c.brandSoftForeground : c.fg2
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      // 28 + 2×8 = 44: the touch target (review m8).
      hitSlop={8}
      style={({ pressed }) => ({
        flexShrink: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: 28,
        paddingHorizontal: 8,
        borderRadius: theme.radius.full,
        backgroundColor: accent ? c.brandSoft : c.muted,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      })}
    >
      {icon && <Icon name={icon} size={12} color={fg} />}
      <Text
        variant="caption"
        style={{ color: fg, fontWeight: '500', flexShrink: 1 }}
        numberOfLines={1}
      >
        {label}
      </Text>
      {chevron && <Icon name="chevronDown" size={12} color={fg} />}
    </Pressable>
  )
}

const MODE_ICON: Record<PermissionMode, IconName> = {
  ask: 'shieldQuestion',
  edit: 'pencil',
  full: 'shieldAlert',
  custom: 'slidersHorizontal',
}

/** The permission mode's icon (#760): one per mode; in the plan — the plan's own. */
export function modeIcon(mode: PermissionMode, plan: boolean): IconName {
  return plan ? 'map' : MODE_ICON[mode]
}

/** The permission mode in the composer's bottom row (#760): its icon; a tap opens the settings. */
export function ModeButton({
  mode,
  plan = false,
  disabled = false,
  onPress,
}: {
  mode: PermissionMode
  plan?: boolean
  disabled?: boolean
  onPress?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const name = plan ? `${t('buffcode.plan')} · ${t(MODE_KEY[mode])}` : t(MODE_KEY[mode])
  const fg = mode === 'full' && !plan ? c.warning : c.fg2
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('buffcode.permissionMode')}: ${name}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: theme.radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
      })}
    >
      <Icon name={modeIcon(mode, plan)} size={16} color={fg} />
    </Pressable>
  )
}
