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
import { MenuButton } from '../../MenuButton.tsx'
import type { ModeView, WorkMode } from '../../../shared/composer.ts'
import { linesLabel } from '../../../shared/chat/attachment-marks.ts'

/** An attachment in the composer: a thumbnail or a file mark, the name, the upload progress. */

export function AttachmentChip({
  attachment,
  disabled = false,
  onRemove,
  onOpen,
}: {
  attachment: Attachment
  disabled?: boolean
  onRemove?: () => void
  /** A press on the chip opens the attachment (#1201). */
  onOpen?: () => void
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
      <Pressable
        {...(onOpen
          ? {
              accessibilityRole: 'button' as const,
              accessibilityLabel: t('buffcode.openAttachment', { name: attachment.name }),
              onPress: onOpen,
            }
          : { disabled: true })}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}
      >
        {attachment.mark !== undefined && <MarkNumber n={attachment.mark} />}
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
              name={
                attachment.kind === 'image'
                  ? 'image'
                  : attachment.kind === 'text' || attachment.kind === 'quote'
                    ? 'fileText'
                    : 'file'
              }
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
              : attachment.lines !== undefined
                ? linesLabel(attachment.lines, locale)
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
      </Pressable>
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

/** The number of an attachment's mark in the text (#1146): «1» for «[Картинка 1]». */
export function MarkNumber({ n, size = 18 }: { n: number; size?: number }) {
  const theme = useTheme()
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        minWidth: size,
        height: size,
        paddingHorizontal: 4,
        borderRadius: 5,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          color: theme.colors.primaryForeground,
          fontSize: Math.round(size * 0.62),
          lineHeight: size,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        }}
      >
        {n}
      </Text>
    </View>
  )
}

/** A small chip in the composer's bottom row: the model, the mode, the branch. */

export function ComposerChip({
  icon,
  label,
  accent = false,
  error = false,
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
  /** A choice the send waits for (#1074): the chip is marked as the field with the error. */
  error?: boolean
  disabled?: boolean
  onPress?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const fg = error ? c.destructiveSoftForeground : accent ? c.brandSoftForeground : c.fg2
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
        borderWidth: error ? 1 : 0,
        borderColor: c.destructive,
        backgroundColor: error ? c.destructiveSoft : accent ? c.brandSoft : c.muted,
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

/** The permission mode's icon (#760): one per mode. */
export function modeIcon(mode: PermissionMode): IconName {
  return MODE_ICON[mode]
}

/** Where the agent may act on its own (#760): the permission mode as an icon with its menu (#1072). */
export function PermissionButton({
  view,
  disabled = false,
  onPick,
}: {
  view: ModeView<PermissionMode>
  disabled?: boolean
  onPick?: (mode: PermissionMode) => void
}) {
  const theme = useTheme()
  return (
    <MenuButton
      label={view.label}
      value={view.value}
      choices={view.options.map((o) => ({ ...o, icon: modeIcon(o.id) }))}
      {...(view.value === 'full' ? { tone: theme.colors.warning } : {})}
      disabled={disabled}
      {...(onPick ? { onPick } : {})}
    />
  )
}

const WORK_ICON: Record<WorkMode, IconName> = { work: 'play', plan: 'map', setup: 'wrench' }

/** What the agent is doing (#894): the work mode as an icon with its menu (#1072). */
export function WorkButton({
  view,
  disabled = false,
  onPick,
}: {
  view: ModeView<WorkMode>
  disabled?: boolean
  onPick?: (work: WorkMode) => void
}) {
  const theme = useTheme()
  return (
    <MenuButton
      label={view.label}
      value={view.value}
      choices={view.options.map((o) => ({ ...o, icon: WORK_ICON[o.id] }))}
      // Not plain work: the accent says the agent is doing something else than the task.
      {...(view.value !== 'work' ? { tone: theme.colors.primary } : {})}
      disabled={disabled}
      {...(onPick ? { onPick } : {})}
    />
  )
}
