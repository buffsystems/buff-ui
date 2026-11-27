/** @jsxRuntime automatic */
// A message the transcript holds only the start of (#969, W14; the machine clips long texts and
// tool outputs): a press asks for it whole and shows it in place.
import { createContext, useContext, useState } from 'react'
import { Button } from '../Button.tsx'
import { toast } from '../toast.ts'
import { useChatHost } from './host.tsx'

export type Whole = (message: string) => Promise<void>

/** The open chat's way to ask a message whole: steps read it wherever they are drawn. */
export const WholeMessage = createContext<Whole | null>(null)

export function ShowWhole({ message, whole }: { message: string; whole?: Whole | null }) {
  const { t } = useChatHost()
  const fromChat = useContext(WholeMessage)
  const ask = whole ?? fromChat
  const [busy, setBusy] = useState(false)
  if (!ask) return null
  return (
    <Button
      variant="ghost"
      size="sm"
      className="self-start"
      loading={busy}
      onClick={() => {
        setBusy(true)
        ask(message).then(
          () => setBusy(false),
          () => {
            setBusy(false)
            toast(t('chat.showWholeFailed'), 'error')
          },
        )
      }}
    >
      {t('chat.showWhole')}
    </Button>
  )
}
