/** @jsxRuntime automatic */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { StatusDot } from '../../Badge.tsx'
import { Button } from '../../Button.tsx'
import { Card } from '../../Card.tsx'
import { ErrorDetails } from '../../ErrorDetails.tsx'
import { Callout } from '../../Feedback.tsx'
import { Icon } from '../../Icon.tsx'
import { MessageActions } from '../../MessageActions.tsx'
import type { Attachment } from '../../model.ts'
import { parseMarkdown } from '../../markdown.ts'
import { Prose } from '../../Prose.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import { linesLabel } from '../../../shared/chat/attachment-marks.ts'
import { MarkNumber } from './composer-parts.tsx'
import type { FileChoice, TimelineItem } from './model.ts'
import { Activity } from './activity.tsx'
import { MemorySaved } from './memory.tsx'
import { CompactionNote } from './compaction.tsx'
import { SentFile, SentPictures } from './sent-file.tsx'
import { SubagentCard } from './subagent-card.tsx'
import { AskedCard } from './asked-card.tsx'
import { BackgroundWork, TodoCard } from './tool-parts.tsx'

/** What the person said; attachments as chips under the text, its time and actions (#947) under the bubble. */
export function UserTurn({
  text,
  when,
  attachments = [],
  onCopy,
  onShare,
  onRevert,
  onOpenPicture,
  onNearPicture,
  onOpenFile,
}: {
  text: string
  when: string
  attachments?: Attachment[]
  /** A file of the message was tapped, by its chip or its mark in the text (#1146). */
  onOpenFile?: (attachment: Attachment) => void
  /** A picture of the message was tapped (#1033): the host shows it whole. */
  onOpenPicture?: (picture: { name: string; uri: string }) => void
  /** A picture of the message is about to be seen (#1295); `id` — the attachment. */
  onNearPicture?: (id: string) => void
  /** Copy the message: the host gets its text. */
  onCopy?: (text: string) => void
  onShare?: () => void
  /** Rewind the chat to this message (#1159): the host asks first. */
  onRevert?: () => void
}) {
  const theme = useTheme()
  const locale = useLocale()
  const isTile = (a: Attachment) => !!a.preview || !!a.pending
  const pictures = attachments.filter(isTile)
  const numbered = attachments.filter((a) => a.mark !== undefined)
  // A text block shown in place under the words (#1146); a second press folds it.
  const [reading, setReading] = useState<string | null>(null)
  // A mark opens what it names: a picture whole, a text block in place, any other file the host's way.
  const open = (a: Attachment) =>
    a.preview && onOpenPicture
      ? onOpenPicture({ name: a.name, uri: a.preview })
      : a.text !== undefined
        ? setReading((id) => (id === a.id ? null : a.id))
        : onOpenFile?.(a)
  const read = attachments.find((a) => a.id === reading)
  // A bubble holding a block that scrolls sideways (code, a table) is as wide as a bubble gets
  // (#1153): sized to its content, iOS laid it out far taller than its words — an empty tail down
  // to the composer that hid the agent's work.
  const wide = useMemo(
    () => parseMarkdown(text, { math: false }).some((b) => b.kind === 'code' || b.kind === 'table'),
    [text],
  )
  const marks = numbered.length
    ? {
        held: new Set(numbered.map((a) => a.mark!)),
        onMark: (n: number) => {
          const a = numbered.find((x) => x.mark === n)
          if (a) open(a)
        },
      }
    : undefined
  return (
    <View style={{ alignItems: 'flex-end', gap: 4 }}>
      <View
        testID="user-bubble"
        style={{
          ...(wide ? { width: '88%' } : { maxWidth: '88%' }),
          backgroundColor: theme.colors.brandSoft,
          borderRadius: theme.radius.lg,
          borderBottomRightRadius: theme.radius.sm,
          padding: theme.space(3),
          gap: theme.space(2),
        }}
      >
        {/* The person's words read as Markdown, like an answer (#1002) — but formulas are for
            answers: their own LaTeX is shown as typed (#1038). */}
        <Prose markdown={text} math={false} {...(marks ? { marks } : {})} />
        {/* A sent picture is shown, not named (R2-12) — a tile like the agent's pictures (#1033). */}
        {pictures.length > 0 && (
          <SentPictures
            files={pictures.map((a) => ({
              id: a.id,
              path: a.id,
              name: a.name,
              mime: 'image/*',
              bytes: a.size,
              ...(a.preview ? { preview: a.preview } : { pending: true }),
              ...(a.mark !== undefined ? { mark: a.mark } : {}),
            }))}
            {...(onOpenPicture
              ? {
                  onOpen: (file) =>
                    file.preview && onOpenPicture({ name: file.name, uri: file.preview }),
                }
              : {})}
            {...(onNearPicture ? { onNear: onNearPicture } : {})}
          />
        )}
        {attachments
          .filter((a) => !isTile(a))
          .map((a) => (
            <Pressable
              key={a.id}
              accessibilityRole="button"
              disabled={!onOpenFile && a.text === undefined}
              onPress={() => open(a)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              {a.mark !== undefined && <MarkNumber n={a.mark} size={16} />}
              <Icon
                name={
                  a.kind === 'text' || a.kind === 'quote'
                    ? 'fileText'
                    : a.kind === 'image'
                      ? 'image'
                      : 'paperclip'
                }
                size={14}
                color={theme.colors.fg2}
              />
              <Text variant="caption" style={{ color: theme.colors.fg2 }}>
                {a.lines !== undefined ? `${a.name} · ${linesLabel(a.lines, locale)}` : a.name}
              </Text>
            </Pressable>
          ))}
        {read?.text !== undefined && (
          <Text
            selectable
            variant="caption"
            style={{
              fontFamily: theme.font.mono,
              backgroundColor: theme.colors.card,
              borderRadius: theme.radius.sm,
              padding: theme.space(2),
            }}
          >
            {read.text}
          </Text>
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(1) }}>
        <Text variant="caption" tone="muted">
          {when}
        </Text>
        <MessageActions
          {...(onCopy ? { onCopy: () => onCopy(text) } : {})}
          {...(onShare ? { onShare } : {})}
          {...(onRevert ? { onRevert } : {})}
        />
      </View>
    </View>
  )
}

/** The assistant's answer as Markdown; a shimmer line while it streams, then its actions (#947). */
export function AssistantTurn({
  markdown,
  model,
  when,
  streaming = false,
  said = false,
  textKey,
  onCopy,
  onShare,
  onBranch,
}: {
  markdown: string
  model?: string
  /** When it came (#1223): the chat's last answer says it. */
  when?: string
  streaming?: boolean
  /** Said on its way, between the parts of the work (#1064): the text alone. */
  said?: boolean
  /** The message's id: a chat plugin's frame in this answer is named by it. */
  textKey?: string
  /** Copy the answer: the host gets its Markdown. */
  onCopy?: (markdown: string) => void
  onShare?: () => void
  /** Branch a new chat from this answer (#1159). */
  onBranch?: () => void
}) {
  const theme = useTheme()
  if (said) return <Prose markdown={markdown} {...(textKey ? { textKey } : {})} />
  return (
    <View style={{ gap: theme.space(2) }}>
      <Prose markdown={markdown} streaming={streaming} {...(textKey ? { textKey } : {})} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}>
        {streaming && <StatusDot tone="info" pulse size={6} />}
        {!streaming && (
          <MessageActions
            {...(onCopy ? { onCopy: () => onCopy(markdown) } : {})}
            {...(onShare ? { onShare } : {})}
            {...(onBranch ? { onBranch } : {})}
          />
        )}
        {/* While it is written the turn's own line says so (#1024): the dot alone marks the text. */}
        {!streaming && (
          <Text variant="caption" tone="muted" style={{ flexShrink: 1 }}>
            {[model, when].filter(Boolean).join(' · ')}
          </Text>
        )}
      </View>
    </View>
  )
}

