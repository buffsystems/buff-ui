/** @jsxRuntime automatic */
import { Pressable, View } from 'react-native'
import { Icon } from '../../Icon.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import type { GitState, PermissionMode } from './model.ts'
import { MODE_KEY } from './new-session.tsx'
import { variantLabel } from './variant.ts'
import { workModeLabel, type WorkMode } from './work-mode.tsx'

/**
 * One quiet line over the composer instead of a row of chips (owner's review): the model,
 * the branch with its counts, the permission mode — tap it for the session details sheet. The
 * model and its thinking mode are changed most: with `onModel` / `onVariant` each is its own
 * press in the same line and opens its picker at once, not through the details (CO-02).
 */
export function SessionContextLine({
  model,
  variant,
  git,
  mode,
  plan = false,
  work,
  disabled = false,
  onPress,
  onModel,
  onVariant,
}: {
  model?: string
  /** The model's thinking mode (#759) by its variant id; the default one is not named. */
  variant?: string
  git?: GitState
  mode?: PermissionMode
  plan?: boolean
  /** The work mode (#894): Plan and Setup are named first — it is what the agent is doing. */
  work?: WorkMode
  disabled?: boolean
  onPress?: () => void
  /** The model's name opens the model picker. */
  onModel?: () => void
  /** The thinking mode opens its picker; given only when the model has modes to pick from. */
  onVariant?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const named = workModeLabel(work ?? (plan ? 'plan' : 'work'))
  const thinking = variant && (onVariant || variant !== 'default') ? variantLabel(t, variant) : ''
  const own = {
    model: model && onModel ? model : '',
    thinking: thinking && onVariant ? thinking : '',
  }
  const parts = [
    named && t(named),
    !own.model && model && (thinking && !own.thinking ? `${model} · ${thinking}` : model),
    // The mode before the branch: a long branch name is what gets cut, never the mode.
    mode && t(MODE_KEY[mode]),
    git?.branch &&
      [
        git.branch,
        git.changes.length ? `±${git.changes.length}` : '',
        git.ahead ? `↑${git.ahead}` : '',
      ]
        .filter(Boolean)
        .join(' '),
  ].filter(Boolean)
  if (parts.length === 0 && !own.model) return null
  const pick = (label: string, value: string, onPick?: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      disabled={disabled}
      onPress={onPick}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        flexShrink: 1,
        minHeight: 44,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text variant="caption" tone="fg2" numberOfLines={1} style={{ flexShrink: 1 }}>
        {value}
      </Text>
      <Icon name="chevronDown" size={12} color={c.mutedForeground} />
    </Pressable>
  )
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(4),
        paddingHorizontal: theme.space(4),
        minHeight: 44,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {own.model ? pick(t('buffcode.model'), own.model, onModel) : null}
      {own.thinking ? pick(t('buffcode.thinkingMode'), own.thinking, onVariant) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('buffcode.contextDetails')}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: 44,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 6,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text
          variant="caption"
          tone="muted"
          numberOfLines={1}
          style={{ flexShrink: 1, ...(own.model ? {} : { flex: 1 }) }}
        >
          {/* Nothing to say of the chat (a cloud one): the press is named, not a lone «›». */}
          {parts.join(' · ') || t('buffcode.contextDetails')}
        </Text>
        <Icon name="chevronRight" size={14} color={c.mutedForeground} />
      </Pressable>
    </View>
  )
}

/**
 * The way back to the latest message, shown while the timeline is scrolled up: a strip of the
 * page's own colour along the list's lower edge with the button in its middle, so the button
 * never lies on a row's text or its actions (FF-09, R2-20). A dot says something new arrived below.
 */
export function JumpToLatest({
  fresh = false,
  found = false,
  onPress,
}: {
  fresh?: boolean
  /** The strip leads to a found message the view was not taken to, not to the chat's end. */
  found?: boolean
  onPress?: () => void
}) {
  const label = found ? 'buffcode.toFound' : fresh ? 'buffcode.toLatestFresh' : 'buffcode.toLatest'
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        paddingVertical: theme.space(1),
        backgroundColor: c.background,
        borderTopWidth: 1,
        borderTopColor: c.border,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(label)}
        onPress={onPress}
        hitSlop={6}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space(1),
          height: 36,
          paddingHorizontal: theme.space(3),
          borderRadius: 18,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        {fresh && !found && (
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.primary }} />
        )}
        <Icon
          name={found ? 'search' : 'arrowDown'}
          size={16}
          color={c.mutedForeground}
          strokeWidth={2.25}
        />
        <Text variant="label" tone="muted">
          {t(label)}
        </Text>
      </Pressable>
    </View>
  )
}

/** In place of the composer while a dock waits for the person's answer. */
export function WaitingAboveNote() {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        padding: theme.space(3),
        paddingHorizontal: theme.space(4),
      }}
    >
      <Icon name="info" size={16} color={theme.colors.mutedForeground} />
      <Text variant="caption" tone="muted" style={{ flex: 1 }}>
        {t('buffcode.waitingAbove')}
      </Text>
    </View>
  )
}

/** A subagent's session (#753): the parent session answers, here one only reads. */
export function ReadOnlyNote() {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        padding: theme.space(3),
        paddingHorizontal: theme.space(4),
      }}
    >
      <Icon name="eye" size={16} color={theme.colors.mutedForeground} />
      <Text variant="caption" tone="muted" style={{ flex: 1 }}>
        {t('buffcode.subagentReadOnly')}
      </Text>
    </View>
  )
}
