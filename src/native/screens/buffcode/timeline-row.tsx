/** @jsxRuntime automatic */
// One row of the chat (#1303). While the agent works the screen is drawn again several times a
// second; a row is drawn again only when what it shows has changed. The rows stay on the screen's
// one list, whole: what is selected, opened or scrolled to in them is never lost.
import { memo, type ComponentProps } from 'react'
import { Animated, type LayoutChangeEvent } from 'react-native'
import { NearRowView } from '../../near-screen.tsx'
import { useTheme } from '../../theme.tsx'
import type { TimelineItem } from './model.ts'
import { TimelinePart } from './timeline-parts.tsx'

/** What a press in a row does — one object while the same presses are there (`useSteady`). */
export type RowHandlers = Omit<
  ComponentProps<typeof TimelinePart>,
  'item' | 'when' | 'disabled' | 'since'
>

export const TimelineRow = memo(function TimelineRow({
  item,
  when,
  disabled,
  since,
  handlers,
  found,
  onFound,
}: {
  item: TimelineItem
  when?: string
  disabled: boolean
  /** When the running turn began, for the row that shows its clock. */
  since?: number
  handlers: RowHandlers
  /** The row shows a found message (C3-05): the strength of the tint that marks it. */
  found?: Animated.Value
  onFound?: (e: LayoutChangeEvent) => void
}) {
  const t = useTheme()
  return (
    <NearRowView {...(onFound ? { onLayout: onFound } : {})}>
      {found && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -t.space(2),
            right: -t.space(2),
            bottom: -t.space(2),
            left: -t.space(2),
            borderRadius: t.radius.md,
            backgroundColor: t.colors.brandSoft,
            opacity: found,
          }}
        />
      )}
      <TimelinePart
        item={item}
        disabled={disabled}
        {...(when ? { when } : {})}
        {...(since === undefined ? {} : { since })}
        {...handlers}
      />
    </NearRowView>
  )
})
