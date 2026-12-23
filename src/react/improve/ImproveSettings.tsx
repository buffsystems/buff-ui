/** @jsxRuntime automatic */
import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '../Button.tsx'
import { ConfirmDialog } from '../ConfirmDialog.tsx'
import { IconButton } from '../IconButton.tsx'
import { useLocale } from '../locale.tsx'
import { SettingsGroup, SettingsRow } from '../SettingsLayout.tsx'
import { Switch } from '../Switch.tsx'
import type { ImproveSentChat } from '../../shared/improve-model.ts'
import { improveWords, type ImproveWords } from '../../shared/improve-words.ts'

const stateLine = (chat: ImproveSentChat, t: ImproveWords): string =>
  chat.state === 'sending'
    ? t('sending')
    : t(chat.state === 'sent' ? 'sentOn' : 'waiting', { when: chat.when ?? '' })

/** Settings → Data → «Помочь улучшить модель» (#1237): the offer on or off, what was sent, its deletion. */
export function ImproveSettings({
  ask,
  every,
  sent,
  signedIn,
  closed = false,
  headed = false,
  confirming = false,
  onAsk,
  onPick,
  onRemove,
  onRemoveAll,
}: {
  ask: boolean
  /** The offer comes back after this many new chats. */
  every: number
  sent: ImproveSentChat[]
  signedIn: boolean
  /** Chats are not accepted now: only what was sent can be looked after. */
  closed?: boolean
  /** The page around it already carries the name: the first group goes without it. */
  headed?: boolean
  /** The question about deleting everything is open. */
  confirming?: boolean
  onAsk: (next: boolean) => void
  onPick: () => void
  onRemove: (id: string) => void
  onRemoveAll: () => void
}) {
  const t = improveWords(useLocale())
  const [asking, setAsking] = useState(confirming)
  return (
    <>
      <SettingsGroup {...(headed ? {} : { title: t('action') })}>
        <SettingsRow label={t('ask')} hint={t.every(every)}>
          <Switch checked={ask} onCheckedChange={onAsk} aria-label={t('ask')} />
        </SettingsRow>
        <SettingsRow label={t('sendChats')} hint={t(closed ? 'closed' : 'pickHint')}>
          <Button variant="outline" size="sm" disabled={closed} onClick={onPick}>
            {t('pick')}
          </Button>
        </SettingsRow>
      </SettingsGroup>
      {sent.length > 0 && (
        <SettingsGroup title={t('sentChats')} hint={signedIn ? undefined : t('noAccount')}>
          <SettingsRow label={t('sentCount', { count: sent.length })}>
            <Button variant="outline" size="sm" onClick={() => setAsking(true)}>
              {t('removeAll')}
            </Button>
          </SettingsRow>
          {sent.map((chat) => (
            <SettingsRow key={chat.id} label={chat.title} hint={stateLine(chat, t)}>
              <IconButton
                icon={Trash2}
                size="sm"
                aria-label={`${t('remove')}: ${chat.title}`}
                onClick={() => onRemove(chat.id)}
              />
            </SettingsRow>
          ))}
        </SettingsGroup>
      )}
      <ConfirmDialog
        open={asking}
        danger
        title={t('removeAllTitle')}
        message={t('removeAllText')}
        confirmLabel={t('removeAll')}
        onConfirm={() => (setAsking(false), onRemoveAll())}
        onCancel={() => setAsking(false)}
      />
    </>
  )
}
