/** @jsxRuntime automatic */
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { StatusDot, type Tone } from '../../Badge.tsx'
import { Icon } from '../../Icon.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import type { AskedItem, AskedStatus } from '../../../shared/chat-model.ts'

const TONE: Record<AskedStatus, Tone> = {
  waiting: 'info',
  answered: 'ok',
  dismissed: 'neutral',
  broken: 'neutral',
}
const WORDS = {
  waiting: 'buffcode.askedWaiting',
  answered: 'buffcode.askedAnswered',
  dismissed: 'buffcode.askedDismissed',
  broken: 'buffcode.askedBroken',
} as const

/** One question and what the person picked under it. */
function Row({ item }: { item: AskedItem }) {
  const t = useT()
  const theme = useTheme()
  return (
    <View style={{ gap: 2 }}>
      {item.header ? (
        <Text variant="caption" tone="muted" style={{ fontWeight: '500' }}>
          {item.header}
        </Text>
      ) : null}
      <Text variant="label" tone="muted" style={{ fontWeight: '400' }}>
        {item.question}
      </Text>
      {item.answer.length > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.space(1.5) }}>
          <View style={{ paddingTop: 1 }}>
            <Icon name="check" size={16} color={theme.colors.success} />
          </View>
          <Text variant="label" style={{ flex: 1 }}>
            {item.answer.join(', ')}
            {item.own ? (
              <Text variant="label" tone="muted" style={{ fontWeight: '400' }}>
                {` · ${t('buffcode.askedOwn')}`}
              </Text>
            ) : null}
          </Text>
        </View>
      ) : (
        <Text variant="label" tone="muted" style={{ fontWeight: '400', fontStyle: 'italic' }}>
          {t('buffcode.askedNone')}
        </Text>
      )}
    </View>
  )
}

/**
 * The agent's questions in the chat (#1093): the subagent card's frame between the turn's work.
 * Answered, it is open — each question with what the person picked; skipped or still waiting,
 * it is folded to its head.
 */
export function AskedCard({ status, items }: { status: AskedStatus; items: AskedItem[] }) {
  const t = useT()
  const theme = useTheme()
  // Until the person folds or opens it, the card follows its state: open once answered.
  const [chosen, setOpen] = useState<boolean | null>(null)
  const open = chosen ?? status === 'answered'
  const about = items.flatMap((item) => item.header ?? []).join(', ')
  const opens = items.length > 0
  return (
    <View
      style={{
        alignSelf: 'stretch',
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.muted,
        overflow: 'hidden',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('buffcode.askedTitle')}: ${t(WORDS[status])}`}
        accessibilityState={{ expanded: open, disabled: !opens }}
        disabled={!opens}
        onPress={() => setOpen(!open)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space(2),
          minHeight: 44,
          paddingHorizontal: theme.space(3),
          paddingVertical: theme.space(1),
          ...(open && opens
            ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border }
            : {}),
        }}
      >
        <StatusDot tone={TONE[status]} pulse={status === 'waiting'} />
        <Icon name="circleHelp" size={16} color={theme.colors.mutedForeground} />
        <View style={{ flex: 1 }}>
          <Text variant="label" numberOfLines={1}>
            {t('buffcode.askedTitle')}
          </Text>
          {about ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {about}
            </Text>
          ) : null}
        </View>
        <Text variant="caption" tone="muted">
          {t(WORDS[status])}
        </Text>
        {opens ? (
          <Icon
            name={open ? 'chevronDown' : 'chevronRight'}
            size={16}
            color={theme.colors.mutedForeground}
          />
        ) : null}
      </Pressable>
      {open && opens ? (
        <View style={{ gap: theme.space(3), padding: theme.space(3) }}>
          {items.map((item, n) => (
            <Row key={n} item={item} />
          ))}
        </View>
      ) : null}
    </View>
  )
}
