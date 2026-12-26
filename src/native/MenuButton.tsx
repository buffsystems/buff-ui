/** @jsxRuntime automatic */
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { Icon } from './Icon.tsx'
import type { IconName } from './icons.ts'
import { notePressed } from './opener.ts'
import { holdOpen, noteInside, onPressStart } from './outside-press.ts'
import { Sheet } from './Sheet.tsx'
import { Text } from './Text.tsx'
import { useAndroidReader, useTheme } from './theme.tsx'

/** One choice of a `MenuButton`: its icon, its name and what it means. */
export interface MenuChoice<Id extends string> {
  id: Id
  icon: IconName
  title: string
  hint?: string
}

/**
 * An icon that names a setting by its icon alone and opens its choices in a small menu over it
 * (#1072): the current one marked, each with a line of what it means. The name is read aloud.
 * A press anywhere else closes the menu (#1089). For TalkBack the choices come in a sheet (#1283):
 * Android gives a view that hangs outside its parent an upside-down place, and the reader can
 * neither frame such a choice nor press it.
 */
export function MenuButton<Id extends string>({
  label,
  value,
  choices,
  tone,
  disabled = false,
  onPick,
}: {
  /** What the setting is: «Режим работы». */
  label: string
  value: Id
  choices: MenuChoice<Id>[]
  /** The icon's color where the value warrants it (full access). */
  tone?: string
  disabled?: boolean
  onPick?: (id: Id) => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const reader = useAndroidReader()
  const [open, setOpen] = useState(false)
  useEffect(() => (open ? holdOpen(() => setOpen(false)) : undefined), [open])
  const current = choices.find((choice) => choice.id === value) ?? choices[0]
  if (!current) return null
  const items = choices.map((choice) => (
    <Pressable
      key={choice.id}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: choice.id === value }}
      onPress={() => (setOpen(false), choice.id !== value && onPick?.(choice.id))}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: theme.space(3),
        minHeight: 44,
        paddingVertical: 8,
        // The sheet has its own side padding.
        paddingHorizontal: reader ? 0 : 14,
        backgroundColor: pressed ? c.muted : 'transparent',
      })}
    >
      <View style={{ paddingTop: 2 }}>
        <Icon name={choice.icon} size={16} color={c.fg2} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label">{choice.title}</Text>
        {choice.hint && (
          <Text variant="caption" tone="muted">
            {choice.hint}
          </Text>
        )}
      </View>
      {choice.id === value && <Icon name="check" size={16} color={c.primary} />}
    </Pressable>
  ))
  return (
    <View {...(open ? onPressStart(noteInside) : {})}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current.title}`}
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={(e) => (notePressed(e.currentTarget), setOpen((v) => !v))}
        hitSlop={4}
        style={({ pressed }) => ({
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: open ? c.muted : 'transparent',
          opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
        })}
      >
        <Icon name={current.icon} size={18} color={tone ?? c.fg2} />
      </Pressable>
      {open && reader && (
        <Sheet title={label} onClose={() => setOpen(false)}>
          <View accessibilityRole="menu">{items}</View>
        </Sheet>
      )}
      {open && !reader && (
        <View
          accessibilityRole="menu"
          style={{
            position: 'absolute',
            bottom: 44,
            left: -theme.space(1),
            width: 268,
            borderRadius: theme.radius.lg,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.popover,
            paddingVertical: 4,
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          }}
        >
          <Text
            variant="caption"
            tone="muted"
            style={{ paddingHorizontal: 14, paddingVertical: 6 }}
          >
            {label}
          </Text>
          {items}
        </View>
      )}
    </View>
  )
}
