/** @jsxRuntime automatic */
import { useEffect, useState } from 'react'
import { momentOf, momentWords, type Turn } from '../../shared/chat/index.ts'
import { useChatHost } from './host.tsx'

/** How often the words are told anew: they count minutes. */
const TICK_MS = 30_000

/**
 * When the agent last spoke or did something in the chat's last turn (#1223): «28 минут назад ·
 * 10:37». It keeps its own clock — a chat at rest is not drawn again by anything else.
 */
export function Moment({ turn }: { turn: Turn }) {
  const { locale } = useChatHost()
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), TICK_MS)
    return () => clearInterval(timer)
  }, [])
  const now = Date.now()
  const at = momentOf(turn, now)
  if (at === undefined) return null
  return (
    <time
      dateTime={new Date(at).toISOString()}
      title={new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(at)}
    >
      {momentWords(at, now, locale)}
    </time>
  )
}