/** A service notice (#711): a label (the goal, a workflow) and, muted, what happened. */
function ServiceNotice({ label, summary }: { label: string; summary?: string }) {
  const theme = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        gap: theme.space(2),
        paddingVertical: theme.space(1),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(1) }}>
        <Icon name="info" size={13} color={theme.colors.mutedForeground} />
        <Text variant="caption" style={{ fontWeight: '600' }}>
          {label}
        </Text>
      </View>
      {summary ? (
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {summary}
        </Text>
      ) : null}
    </View>
  )
}

type PartProps = {
  item: TimelineItem
  /** When the chat's last answer came (#1223), beside its actions. */
  when?: string
  disabled?: boolean
  /** A file the agent handed over was tapped (#708). */
  onOpenSent?: (file: { path: string; name: string; mime: string }) => void
  /** A picture the person sent was tapped (#1033): its bytes are in the message. */
  onOpenPicture?: (picture: { name: string; uri: string }) => void
  /** A picture's tile is about to be seen (#1295); `id` — the file's or the attachment's. */
  onNearPicture?: (id: string) => void
  /** Another file the person sent was tapped, by its chip or its mark (#1201): the host shows it. */
  onOpenAttachment?: (attachment: Attachment) => void
  /** A subagent's card was tapped (#753): its session opens read-only. */
  onOpenSubagent?: (sessionID: string) => void
  /** A way on after the model refused a request with files (#757); `id` — the error item. */
  onFileChoice?: (choice: FileChoice, id: string) => void
  /** A compaction's summary was opened (#761): the screen fetches the whole text. */
  onOpenCompaction?: (id: string) => void
  /** Copy a message (#947): its text or Markdown. */
  onCopyMessage?: (text: string) => void
  /** Share a message (#947): a public link with this message picked. */
  onShareMessage?: (id: string) => void
  /** Rewind the chat to the person's message (#1159); `id` — that message. */
  onRevertMessage?: (id: string) => void
  /** Branch a new chat from an answer (#1159); `id` — that answer. */
  onBranchMessage?: (id: string) => void
  /** When the running turn began, for the clock of its activity line (#972). */
  since?: number
  /** A stopped or failed turn is asked again (#972); `id` — its activity item. */
  onRetry?: (id: string) => void
  /** «Отменить» beside «Сохранено в память» (#972); `id` — the memory item. */
  onForgetMemory?: (id: string) => void
}

