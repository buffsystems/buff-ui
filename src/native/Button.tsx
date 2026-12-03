/** @jsxRuntime automatic */
import { Pressable, View, type ViewStyle } from 'react-native'
import { notePressed } from './opener.ts'
import { Icon } from './Icon.tsx'
import type { IconName } from './icons.ts'
import { Spinner } from './Spinner.tsx'
import { Text } from './Text.tsx'
import { useTheme, type NativeTheme } from './theme.tsx'

export type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps {
  /** ONE primary per screen, outline for the rest, ghost for low-weight actions. `danger` is
   *  a stop or a reject on a screen — outlined in red; the filled `destructive` is kept for
   *  the confirmation that follows it. */
  variant?: ButtonVariant
  size?: ButtonSize
  leadingIcon?: IconName
  trailingIcon?: IconName
  /** Busy: a spinner replaces the leading icon and the button is disabled. */
  loading?: boolean
  disabled?: boolean
  /** Full width of its container. */
  block?: boolean
  onPress?: () => void
  children: string
  accessibilityLabel?: string
  style?: ViewStyle
}

function look(
  theme: NativeTheme,
  variant: ButtonVariant,
): { bg: string; fg: string; border: string } {
  const c = theme.colors
  switch (variant) {
    case 'primary':
      return { bg: c.primary, fg: c.primaryForeground, border: c.primary }
    case 'secondary':
      return { bg: c.secondary, fg: c.secondaryForeground, border: c.secondary }
    case 'ghost':
      return { bg: 'transparent', fg: c.foreground, border: 'transparent' }
    case 'destructive':
      return { bg: c.destructive, fg: c.destructiveForeground, border: c.destructive }
    case 'danger':
      return { bg: c.card, fg: c.destructive, border: c.destructive }
    default:
      return { bg: c.card, fg: c.foreground, border: c.borderStrong }
  }
}

/** A busy button stays bright — it is working; only an unavailable one dims. */
export function buttonOpacity(s: {
  disabled: boolean
  loading: boolean
  pressed: boolean
}): number {
  if (s.disabled) return 0.55
  if (s.loading) return 1
  return s.pressed ? 0.8 : 1
}

const HEIGHT: Record<ButtonSize, number> = { sm: 36, md: 44, lg: 52 }
const FONT: Record<ButtonSize, number> = { sm: 13, md: 15, lg: 16 }

export function Button({
  variant = 'outline',
  size = 'md',
  leadingIcon,
  trailingIcon,
  loading = false,
  disabled = false,
  block = false,
  onPress,
  children,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const theme = useTheme()
  // A filled button that cannot be pressed turns quiet, as the icon button does (C1-18): a pale
  // tint of the accent with white words reads as «something is on». A busy one stays bright.
  const quiet = disabled && !loading && variant === 'primary'
  const { bg, fg, border } = quiet
    ? { bg: theme.colors.secondary, fg: theme.colors.mutedForeground, border: theme.colors.border }
    : look(theme, variant)
  const inactive = disabled || loading
  const iconSize = size === 'sm' ? 16 : 18
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? children}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      // Noted as the control pressed last: an overlay it opens gives the focus back to it.
      onPress={(e) => (notePressed(e.currentTarget), onPress?.())}
      style={({ pressed }) => [
        {
          height: HEIGHT[size],
          paddingHorizontal: size === 'sm' ? theme.space(3) : theme.space(4),
          borderRadius: theme.radius.md,
          borderWidth: 1,
          borderColor: border,
          backgroundColor: bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.space(2),
          // `auto` follows the parent's alignItems: centred in a centred column, sized by its
          // text in a row, full width in a plain column (the phone's default).
          alignSelf: block ? 'stretch' : 'auto',
          opacity: quiet ? 1 : buttonOpacity({ disabled, loading, pressed }),
        },
        style,
      ]}
    >
      {loading ? (
        <Spinner color={fg} />
      ) : (
        leadingIcon && <Icon name={leadingIcon} size={iconSize} color={fg} />
      )}
      <Text
        variant="label"
        numberOfLines={1}
        style={{
          color: fg,
          fontSize: FONT[size],
          lineHeight: FONT[size] + 4,
          fontWeight: '500',
          flexShrink: 1,
        }}
      >
        {children}
      </Text>
      {trailingIcon && <Icon name={trailingIcon} size={iconSize} color={fg} />}
    </Pressable>
  )
}

/** A square icon-only button; always carries a label for the screen reader. */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'ghost',
  size = 'md',
  disabled = false,
  round = false,
}: {
  icon: IconName
  label: string
  onPress?: () => void
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  /** A circle, not a rounded square: in a pill-shaped container (#1072). */
  round?: boolean
}) {
  const theme = useTheme()
  // A filled button that cannot be pressed turns quiet (C1-18): a pale tint of the accent
  // with a white icon reads as «something is on», not as «nothing to send».
  const quiet = disabled && variant === 'primary'
  const { bg, fg, border } = quiet
    ? { bg: theme.colors.secondary, fg: theme.colors.mutedForeground, border: theme.colors.border }
    : look(theme, variant)
  const side = HEIGHT[size]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      // Noted as the control pressed last: an overlay it opens gives the focus back to it.
      onPress={(e) => (notePressed(e.currentTarget), onPress?.())}
      hitSlop={4}
      style={({ pressed }) => ({
        width: side,
        height: side,
        borderRadius: round ? side / 2 : theme.radius.md,
        borderWidth: 1,
        borderColor: border,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: quiet ? 1 : disabled ? 0.55 : pressed ? 0.8 : 1,
      })}
    >
      <View>
        <Icon name={icon} size={size === 'sm' ? 16 : 20} color={fg} />
      </View>
    </Pressable>
  )
}
