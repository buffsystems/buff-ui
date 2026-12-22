/** @jsxRuntime automatic */
import { Eye, GitBranch, Plus, X } from 'lucide-react'
import { Button } from '../Button.tsx'
import { Callout } from '../Callout.tsx'
import { IconButton } from '../IconButton.tsx'
import { chatWords } from '../../shared/chat/index.ts'
import { useLocale } from '../locale.tsx'

export interface ClaudeChatNoteProps {
  /** The person closed the explanation: one line stays, with the same two actions. */
  hidden?: boolean
  /** Closes the explanation; absent — it cannot be closed. */
  onHide?: () => void
  /** A branch of the whole chat: a chat of this app with the same history. */
  onBranch?: () => void
  /** The branch is on its way: its button waits. */
  branching?: boolean
  onNewChat?: () => void
}

/**
 * In place of the composer of a chat started in Claude Code (autonomous-dev/cloud-front#1198) — the
 * web's and the window's side of the phone's note, in the same words: the chat is followed here and
 * continued only there; to go on here one makes a branch or starts a new chat. Closed, it is one line.
 */
export function ClaudeChatNote({
  hidden = false,
  onHide,
  onBranch,
  branching = false,
  onNewChat,
}: ClaudeChatNoteProps) {
  const t = chatWords(useLocale())
  if (hidden)
    return (
      <Callout
        compact
        icon={Eye}
        className="w-full"
        action={
          <span className="inline-flex items-center gap-1">
            {onBranch && (
              <IconButton
                icon={GitBranch}
                size="xs"
                aria-label={t('claude.chatBranch')}
                disabled={branching}
                onClick={onBranch}
              />
            )}
            {onNewChat && (
              <IconButton
                icon={Plus}
                size="xs"
                aria-label={t('claude.chatNew')}
                onClick={onNewChat}
              />
            )}
          </span>
        }
      >
        {t('claude.chatShort')}
      </Callout>
    )
  return (
    <Callout
      icon={Eye}
      className="w-full"
      title={t('claude.chatTitle')}
      action={
        <span className="inline-flex flex-wrap items-center gap-2">
          {onBranch && (
            <Button
              size="sm"
              variant="outline"
              leadingIcon={GitBranch}
              loading={branching}
              onClick={onBranch}
            >
              {t('claude.chatBranch')}
            </Button>
          )}
          {onNewChat && (
            <Button size="sm" variant="ghost" onClick={onNewChat}>
              {t('claude.chatNew')}
            </Button>
          )}
          {onHide && (
            <IconButton icon={X} size="xs" aria-label={t('claude.chatHide')} onClick={onHide} />
          )}
        </span>
      }
    >
      {t('claude.chatText')}
    </Callout>
  )
}
