/** @jsxRuntime automatic */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Keyboard, TextInput, View } from 'react-native'
import { NO_WEB_OUTLINE } from '../../Field.tsx'
import { useKeyboardHidden } from '../../keyboard.ts'
import { IconButton } from '../../Button.tsx'
import type { Attachment } from '../../model.ts'
import { sendOnEnter } from '../../send-key.ts'
import { useT, useTheme } from '../../theme.tsx'
import { AttachmentChip, PermissionButton, WorkButton } from './composer-parts.tsx'
import type { ModeView, WorkMode } from '../../../shared/composer.ts'
import { SendAction } from './composer-send.tsx'
import type { PermissionMode } from './model.ts'
import { SubagentsButton } from './subagents.tsx'

/** What the box takes: its text, files, state, the chips and icons of its row, its actions. */
export interface ComposerProps {
  value?: string
  running?: boolean
  disabled?: boolean
  /** The text can be written and kept, a new message is not taken now (a used-up limit). */
  blocked?: boolean
  /** A message is on its way to the machine: the send waits, nothing else changes. */
  sending?: boolean
  attachments?: Attachment[]
  /** The chips of the opened composer's row (the model's), drawn by `ChatComposer`. */
  chips?: React.ReactNode
  /** The permission mode (#760): its icon beside «+», its menu on a press; unknown — none. */
  mode?: ModeView<PermissionMode>
  onModePick?: (mode: PermissionMode) => void
  /** The work mode (#894): its icon beside «+» where the machine offers more than plain work. */
  work?: ModeView<WorkMode>
  onWorkPick?: (work: WorkMode) => void
  /** Subagents at work (#762): an icon with their count; none — no icon. */
  subagents?: number
  onSubagents?: () => void
  onChange?: (text: string) => void
  /** «+»: what can be added to the message — files, a command (`AttachSourceSheet`). */
  onAttach?: () => void
  onRemoveAttachment?: (id: string) => void
  onSend?: () => void
  onStop?: () => void
  /** The box's words when empty; the chat's own by default. */
  placeholder?: string
  /** A new value takes the focus into the box (a starter picked on the start screen, #994). */
  focusKey?: number
  /** Always opened: the start screen (#994), where the composer is the page's one task. */
  opened?: boolean
}

/**
 * The box of the chat's composer (#1072) — screens use `ChatComposer` (#1074), which fills its row.
 * At rest it is one line — «+», the box, the action — as the phone's chats keep it; in use (the box
 * focused, or something written or attached) the box opens over a row of «+», the icons, the chips
 * and the action. Every control is disabled offline.
 */
export function Composer({
  value = '',
  running = false,
  disabled = false,
  blocked = false,
  sending = false,
  attachments = [],
  chips,
  mode,
  onModePick,
  work,
  onWorkPick,
  subagents = 0,
  onSubagents,
  onChange,
  onAttach,
  onRemoveAttachment,
  onSend,
  onStop,
  placeholder,
  focusKey,
  opened = false,
}: ComposerProps) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const typed = value.trim().length > 0 || attachments.length > 0
  const canSend = !disabled && !blocked && !sending && typed
  const input = useRef<React.ElementRef<typeof TextInput>>(null)
  const [focused, setFocused] = useState(false)
  const open = opened || focused || typed
  // The link dropping for a moment while the person writes (#1088): the box they write in stays
  // as it is — iOS takes the focus and the keyboard from a box that stops being editable, Android
  // from one that fades. The send is what waits.
  const writable = !disabled || focused
  useEffect(() => {
    if (focusKey) input.current?.focus()
  }, [focusKey])
  // The keyboard put away is the box left: the composer folds back to its line.
  useKeyboardHidden(useCallback(() => input.current?.blur(), []))
  // No handler — nothing to attach to here: no dead button.
  const plus = onAttach && (
    <IconButton
      icon="plus"
      label={t('cabinet.add')}
      // The sheet it opens stands where the keyboard was: the keyboard goes first.
      onPress={() => (Keyboard.dismiss(), onAttach())}
      size="sm"
      round
      disabled={disabled}
    />
  )
  const action = (
    <SendAction
      running={running}
      typed={typed}
      canSend={canSend}
      sending={sending}
      disabled={disabled}
      {...(onSend ? { onSend } : {})}
      {...(onStop ? { onStop } : {})}
    />
  )
  return (
    <View style={{ padding: theme.space(3), gap: theme.space(2) }}>
      {attachments.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {attachments.map((a) => (
            <AttachmentChip
              key={a.id}
              attachment={a}
              // Going up with a message, a file is that message's (C7-02): its «✕» would take
              // the chip away and send the file all the same.
              disabled={disabled || sending}
              onRemove={() => onRemoveAttachment?.(a.id)}
            />
          ))}
        </View>
      )}
      <View
        style={{
          // At rest a pill, opened a box: the same edge, the same fill.
          borderRadius: open ? theme.radius.lg : theme.radius.full,
          borderWidth: 1,
          // The box a person types in: its boundary is 3:1 on the page (R1-28).
          borderColor: c.controlBorder,
          backgroundColor: c.card,
          padding: theme.space(open ? 2 : 1),
          gap: theme.space(2),
          opacity: writable ? 1 : 0.6,
        }}
      >
        {/* The box keeps its place in the tree as the composer opens: the focus stays in it. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {!open && plus}
          <TextInput
            ref={input}
            multiline
            editable={writable}
            value={value}
            onChangeText={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            // A browser with a keyboard (#964): Enter sends, Shift+Enter breaks the line.
            {...sendOnEnter(onSend, canSend)}
            placeholder={placeholder ?? t('buffcode.promptPlaceholder')}
            placeholderTextColor={c.mutedForeground}
            accessibilityLabel={placeholder ?? t('buffcode.promptPlaceholder')}
            style={{
              flex: 1,
              // A sent message empties the box, and iOS keeps it as tall as the text it held
              // (#1134): an empty box is its one line, told outright.
              ...(value === '' ? { height: open ? 44 : 36 } : {}),
              minHeight: open ? 44 : 36,
              maxHeight: open ? 120 : 36,
              paddingHorizontal: 6,
              paddingTop: open ? 8 : 7,
              fontFamily: theme.font.sans,
              fontSize: 15,
              lineHeight: 21,
              color: c.foreground,
              ...NO_WEB_OUTLINE,
              textAlignVertical: 'top',
            }}
          />
          {!open && subagents > 0 && (
            <SubagentsButton count={subagents} disabled={disabled} onPress={onSubagents} />
          )}
          {!open && action}
        </View>
        {open && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {plus}
            {work && (
              <WorkButton
                view={work}
                disabled={disabled || !!work.disabled}
                {...(onWorkPick ? { onPick: onWorkPick } : {})}
              />
            )}
            {mode && (
              <PermissionButton
                view={mode}
                disabled={disabled}
                {...(onModePick ? { onPick: onModePick } : {})}
              />
            )}
            {subagents > 0 && (
              <SubagentsButton count={subagents} disabled={disabled} onPress={onSubagents} />
            )}
            <View style={{ flex: 1, flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>{chips}</View>
            {action}
          </View>
        )}
      </View>
    </View>
  )
}
