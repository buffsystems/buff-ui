/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Badge } from '../../Badge.tsx'
import { Icon } from '../../Icon.tsx'
import { Row } from '../../Row.tsx'
import { useT, useTheme } from '../../theme.tsx'
import {
  HARNESS_SOURCE_NAMES,
  harnessGroupLeaves,
  harnessItemKey,
  harnessLeaves,
  type HarnessGroup,
  type HarnessItem,
  type HarnessScope,
} from '../../../shared/harness-import-model.ts'
import {
  Amount,
  groupTarget,
  groupTitle,
  Nested,
  Tick,
  Unfold,
  type Picking,
} from './harness-parts.tsx'

/** One item: its own tick (none in «already works»); an item with parts unfolds to them. */
function ItemRow({
  parent,
  item,
  works,
  picking,
}: {
  parent: string
  item: HarnessItem
  works: boolean
  picking: Picking
}) {
  const t = useT()
  const key = harnessItemKey(parent, item)
  const leaves = harnessLeaves(parent, [item], works)
  const [open, setOpen] = useState(picking.expanded.includes(key))
  const state =
    item.state === 'exists'
      ? { footnote: t('harness.exists') }
      : item.state === 'unreadable'
        ? {
            footnote: t('harness.unreadable', { reason: item.reason ?? '' }),
            footnoteTone: 'destructive' as const,
          }
        : item.state === 'excluded'
          ? { footnote: t('harness.excluded', { reason: item.reason ?? '' }) }
          : {}
  const notes = item.notes ?? []
  const note =
    notes.length === 0
      ? state
      : {
          ...state,
          footnote: [state.footnote, ...notes].filter(Boolean).join('\n'),
          footnoteLines: (state.footnote ? 2 : 0) + notes.length * 2,
        }
  return (
    <View>
      <Row
        {...(works
          ? {}
          : { leading: <Tick label={item.name} leaves={leaves} picking={picking} /> })}
        title={item.name}
        subtitle={[item.detail, HARNESS_SOURCE_NAMES[item.source]].filter(Boolean).join(' · ')}
        {...note}
        {...(item.children
          ? {
              titleEnd: <Amount leaves={leaves} picking={picking} />,
              actions: <Unfold open={open} onPress={() => setOpen((was) => !was)} />,
            }
          : item.count === undefined
            ? {}
            : { titleEnd: <Badge>{item.count}</Badge> })}
      />
      {open && item.children && (
        <Nested>
          {item.children.map((child) => (
            <ItemRow key={child.name} parent={key} item={child} works={works} picking={picking} />
          ))}
        </Nested>
      )}
    </View>
  )
}

/**
 * One group as a row of the offer's card, the way other pick lists are drawn: the tick at its
 * start (all / some / none; a check for «already works»), the count by the name, the unfold
 * button at its end; unfolded, every item has its own tick.
 */
export function Group({
  group,
  scope,
  picking,
}: {
  group: HarnessGroup
  scope: HarnessScope
  picking: Picking
}) {
  const t = useT()
  const theme = useTheme()
  const [open, setOpen] = useState(picking.expanded.includes(group.kind))
  const title = groupTitle(t, group.kind, scope)
  const works = group.kind === 'works'
  const leaves = harnessGroupLeaves(group)
  return (
    <View>
      <Row
        leading={
          works ? (
            <Icon name="checkCircle" size={20} color={theme.colors.success} />
          ) : (
            <Tick label={title} leaves={leaves} picking={picking} />
          )
        }
        title={title}
        titleEnd={
          works ? <Badge>{leaves.length}</Badge> : <Amount leaves={leaves} picking={picking} />
        }
        subtitle={groupTarget(t, group.kind, scope)}
        subtitleLines={3}
        actions={<Unfold open={open} onPress={() => setOpen((was) => !was)} />}
      />
      {open && (
        <Nested>
          {group.items.map((item) => (
            <ItemRow
              key={`${item.source}:${item.name}`}
              parent={group.kind}
              item={item}
              works={works}
              picking={picking}
            />
          ))}
        </Nested>
      )}
    </View>
  )
}
