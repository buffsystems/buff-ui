/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { notePressed } from './opener.ts'
import { Pressable, View } from 'react-native'
import { Icon } from './Icon.tsx'
import type { IconName } from './icons.ts'
import { Text } from './Text.tsx'
import { useTheme } from './theme.tsx'

/**
 * A list row: leading slot, title + subtitle, trailing slot, a chevron when it navigates.
 * The touch target is the theme's floor; rows separate with a hairline inside `RowGroup`.
 * Buttons of their own go in `actions`, beside the row's press — never inside it: a button in a
 * button is one element to a screen reader, its inner button out of reach.
 */
export function Row({
  leading,
  icon,
  title,
  subtitle,
  marked,
  trailing,
  actions,
  chevron = false,
  onPress,
  disabled = false,
  destructive = false,
  lines = 1,
  subtitleLines = 2,
  label,
  footnote,
  footnoteTone = 'muted',
}: {
  leading?: ReactNode
  icon?: IconName
  title: string
  subtitle?: string
  /** The subtitle in pieces, some of them marked: a found word among the words around it. */
  marked?: { text: string; strong?: boolean }[]
  trailing?: ReactNode
  /** The row's own buttons, after the pressable part. */
  actions?: ReactNode
  chevron?: boolean
  onPress?: () => void
  disabled?: boolean
  destructive?: boolean
  /** Lines of the title before it truncates. */
  lines?: number
  /** How many lines the subtitle may take before it is cut. */
  subtitleLines?: number
  /** What a screen reader says, when the title alone does not say what the row does. */
  label?: string
  /** One more line under the subtitle (#916): a fact of its own, not cut by the subtitle's two lines. */
  footnote?: string
  footnoteTone?: 'muted' | 'destructive'
}) {
  const theme = useTheme()
  const titleTone = destructive ? 'destructive' : 'fg'
  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(3),
        minHeight: theme.touch + 8,
        paddingHorizontal: theme.space(4),
        paddingVertical: theme.space(2),
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {leading ?? (icon && <Icon name={icon} size={20} color={theme.colors.mutedForeground} />)}
      <View style={{ flex: 1, gap: 2 }}>
        <Text tone={titleTone} numberOfLines={lines}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="caption" tone="muted" numberOfLines={subtitleLines}>
            {marked
              ? marked.map((part, i) =>
                  part.strong ? (
                    <Text
                      key={i}
                      variant="caption"
                      style={{ color: theme.colors.foreground, fontWeight: '600' }}
                    >
                      {part.text}
                    </Text>
                  ) : (
                    part.text
                  ),
                )
              : subtitle}
          </Text>
        )}
        {footnote && (
          <Text variant="caption" tone={footnoteTone} numberOfLines={2}>
            {footnote}
          </Text>
        )}
      </View>
      {trailing}
      {/* One row, one way on: with buttons of its own the row needs no chevron as well. */}
      {chevron && !actions && (
        <Icon name="chevronRight" size={18} color={theme.colors.mutedForeground} />
      )}
    </View>
  )
  const action = actions && (
    <View style={{ flexDirection: 'row', gap: 2, paddingRight: theme.space(2) }}>{actions}</View>
  )
  if (!onPress)
    return action ? (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>{body}</View>
        {action}
      </View>
    ) : (
      body
    )
  const said = [subtitle, footnote].filter(Boolean).join(', ')
  const press = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      // The press is one element to a screen reader, and what is drawn inside it is not read by
      // itself (#965): the second line — an install's state, say — is the element's value.
      {...(said ? { 'aria-valuetext': said } : {})}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={(e) => (notePressed(e.currentTarget), onPress())}
      style={({ pressed }) => ({ backgroundColor: pressed ? theme.colors.muted : 'transparent' })}
    >
      {body}
    </Pressable>
  )
  if (!action) return press
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ flex: 1 }}>{press}</View>
      {action}
    </View>
  )
}

/** The heading of a settings-like section: over a RowGroup, a switch, a field. */
export function SectionTitle({ children }: { children: string }) {
  const theme = useTheme()
  return (
    <Text
      variant="caption"
      tone="muted"
      style={{ paddingHorizontal: theme.space(4), textTransform: 'uppercase', letterSpacing: 0.5 }}
    >
      {children}
    </Text>
  )
}

/** Rows inside one card with hairlines between them. */
export function RowGroup({
  children,
  title,
}: {
  children: ReactNode[] | ReactNode
  title?: string
}) {
  const theme = useTheme()
  const items = Array.isArray(children) ? children.filter(Boolean) : [children]
  return (
    <View style={{ gap: theme.space(2) }}>
      {title && <SectionTitle>{title}</SectionTitle>}
      <View
        style={{
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.card,
          overflow: 'hidden',
          ...theme.raised,
        }}
      >
        {items.map((child, i) => (
          <View
            key={i}
            style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: theme.colors.border }}
          >
            {child}
          </View>
        ))}
      </View>
    </View>
  )
}
