/** @jsxRuntime automatic */
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { IconButton } from './Button.tsx'
import { chatWords } from '../shared/chat/dictionary.ts'
import { useLocale, useT } from './theme.tsx'

/** How long «Copied» stays before the copy icon comes back. */
const COPIED_MS = 1500

/**
 * The actions under a message (#947), as in Claude and ChatGPT: copy the whole message (its
 * Markdown) and share it (a public link, #769); rewind the chat to the person's message and
 * branch a new chat from an answer (#1159) — the words of every client. The host copies, opens
 * the link sheet, asks before a rewind; the button only says «Copied» for a moment. Without a
 * host for an action there is no button.
 */
export function MessageActions({
  onCopy,
  onShare,
  onRevert,
  onBranch,
}: {
  onCopy?: () => void
  onShare?: () => void
  onRevert?: () => void
  onBranch?: () => void
}) {
  const t = useT()
  const chat = chatWords(useLocale())
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])
  if (!onCopy && !onShare && !onRevert && !onBranch) return null
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {onCopy && (
        <IconButton
          icon={copied ? 'check' : 'copy'}
          label={t(copied ? 'message.copied' : 'message.copy')}
          size="sm"
          onPress={() => {
            onCopy()
            setCopied(true)
          }}
        />
      )}
      {onShare && (
        <IconButton icon="share" label={t('message.share')} size="sm" onPress={onShare} />
      )}
      {onRevert && (
        <IconButton icon="undo" label={chat('msg.revert')} size="sm" onPress={onRevert} />
      )}
      {onBranch && (
        <IconButton icon="gitBranch" label={chat('msg.branch')} size="sm" onPress={onBranch} />
      )}
    </View>
  )
}
