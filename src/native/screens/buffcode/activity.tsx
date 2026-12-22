/** @jsxRuntime automatic */
import '../../strings/buffcode.ts'
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Animated, Pressable, ScrollView, View } from 'react-native'
import { plainText } from '../../../shared/chat/words.ts'
import { Badge } from '../../Badge.tsx'
import { CodeBlock } from '../../Code.tsx'
import { useOwnChange } from '../../follow-end.ts'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import { Prose } from '../../Prose.tsx'
import { Spinner } from '../../Spinner.tsx'
import { useStickyHead } from '../../sticky-head.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import type { ActivityRow, ActivityStep, StepKind, TimelineItem } from './model.ts'

type ActivityItem = Extract<TimelineItem, { kind: 'activity' }>

const STEP_ICON: Record<StepKind, IconName> = {
  read: 'fileText',
  folder: 'folderOpen',
  edit: 'pencil',
  create: 'file',
  shell: 'terminal',
  search: 'search',
  web: 'globe',
  helper: 'bot',
  skill: 'sparkles',
  connection: 'plug',
  draw: 'image',
  code: 'terminal',
  memory: 'star',
  note: 'messageSquare',
  other: 'wrench',
}

/** A row of the opened list: an icon, the words, what stands at its end, and a chevron when it opens. */
function RowLine({
  icon,
  label,
  children,
  end,
  open,
  onPress,
}: {
  icon: IconName
  /** The row read aloud as one phrase. */
  label: string
  children: ReactNode
  end?: ReactNode
  /** Absent — the row opens nothing. */
  open?: boolean
  onPress?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const line = (
    <>
      <Icon name={icon} size={14} color={c.mutedForeground} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: theme.space(1) }}>
        {children}
      </View>
      {end}
      {onPress && (
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={14} color={c.mutedForeground} />
      )}
    </>
  )
  const style = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.space(2),
    minHeight: 36,
  }
  if (!onPress)
    return (
      <View accessible accessibilityLabel={label} style={style}>
        {line}
      </View>
    )
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: !!open }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({ ...style, opacity: pressed ? 0.7 : 1 })}
    >
      {line}
    </Pressable>
  )
}

