/** @jsxRuntime automatic */
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { IconButton } from '../../Button.tsx'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import { holdOpen, noteInside, onPressStart } from '../../outside-press.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'

/** One thing to do with the open file. */
export interface FileAction {
  icon: IconName
  title: string
  off?: boolean
  onPress: () => void
}

/**
 * «⋯» of the open file (#1282): its actions by their words, in a small menu under the button. A
 * press anywhere else closes it (#1089). The button and the menu are given apart: hung from the
 * head over the file, on Android its items took no press and gave TalkBack a broken place, so the
 * menu is drawn by the view that spans the file.
 */
export function useFileMenu(
  actions: FileAction[],
  disabled = false,
): { button: ReactNode; menu: ReactNode } {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const [open, setOpen] = useState(false)
  const shown = open && !disabled && actions.length > 0
  useEffect(() => (shown ? holdOpen(() => setOpen(false)) : undefined), [shown])
  const button =
    actions.length === 0 ? null : (
      <View {...(shown ? onPressStart(noteInside) : {})}>
        <IconButton
          icon="ellipsis"
          label={t('common.more')}
          size="sm"
          disabled={disabled}
          onPress={() => setOpen((v) => !v)}
        />
      </View>
    )
  const menu = shown ? (
    <View
      {...onPressStart(noteInside)}
      accessibilityRole="menu"
      style={{
        position: 'absolute',
        // Under the head of 48.
        top: 50,
        right: theme.space(2),
        width: 248,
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
      {actions.map((action) => (
        <Pressable
          key={action.title}
          accessibilityRole="menuitem"
          accessibilityLabel={action.title}
          accessibilityState={{ disabled: !!action.off }}
          disabled={action.off}
          onPress={() => (setOpen(false), action.onPress())}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space(3),
            minHeight: 44,
            paddingHorizontal: 14,
            backgroundColor: pressed ? c.muted : 'transparent',
            opacity: action.off ? 0.5 : 1,
          })}
        >
          <Icon name={action.icon} size={16} color={c.fg2} />
          <Text variant="label">{action.title}</Text>
        </Pressable>
      ))}
    </View>
  ) : null
  return { button, menu }
}
