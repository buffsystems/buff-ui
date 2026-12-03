/** @jsxRuntime automatic */
import { IconButton } from '../../Button.tsx'
import { useT } from '../../theme.tsx'

/**
 * The composer's one action at its end, a circle in the composer's pill (#1072). While the agent
 * runs it says what a press does: «stop» while the box is empty, «В очередь» once there is
 * something to send — the message waits for the end of the turn (#812, CO-07). «Стоп» never
 * stands under the person's text: that press would end the answer (C6-01, C7-04).
 */
export function SendAction({
  running,
  typed,
  canSend,
  sending,
  disabled,
  onSend,
  onStop,
}: {
  running: boolean
  typed: boolean
  canSend: boolean
  sending: boolean
  disabled: boolean
  onSend?: () => void
  onStop?: () => void
}) {
  const t = useT()
  const stop = running && (!typed || disabled)
  // The filled circle is the one live action: stop while it runs, else the send or the queue.
  const [icon, label, onPress, off] = stop
    ? (['square', t('buffcode.stop'), onStop, disabled] as const)
    : running
      ? (['clock', t('buffcode.queue'), onSend, !canSend || sending] as const)
      : (['send', t('common.send'), onSend, !canSend] as const)
  return (
    <IconButton
      icon={icon}
      label={label}
      {...(onPress ? { onPress } : {})}
      variant="primary"
      size="sm"
      round
      disabled={off}
    />
  )
}
