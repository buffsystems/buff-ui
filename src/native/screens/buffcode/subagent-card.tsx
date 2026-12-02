/** @jsxRuntime automatic */
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Animated, Pressable, View, type LayoutChangeEvent } from 'react-native'
import { StatusDot } from '../../Badge.tsx'
import { Icon } from '../../Icon.tsx'
import { Prose } from '../../Prose.tsx'
import { useStickyScroll } from '../../sticky-scroll.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import type { ToolStatus } from './model.ts'
import { statusTone } from './tool-parts.tsx'

/** A subagent's result as the tool returns it: one outer wrapper tag, if any, is not for people. */
export function subagentMarkdown(output: string): string {
  const m = /^\s*<([A-Za-z_][\w-]*)(?:\s[^>]*)?>\s*([\s\S]*?)\s*<\/\1>\s*$/.exec(output)
  return (m ? m[2]! : output).trim()
}

type Host = ComponentRef<typeof View>

/**
 * Where the card's head stands while the chat scrolls through its opened result (#1057): at the
 * card's top, then at the top of the view, then held at the card's bottom edge.
 */
function useStickyHead(open: boolean) {
  const frame = useStickyScroll()
  const card = useRef<ComponentRef<typeof View>>(null)
  const [box, setBox] = useState<{ top: number; height: number; head: number } | null>(null)
  const head = useRef(0)
  const measure = () => {
    const content = frame?.content() as Parameters<Host['measureLayout']>[0] | undefined
    const node = card.current
    // A renderer without layout (tests, the web preview) leaves the head where it is.
    if (!open || !content || typeof node?.measureLayout !== 'function') return
    node.measureLayout(
      content,
      (_x: number, top: number, _w: number, height: number) =>
        setBox({ top, height, head: head.current }),
      () => undefined,
    )
  }
  // The card's place in the chat moves whenever the content above it changes size.
  useEffect(measure, [open, frame])
  const range = box ? Math.max(0, box.height - box.head) : 0
  const shift =
    frame && box && open && range > 0
      ? frame.y.interpolate({
          inputRange: [box.top, box.top + range],
          outputRange: [0, range],
          extrapolate: 'clamp',
        })
      : 0
  return {
    card,
    shift,
    onCard: () => measure(),
    onHead: (e: LayoutChangeEvent) => {
      head.current = e.nativeEvent.layout.height
    },
  }
}

/**
 * A subagent's call (#753, #1057): who, what, how it goes. Folded at first; its head folds and
 * opens the result, and sticks at the top of the view while the result scrolls past.
 * «Подробнее» under it opens the subagent's own chat.
 */
export function SubagentCard({
  title,
  agent,
  status,
  output,
  background = false,
  onOpen,
}: {
  title: string
  agent?: string
  status: ToolStatus
  output?: string
  background?: boolean
  onOpen?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const [open, setOpen] = useState(false)
  const markdown = output ? subagentMarkdown(output) : ''
  const sticky = useStickyHead(open && !!markdown)
  const head = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        minHeight: 44,
        paddingHorizontal: theme.space(3),
        paddingVertical: theme.space(1),
      }}
    >
      <StatusDot tone={statusTone(status)} pulse={status === 'running'} />
      <Icon name="bot" size={16} color={theme.colors.mutedForeground} />
      <View style={{ flex: 1 }}>
        <Text variant="label" numberOfLines={1}>
          {agent ?? t('buffcode.subagentDefault')}
          {background ? ` · ${t('buffcode.subagentInBackground')}` : ''}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={2}>
          {title}
        </Text>
      </View>
      {markdown ? (
        <Icon
          name={open ? 'chevronDown' : 'chevronRight'}
          size={16}
          color={theme.colors.mutedForeground}
        />
      ) : null}
    </View>
  )
  return (
    <View style={{ gap: theme.space(1), alignItems: 'flex-start' }}>
      <View
        ref={sticky.card}
        onLayout={sticky.onCard}
        style={{
          alignSelf: 'stretch',
          borderRadius: theme.radius.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.muted,
          overflow: 'hidden',
        }}
      >
        <Animated.View
          onLayout={sticky.onHead}
          style={{
            zIndex: 1,
            borderRadius: theme.radius.md,
            backgroundColor: theme.colors.muted,
            transform: [{ translateY: sticky.shift }],
            ...(open && markdown
              ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border }
              : {}),
          }}
        >
          {markdown ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${agent ?? t('buffcode.subagentDefault')}: ${title}`}
              accessibilityState={{ expanded: open }}
              onPress={() => setOpen((v) => !v)}
            >
              {head}
            </Pressable>
          ) : (
            head
          )}
        </Animated.View>
        {markdown && open ? (
          <View style={{ paddingHorizontal: theme.space(3), paddingVertical: theme.space(3) }}>
            <Prose markdown={markdown} />
          </View>
        ) : null}
      </View>
      {onOpen ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('buffcode.subagentOpen')}
          onPress={onOpen}
          hitSlop={8}
          style={({ pressed }) => ({
            minHeight: 32,
            justifyContent: 'center',
            paddingHorizontal: theme.space(1),
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text variant="caption" style={{ color: theme.colors.primary }}>
            {t('buffcode.subagentMore')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
