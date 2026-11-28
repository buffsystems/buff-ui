/** @jsxRuntime automatic */
import { useEffect, useRef } from 'react'
import { TextInput, View } from 'react-native'
import { NO_WEB_OUTLINE } from '../../Field.tsx'
import { Button, IconButton } from '../../Button.tsx'
import type { Attachment } from '../../model.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { sendOnEnter } from '../../send-key.ts'
import { Sheet } from '../../Sheet.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { AttachmentChip, ModeButton } from './composer-parts.tsx'
import type { PermissionMode } from './model.ts'
import { SubagentsButton } from './subagents.tsx'

/**
 * The composer under the timeline: attachments, the text, the chips (model, mode, agent),
 * attach / commands / send. While the agent runs the one button at the end says what a press
 * does: «stop» while the box is empty, «В очередь» in words once there is something to send — the
 * message waits for the end of the turn (#812, CO-07). Every control is disabled offline.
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
  plan = false,
  onMode,
  subagents = 0,
  onSubagents,
  onChange,
  onAttach,
  onRemoveAttachment,
  onCommands,
  onSend,
  onStop,
  commands = true,
  placeholder,
  focusKey,
}: {
  value?: string
  running?: boolean
  disabled?: boolean
  /** The text can be written and kept, a new message is not taken now (a used-up limit). */
  blocked?: boolean
  /** A message is on its way to the machine: the send waits, nothing else changes. */
  sending?: boolean
  attachments?: Attachment[]
  /** The model / mode / agent chips, built by the screen. */
  chips?: React.ReactNode
  /** The session's permission mode (#760): its icon next to the paperclip; unknown — no icon. */
  mode?: PermissionMode
  plan?: boolean
  /** The mode's icon was tapped: the session's settings open. */
  onMode?: () => void
  /** Subagents at work (#762): an icon with their count; none — no icon. */
  subagents?: number
  onSubagents?: () => void
  onChange?: (text: string) => void
  onAttach?: () => void
  onRemoveAttachment?: (id: string) => void
  onCommands?: () => void
  onSend?: () => void
  onStop?: () => void
  /** The commands button; the start screen (#994) has no chat to run a command in yet. */
  commands?: boolean
  /** The box's words when empty; the chat's own by default. */
  placeholder?: string
  /** A new value takes the focus into the box (a starter picked on the start screen, #994). */
  focusKey?: number
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  // «Стоп» shows only over an EMPTY box. With something typed the button is the send's, armed
  // or not — a send on its way (C6-01) or a used-up limit (C7-04) makes it wait or dims it,
  // and never turns it into «Стоп» under the person's text: that press would end the answer.
  const typed = value.trim().length > 0 || attachments.length > 0
  const canSend = !disabled && !blocked && !sending && typed
  const input = useRef<React.ElementRef<typeof TextInput>>(null)
  useEffect(() => {
    if (focusKey) input.current?.focus()
  }, [focusKey])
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
          borderRadius: theme.radius.lg,
          borderWidth: 1,
          // The box a person types in: its boundary is 3:1 on the page (R1-28).
          borderColor: c.controlBorder,
          backgroundColor: c.card,
          padding: theme.space(2),
          gap: theme.space(2),
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <TextInput
          ref={input}
          multiline
          editable={!disabled}
          value={value}
          onChangeText={onChange}
          // A browser with a keyboard (#964): Enter sends, Shift+Enter breaks the line.
          {...sendOnEnter(onSend, canSend)}
          placeholder={placeholder ?? t('buffcode.promptPlaceholder')}
          placeholderTextColor={c.mutedForeground}
          accessibilityLabel={placeholder ?? t('buffcode.promptPlaceholder')}
          style={{
            minHeight: 44,
            maxHeight: 120,
            paddingHorizontal: 6,
            paddingTop: 8,
            fontFamily: theme.font.sans,
            fontSize: 15,
            lineHeight: 21,
            color: c.foreground,
            ...NO_WEB_OUTLINE,
            textAlignVertical: 'top',
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {/* No handler — nothing to attach to here (#994: the start screen): no dead button. */}
          {onAttach && (
            <IconButton
              icon="paperclip"
              label={t('buffcode.attach')}
              onPress={onAttach}
              size="sm"
              disabled={disabled}
            />
          )}
          {commands && (
            <IconButton
              icon="sparkles"
              label={t('buffcode.commands')}
              onPress={onCommands}
              size="sm"
              disabled={disabled}
            />
          )}
          {mode && <ModeButton mode={mode} plan={plan} disabled={disabled} onPress={onMode} />}
          {subagents > 0 && (
            <SubagentsButton count={subagents} disabled={disabled} onPress={onSubagents} />
          )}
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              gap: 4,
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
            }}
          >
            {chips}
          </View>
          {running && (!typed || disabled) ? (
            <IconButton
              icon="square"
              label={t('buffcode.stop')}
              onPress={onStop}
              // The one live action while the answer runs: filled, not a pale tile (C2-09).
              variant="primary"
              size="sm"
              disabled={disabled}
            />
          ) : running ? (
            // Not the send arrow: the message will not go now, and the button says so.
            <Button
              variant="primary"
              size="sm"
              leadingIcon="clock"
              loading={sending}
              disabled={!canSend && !sending}
              onPress={canSend ? onSend : undefined}
            >
              {t('buffcode.queue')}
            </Button>
          ) : (
            <IconButton
              icon="send"
              label={t('common.send')}
              onPress={onSend}
              variant="primary"
              size="sm"
              disabled={!canSend}
            />
          )}
        </View>
      </View>
    </View>
  )
}

/** The attach menu: the camera, the gallery, a file. */
export function AttachSheet({
  onCamera,
  onGallery,
  onFile,
  onClose,
}: {
  onCamera?: () => void
  onGallery?: () => void
  onFile?: () => void
  onClose?: () => void
}) {
  const t = useT()
  return (
    <Sheet title={t('buffcode.attach')} onClose={onClose}>
      <RowGroup>
        <Row icon="camera" title={t('buffcode.attachCamera')} onPress={onCamera} />
        <Row icon="image" title={t('buffcode.attachGallery')} onPress={onGallery} />
        <Row icon="fileText" title={t('buffcode.attachFile')} onPress={onFile} />
      </RowGroup>
    </Sheet>
  )
}