function StepRow({ step, onOpen }: { step: ActivityStep; onOpen?: (id: string) => void }) {
  const theme = useTheme()
  const c = theme.colors
  const [open, setOpen] = useState(false)
  const own = useOwnChange()
  const opens = !!step.details?.length || !!step.clipped
  const said = [step.verb, step.target, step.targetTail, step.duration, step.statusLabel]
  return (
    <View>
      <RowLine
        icon={STEP_ICON[step.icon]}
        label={said.filter(Boolean).join(' ')}
        open={open}
        {...(opens
          ? {
              onPress: () => {
                if (!open && step.clipped) onOpen?.(step.id)
                own()
                setOpen(!open)
              },
            }
          : {})}
        end={
          <>
            {step.duration && (
              <Text variant="caption" tone="muted">
                {step.duration}
              </Text>
            )}
            {step.status === 'running' && <Spinner />}
            {step.status === 'error' && (
              <Icon name="alertTriangle" size={14} color={c.mutedForeground} />
            )}
          </>
        }
      >
        <Text variant="caption" tone="fg2">
          {step.verb}
        </Text>
        {/* The cut falls before the file's name: the name is what tells the rows apart. */}
        {step.target && (
          <Text
            variant="caption"
            tone="muted"
            numberOfLines={1}
            ellipsizeMode={step.targetTail ? 'head' : 'tail'}
            style={{ flexShrink: 1 }}
          >
            {step.target}
          </Text>
        )}
        {step.targetTail && (
          <Text variant="caption" tone="muted" numberOfLines={1} style={{ marginLeft: -4 }}>
            {step.targetTail}
          </Text>
        )}
      </RowLine>
      {open && step.details && (
        <View style={{ paddingLeft: theme.space(5), paddingBottom: theme.space(2), gap: 6 }}>
          {step.details.map((detail) => (
            <View key={detail.label} style={{ gap: 4 }}>
              <Text variant="caption" tone="muted">
                {detail.label}
              </Text>
              {detail.prose ? (
                <Text selectable variant="caption">
                  {detail.text}
                </Text>
              ) : (
                <CodeBlock code={detail.text} />
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

function Row({
  row,
  open,
  onToggle,
  onOpen,
}: {
  row: ActivityRow
  open: boolean
  onToggle: () => void
  onOpen?: (id: string) => void
}) {
  const theme = useTheme()
  // The reasoning of a turn may be cut in several messages (#903): while the block is open, each
  // cut asks for its whole in turn.
  const ask = useRef(onOpen)
  ask.current = onOpen
  const cut = row.kind === 'thoughts' && open ? row.cut : undefined
  useEffect(() => {
    if (cut) ask.current?.(cut)
  }, [cut])
  if (row.kind === 'step') return <StepRow step={row} {...(onOpen ? { onOpen } : {})} />
  if (row.kind === 'group')
    return (
      <View>
        <RowLine
          icon={STEP_ICON[row.icon]}
          label={[row.label, row.duration].filter(Boolean).join(' ')}
          open={open}
          onPress={onToggle}
          end={
            row.duration && (
              <Text variant="caption" tone="muted">
                {row.duration}
              </Text>
            )
          }
        >
          <Text variant="caption" tone="fg2">
            {row.label}
          </Text>
        </RowLine>
        {open && (
          <View style={{ paddingLeft: theme.space(5) }}>
            {row.steps.map((step) => (
              <StepRow key={step.id} step={step} {...(onOpen ? { onOpen } : {})} />
            ))}
          </View>
        )}
      </View>
    )
  return <ThoughtPeek thought={row} whole={open} onWhole={onToggle} />
}

/** The waiting mark's side (Spinner, small): where a line of several rows puts it. */
const SPINNER = 20

/** Three lines of the reasoning's window: what a person reads at a glance. */
const PEEK_HEIGHT = 60

/**
 * The model's reasoning as claude.ai shows it (#1016): its title, then a window of its last
 * lines that follows the newest words and scrolls back; a press opens the whole text,
 * «Свернуть» brings the window back.
 */
export function ThoughtPeek({
  thought,
  whole,
  onWhole,
}: {
  thought: Extract<ActivityRow, { kind: 'thoughts' }>
  whole: boolean
  onWhole: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  // The model's own words: quiet, with a rule at their start — not the answer.
  const frame = {
    marginLeft: 6,
    paddingLeft: theme.space(3),
    marginBottom: theme.space(2),
    borderLeftWidth: 2,
    borderLeftColor: c.border,
  }
  return (
    <View style={frame}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(1), minHeight: 32 }}
      >
        {thought.streaming ? (
          <Spinner />
        ) : (
          <Icon name="brain" size={14} color={c.mutedForeground} />
        )}
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {thought.label}
        </Text>
        {
          // The head's word opens and closes the text, as on the web: «Развернуть» / «Свернуть».
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(whole ? 'buffcode.thoughtCollapse' : 'buffcode.thoughtExpand')}
            onPress={onWhole}
            hitSlop={8}
            style={{ minHeight: 32, justifyContent: 'center', paddingHorizontal: theme.space(1) }}
          >
            <Text variant="caption" tone="fg2">
              {t(whole ? 'buffcode.thoughtCollapse' : 'buffcode.thoughtExpandShort')}
            </Text>
          </Pressable>
        }
      </View>
      {whole ? (
        <View style={{ opacity: 0.85 }}>
          <Prose markdown={thought.markdown} />
        </View>
      ) : (
        // A press on the window opens it too — a finger's shortcut; the head's word is the button.
        <Pressable accessible={false} onPress={onWhole}>
          <ScrollView
            ref={scroll}
            style={{ maxHeight: PEEK_HEIGHT }}
            nestedScrollEnabled
            onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
          >
            {/* The window shows plain words (#1064); opened whole, the text is formatted. */}
            <Text variant="caption" tone="muted">
              {plainText(thought.markdown)}
            </Text>
          </ScrollView>
        </Pressable>
      )}
    </View>
  )
}

/**
 * What the agent did in one turn (#972), as ONE line: while it runs — a spinner, the latest thing
 * a person understands (#1024: the model's own sentence, else the step in words) and the clock;
 * «Работал 21 с · 9 шагов» after. Where there are rows the line is a
 * button that opens them under itself: steps in words, alike ones folded, a long list bounded to
 * its start and its end, the reasoning as one block. Errors the agent recovered from never
 * colour the line. What the person opened stays open by id while the list changes under it.
 * Opened, the line stays at the top of the view while its rows scroll past, so a long list is
 * folded from anywhere in it (#1216).
 */
export function Activity({
  item,
  elapsed,
  onOpenRow,
}: {
  item: ActivityItem
  /** The running turn's clock («0:42»): the screen ticks it, the item does not change with it. */
  elapsed?: string
  /** A row whose details are cut (#903) was opened: the host fetches the whole. */
  onOpenRow?: (id: string) => void
}) {
  const theme = useTheme()
  const c = theme.colors
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [whole, setWhole] = useState(false)
  // The live reasoning under the closed line opens whole by itself, as its row would (#1016).
  const [liveWhole, setLiveWhole] = useState(false)
  // What the person opens here changes the list's height: the list is told to stay put (R2-06).
  const own = useOwnChange()
  const running = item.state === 'running'
  // Running, the line is what is being done; «Работает» is the spinner's word, said aloud only.
  const line = running ? (item.doing ?? item.line) : item.line
  const said = running ? [item.line, item.doing].filter(Boolean).join(': ') : line
  const toggle = (id: string) => {
    own()
    setOpened((was) => {
      const next = new Set(was)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }
  const draw = (row: ActivityRow) => (
    <Row
      key={row.id}
      row={row}
      open={opened.has(row.id)}
      onToggle={() => toggle(row.id)}
      {...(onOpenRow ? { onOpen: onOpenRow } : {})}
    />
  )
  const fold = !whole && item.fold ? item.fold : null
  const opens = item.rows.length > 0
  const sticky = useStickyHead(open && opens)
  const lineHeight = theme.text.label.lineHeight
  const head = (
    <>
      {running ? (
        <View style={{ marginTop: (lineHeight - SPINNER) / 2 }}>
          <Spinner />
        </View>
      ) : (
        <Icon name="listChecks" size={14} color={c.mutedForeground} />
      )}
      <Text
        variant="label"
        tone="muted"
        numberOfLines={running ? (open ? 1 : 4) : 2}
        style={{ flexShrink: 1 }}
      >
        {line}
      </Text>
      {running && elapsed && (
        // The clock is never cut with the words beside it.
        <Text variant="label" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {elapsed}
        </Text>
      )}
      {opens && (
        <View style={running ? { marginTop: (lineHeight - 14) / 2 } : null}>
          <Icon name={open ? 'chevronDown' : 'chevronRight'} size={14} color={c.mutedForeground} />
        </View>
      )}
    </>
  )
  // A running line may take four lines — a whole sentence of the model (#1024); opened, one:
  // the rows under it carry the sentence. The mark, the
  // clock and the chevron stay at its first one; a line of one row stands in the middle of the
  // touch target, as before.
  // What the part amounts to (#1064): the line's second row — pills, then the kinds of its
  // actions, cut where they do not fit.
  const counts = (item.badges?.length || item.kinds) && (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        paddingLeft: theme.space(2) + (running ? SPINNER : 14),
        paddingBottom: theme.space(2),
      }}
    >
      {item.badges?.map((badge) => (
        <Badge key={badge}>{badge}</Badge>
      ))}
      {item.kinds && (
        <Text variant="caption" tone="fg2" numberOfLines={1} style={{ flexShrink: 1 }}>
          {item.kinds}
        </Text>
      )}
    </View>
  )
  const headStyle = {
    flexDirection: 'row' as const,
    alignItems: running ? ('flex-start' as const) : ('center' as const),
    gap: theme.space(2),
    minHeight: 44,
    ...(running ? { paddingVertical: (44 - lineHeight) / 2 } : {}),
  }
  return (
    <View>
      {item.caption && (
        // The model's short thought over its actions (#1072): quieter than its text.
        <Text
          variant="label"
          tone="muted"
          style={{ fontStyle: 'italic', paddingTop: theme.space(1) }}
        >
          {item.caption}
        </Text>
      )}
      <View ref={sticky.card} onLayout={sticky.onCard}>
        {/* The running line is said when it changes: what is being done, not every second. */}
        <Animated.View
          accessibilityLiveRegion={running ? 'polite' : 'none'}
          onLayout={sticky.onHead}
          style={{
            zIndex: 1,
            backgroundColor: c.background,
            transform: [{ translateY: sticky.shift }],
          }}
        >
          {opens ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={said}
              accessibilityState={{ expanded: open }}
              pressRetentionOffset={sticky.retention}
              onPress={() => {
                if (open) sticky.onFold()
                own()
                setOpen(!open)
              }}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <View style={headStyle}>{head}</View>
              {counts}
            </Pressable>
          ) : (
            // Not a button, but said the same way: without the clock, which ticks each second.
            <View accessible accessibilityLabel={said}>
              <View style={headStyle}>{head}</View>
              {counts}
            </View>
          )}
        </Animated.View>
        {running && !open && (item.progress || item.live) && (
          // Closed, a running turn still says how far it got and what the model thinks (#1016).
          <View style={{ paddingLeft: theme.space(5), gap: theme.space(1) }}>
            {item.progress && (
              <Text variant="caption" tone="muted" numberOfLines={2}>
                {[item.progress.steps, item.progress.latest].filter(Boolean).join(' · ')}
              </Text>
            )}
            {item.live && (
              <ThoughtPeek
                thought={item.live}
                whole={liveWhole}
                onWhole={() => (own(), setLiveWhole((v) => !v))}
              />
            )}
          </View>
        )}
        {open && opens && (
          // The opened list hangs on a rule under the line's mark, as on the web.
          <View
            style={{
              marginLeft: 6,
              paddingLeft: theme.space(2),
              borderLeftWidth: 1,
              borderLeftColor: c.border,
            }}
          >
            {item.note && (
              <Text variant="caption" tone="muted" style={{ paddingVertical: theme.space(1) }}>
                {item.note}
              </Text>
            )}
            {fold ? (
              <>
                {item.rows.slice(0, fold.from).map(draw)}
                <RowLine
                  icon="ellipsis"
                  label={fold.label}
                  open={false}
                  onPress={() => (own(), setWhole(true))}
                >
                  <Text variant="caption" tone="fg2">
                    {fold.label}
                  </Text>
                </RowLine>
                {item.rows.slice(fold.to).map(draw)}
              </>
            ) : (
              item.rows.map(draw)
            )}
          </View>
        )}
      </View>
    </View>
  )
}