/** How long the whole of a cut item may take to come before «Show all» is offered by hand. */
const WHOLE_WAIT_MS = 8000

/**
 * One item of the timeline by its kind. An item the timeline holds only the start of (#903) is
 * never left cut (#937): what is read as text asks for its whole as soon as it shows, a step's
 * details — when its row is opened. Nothing is offered meanwhile; only if the whole has not come
 * after a while — the phone is offline, the machine is an old one — «Show all» asks again by hand.
 */
export function TimelinePart({
  onShowAll,
  ...props
}: PartProps & { onShowAll?: (item: TimelineItem) => void }) {
  const t = useT()
  const theme = useTheme()
  const item = props.item
  const cut = !!onShowAll && 'clipped' in item && !!item.clipped
  const [asked, setAsked] = useState(false)
  const [late, setLate] = useState(false)
  const ask = useRef(onShowAll)
  ask.current = onShowAll
  const whole = useRef(item)
  whole.current = item
  // Text asks at once; the request is the screen's, made once for a cut item.
  useEffect(() => {
    if (!cut) return
    ask.current?.(whole.current)
    setAsked(true)
  }, [cut, item.id])
  useEffect(() => {
    setLate(false)
    if (!cut || !asked) return
    const timer = setTimeout(() => setLate(true), WHOLE_WAIT_MS)
    return () => clearTimeout(timer)
  }, [cut, asked, item.id])
  // A row's id starts with its message's, as an item's does: the screen asks by it.
  const body = (
    <PartBody
      {...props}
      {...(onShowAll ? { onOpenRow: (id: string) => onShowAll({ ...item, id }) } : {})}
    />
  )
  if (!cut || !late) return body
  return (
    <View style={{ gap: theme.space(1) }}>
      {body}
      <View style={{ alignItems: 'flex-start' }}>
        <Button size="sm" variant="ghost" onPress={() => onShowAll?.(item)}>
          {t('common.showAll')}
        </Button>
      </View>
    </View>
  )
}

