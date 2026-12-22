/** @jsxRuntime automatic */
/*
  A new chat on its way (#1218). Between «send» and the chat the phone uploads the files and waits
  for the machine, for seconds or for minutes: the form left standing with a dead button read as a
  hang. This says what goes on now, how much of the files is up and how long it has taken.
*/
import '../../strings/sending.ts'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { ProgressBar } from '../../Download.tsx'
import { Icon } from '../../Icon.tsx'
import { Spinner } from '../../Spinner.tsx'
import type { Attachment } from '../../model.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'

/** What goes on now, in the order it goes: the files, a sleeping cloud machine, the chat. */
export type SendingPhase = 'files' | 'waking' | 'chat'

export interface SendingProps {
  phase: SendingPhase
  /** Where the message goes: the machine's name. */
  name: string
  /** When «send» was pressed, ms: the timer counts from it through every step. */
  since: number
  /** The message's files: how many, how many are up, the share of them all that is up (0–1). */
  files?: SendingFiles
}

export interface SendingFiles {
  total: number
  sent: number
  share: number
}

/** The staged files as the step shows them: a big file's share weighs as much as it is big. */
export function sendingFiles(staged: readonly Attachment[]): SendingFiles | undefined {
  if (!staged.length) return undefined
  const size = (a: Attachment) => Math.max(1, a.size ?? 1)
  const whole = staged.reduce((n, a) => n + size(a), 0)
  const up = staged.reduce((n, a) => n + size(a) * (a.progress ?? 0), 0)
  return {
    total: staged.length,
    sent: staged.filter((a) => (a.progress ?? 0) >= 1).length,
    share: up / whole,
  }
}

/** «0:07», «1:42», «1:02:10». */
export function elapsedLabel(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
  const two = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${two(m)}:${two(sec)}` : `${m}:${two(sec)}`
}

/** The time since the press, ticking: the sign that the send goes on. */
function Elapsed({ since }: { since: number }) {
  const t = useT()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const time = elapsedLabel(now - since)
  return (
    <Text
      variant="body"
      tone="muted"
      accessibilityLabel={t('sending.elapsed', { time })}
      style={{ fontVariant: ['tabular-nums'] }}
    >
      {time}
    </Text>
  )
}

function Step({
  state,
  label,
  detail,
  hint,
  share,
}: {
  state: 'done' | 'now' | 'later'
  label: string
  /** At the row's end: how many files. */
  detail?: string
  hint?: string
  share?: number
}) {
  const theme = useTheme()
  const c = theme.colors
  return (
    <View style={{ flexDirection: 'row', gap: theme.space(3) }}>
      <View style={{ width: 20, height: 22, alignItems: 'center', justifyContent: 'center' }}>
        {state === 'done' ? (
          <Icon name="check" size={18} color={c.success} />
        ) : (
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              borderWidth: 2,
              borderColor: state === 'now' ? c.primary : c.borderStrong,
              backgroundColor: state === 'now' ? c.primary : 'transparent',
            }}
          />
        )}
      </View>
      <View style={{ flex: 1, gap: theme.space(2) }}>
        <View style={{ flexDirection: 'row', gap: theme.space(3) }}>
          <Text
            variant="label"
            {...(state === 'now' ? {} : { tone: 'muted' as const })}
            style={{ flex: 1 }}
          >
            {label}
          </Text>
          {detail && (
            <Text variant="label" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
              {detail}
            </Text>
          )}
        </View>
        {share !== undefined && <ProgressBar value={share} />}
        {hint && (
          <Text variant="caption" tone="muted">
            {hint}
          </Text>
        )}
      </View>
    </View>
  )
}

/** The body of a new chat's page while its first message is on its way. */
export function SendingView({ phase, name, since, files }: SendingProps) {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        padding: theme.space(6),
        // From the top, not centred: the mark stays where it is as the steps change.
        paddingTop: '35%',
        gap: theme.space(6),
      }}
    >
      <View style={{ alignItems: 'center', gap: theme.space(3) }}>
        {/* The greeting's mark, now breathing: the same page at work. */}
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: theme.colors.brandSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Spinner size="large" />
        </View>
        <Text variant="title" align="center" accessibilityRole="header">
          {t('sending.title')}
        </Text>
        <Elapsed since={since} />
      </View>
      <View
        accessibilityLiveRegion="polite"
        style={{
          alignSelf: 'stretch',
          gap: theme.space(4),
          padding: theme.space(4),
          borderRadius: theme.radius.lg,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        {files &&
          (phase === 'files' ? (
            <Step
              state="now"
              label={t('sending.filesNow', { name })}
              detail={t('sending.filesCount', { n: files.sent, total: files.total })}
              share={files.share}
            />
          ) : (
            <Step
              state="done"
              label={t('sending.filesDone')}
              detail={t('sending.filesCount', { n: files.total, total: files.total })}
            />
          ))}
        {phase === 'waking' && (
          <Step
            state="now"
            label={t('sending.wakingNow', { name })}
            hint={t('sending.wakingHint')}
          />
        )}
        {phase === 'chat' ? (
          <Step state="now" label={t('sending.chatNow', { name })} />
        ) : (
          <Step state="later" label={t('sending.chatLater')} />
        )}
      </View>
    </View>
  )
}
