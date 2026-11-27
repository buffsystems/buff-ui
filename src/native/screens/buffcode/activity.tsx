/** @jsxRuntime automatic */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { CodeBlock } from '../../Code.tsx'
import { useOwnChange } from '../../follow-end.ts'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import { Prose } from '../../Prose.tsx'
import { Spinner } from '../../Spinner.tsx'
import { Text } from '../../Text.tsx'
import { useTheme } from '../../theme.tsx'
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
              <CodeBlock code={detail.text} />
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
  return (
    <View>
      <RowLine icon="brain" label={row.label} open={open} onPress={onToggle}>
        <Text variant="caption" tone="fg2">
          {row.label}
        </Text>
      </RowLine>
      {open && (
        // The model's own words: quiet, with a rule at their start — not the answer.
        <View
          style={{
            marginLeft: 6,
            paddingLeft: theme.space(3),
            marginBottom: theme.space(2),
            borderLeftWidth: 2,
            borderLeftColor: theme.colors.border,
            opacity: 0.85,
          }}
        >
          <Prose markdown={row.markdown} />
        </View>
      )}
    </View>
  )
}

/**
 * What the agent did in one turn (#972), as ONE line: «Работает · 0:42 · читает a.txt» with a
 * spinner while it runs, «Работал 21 с · 9 шагов» after. Where there are rows the line is a
 * button that opens them under itself: steps in words, alike ones folded, a long list bounded to
 * its start and its end, the reasoning as one block. Errors the agent recovered from never
 * colour the line. What the person opened stays open by id while the list changes under it.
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
  // What the person opens here changes the list's height: the list is told to stay put (R2-06).
  const own = useOwnChange()
  const running = item.state === 'running'
  const line = running ? [item.line, elapsed, item.doing].filter(Boolean).join(' · ') : item.line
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
  const head = (
    <>
      {running ? <Spinner /> : <Icon name="listChecks" size={14} color={c.mutedForeground} />}
      <Text variant="label" tone="muted" numberOfLines={2} style={{ flexShrink: 1 }}>
        {line}
      </Text>
      {opens && (
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={14} color={c.mutedForeground} />
      )}
    </>
  )
  const headStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.space(2),
    minHeight: 44,
  }
  return (
    <View>
      {/* The running line is said when it changes: what is being done, not every second. */}
      <View accessibilityLiveRegion={running ? 'polite' : 'none'}>
        {opens ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={running ? [item.line, item.doing].filter(Boolean).join(', ') : line}
            accessibilityState={{ expanded: open }}
            onPress={() => (own(), setOpen((v) => !v))}
            style={({ pressed }) => ({ ...headStyle, opacity: pressed ? 0.7 : 1 })}
          >
            {head}
          </Pressable>
        ) : (
          // Not a button, but said the same way: without the clock, which ticks each second.
          <View
            accessible
            accessibilityLabel={running ? [item.line, item.doing].filter(Boolean).join(', ') : line}
            style={headStyle}
          >
            {head}
          </View>
        )}
      </View>
      {open && opens && (
        <View style={{ paddingLeft: theme.space(1) }}>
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
  )
}