function PartBody({
  item,
  when,
  disabled = false,
  onOpenSent,
  onOpenPicture,
  onNearPicture,
  onOpenAttachment,
  onOpenSubagent,
  onFileChoice,
  onOpenCompaction,
  onCopyMessage,
  onShareMessage,
  onRevertMessage,
  onBranchMessage,
  since,
  onForgetMemory,
  onOpenRow,
}: PartProps & { onOpenRow?: (id: string) => void }) {
  const t = useT()
  const theme = useTheme()
  const sentPress =
    onOpenSent && !disabled
      ? {
          onOpen: (file: { path: string; name: string; mime: string }) =>
            onOpenSent({ path: file.path, name: file.name, mime: file.mime }),
        }
      : {}
  const nearPress = onNearPicture ? { onNear: onNearPicture } : {}
  const actions = (id: string) => ({
    ...(onCopyMessage ? { onCopy: onCopyMessage } : {}),
    ...(onShareMessage ? { onShare: () => onShareMessage(id) } : {}),
  })
  switch (item.kind) {
    case 'user':
      return (
        <UserTurn
          text={item.text}
          when={item.when}
          attachments={item.attachments}
          {...(onOpenPicture && !disabled ? { onOpenPicture } : {})}
          {...(onNearPicture ? { onNearPicture } : {})}
          {...(onOpenAttachment && !disabled ? { onOpenFile: onOpenAttachment } : {})}
          {...actions(item.id)}
          {...(onRevertMessage && !disabled ? { onRevert: () => onRevertMessage(item.id) } : {})}
        />
      )
    case 'assistant':
      return (
        <AssistantTurn
          markdown={item.markdown}
          model={item.model}
          when={when}
          streaming={item.streaming}
          said={item.said}
          textKey={item.id}
          {...actions(item.id)}
          {...(onBranchMessage && !disabled && !item.said
            ? { onBranch: () => onBranchMessage(item.id) }
            : {})}
        />
      )
    case 'activity':
      return (
        <Activity
          item={item}
          {...(since !== undefined && item.state === 'running' ? { since } : {})}
          {...(onOpenRow ? { onOpenRow } : {})}
        />
      )
    case 'plan':
      return (
        <Card>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="listChecks" size={14} color={theme.colors.mutedForeground} />
              <Text variant="label" tone="muted">
                {t('buffcode.planCard')}
              </Text>
            </View>
            <Prose markdown={item.markdown} />
          </View>
        </Card>
      )
    case 'memory':
      return (
        <MemorySaved
          item={item}
          {...(onForgetMemory && !disabled ? { onForget: () => onForgetMemory(item.id) } : {})}
        />
      )
    case 'background':
      return <BackgroundWork tasks={item.tasks} disabled={disabled} />
    case 'todo':
      return <TodoCard items={item.items} />
    case 'subagent':
      return (
        <SubagentCard
          title={item.title}
          agent={item.agent}
          status={item.status}
          output={item.output}
          background={item.background}
          onOpen={
            onOpenSubagent && item.sessionID && !disabled
              ? () => onOpenSubagent(item.sessionID!)
              : undefined
          }
        />
      )
    case 'asked':
      return <AskedCard status={item.status} items={item.items} />
    case 'pictures':
      return <SentPictures files={item.files} {...sentPress} {...nearPress} />
    case 'file':
      // A picture with a small view is a tile, alone or in a row (#1033); any other file — a card.
      if (item.mime.startsWith('image/') && (item.preview || item.pending))
        return <SentPictures files={[item]} {...sentPress} {...nearPress} />
      return (
        <SentFile
          name={item.name}
          mime={item.mime}
          bytes={item.bytes}
          note={item.note}
          onOpen={
            onOpenSent && !disabled
              ? () => onOpenSent({ path: item.path, name: item.name, mime: item.mime })
              : undefined
          }
        />
      )
    case 'error':
      return (
        <Callout
          tone="crit"
          title={t('buffcode.errorTitle')}
          action={
            item.files && onFileChoice ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {(
                  [
                    ['analyze', 'buffcode.filesAnalyze'],
                    ['switch-model', 'buffcode.filesModel'],
                    ['without-files', 'buffcode.filesWithout'],
                  ] as const
                ).map(([choice, label]) => (
                  <Button
                    key={choice}
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    onPress={() => onFileChoice(choice, item.id)}
                  >
                    {t(label)}
                  </Button>
                ))}
              </View>
            ) : item.details ? (
              <ErrorDetails details={item.details} />
            ) : undefined
          }
        >
          {item.text}
        </Callout>
      )
    case 'notice':
      return <ServiceNotice label={item.label} summary={item.summary} />
    case 'compaction':
      return (
        <CompactionNote
          when={item.when}
          status={item.status}
          summary={item.summary}
          onOpen={onOpenCompaction ? () => onOpenCompaction(item.id) : undefined}
        />
      )
  }
}
