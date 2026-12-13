/** @jsxRuntime automatic */
import { CheckCircle2 } from 'lucide-react'
import { Badge } from '../Badge.tsx'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../Collapsible.tsx'
import { Checkbox, Count } from '../Surface.tsx'
import { cx } from '../cx.ts'
import {
  HARNESS_SOURCE_NAMES,
  harnessAmount,
  harnessGroupLeaves,
  harnessItemKey,
  harnessLeaves,
  harnessTick,
  harnessToggle,
  type HarnessGroup,
  type HarnessItem,
  type HarnessLeaf,
  type HarnessScope,
} from '../../shared/harness-import-model.ts'
import { groupTarget, groupTitle, type harnessTr } from './harness-strings.ts'

type T = ReturnType<typeof harnessTr>

/** What a row needs to pick: the picked leaves, how to change them, what is unfolded. */
interface Picking {
  picked: ReadonlySet<string>
  onPick: (next: Set<string>) => void
  expanded: readonly string[]
  t: T
}

/** A tick for a node of leaves: all, some (the dash) or none; clicking ticks or clears them all. */
function NodeTick({
  label,
  leaves,
  picking,
}: {
  label: string
  leaves: HarnessLeaf[]
  picking: Picking
}) {
  const tick = harnessTick(leaves, picking.picked)
  return (
    <Checkbox
      aria-label={label}
      checked={tick === 'all'}
      ref={(el: HTMLInputElement | null) => {
        if (el) el.indeterminate = tick === 'some'
      }}
      disabled={!leaves.some((leaf) => leaf.selectable)}
      onChange={() => picking.onPick(harnessToggle(leaves, picking.picked, tick !== 'all'))}
    />
  )
}

/** «6», or «4 из 6» while only some are picked. */
function Amount({ leaves, picking }: { leaves: HarnessLeaf[]; picking: Picking }) {
  const { picked, total } = harnessAmount(leaves, picking.picked)
  return (
    <Count>
      {harnessTick(leaves, picking.picked) === 'some'
        ? picking.t('partOf', { picked, total })
        : total}
    </Count>
  )
}

function ItemText({ item, t }: { item: HarnessItem; t: T }) {
  return (
    <span className="ui-harness__item-text">
      <span className="ui-harness__item-main">
        <span className="ui-harness__item-name">{item.name}</span>
        {item.count !== undefined && <Count>{item.count}</Count>}
        {item.detail && <span className="ui-harness__muted">{item.detail}</span>}
        <Badge tone="outline" size="sm">
          {HARNESS_SOURCE_NAMES[item.source]}
        </Badge>
      </span>
      {item.state === 'exists' && <span className="ui-harness__muted">{t('exists')}</span>}
      {item.state === 'unreadable' && (
        <span className="ui-harness__crit">{t('unreadable', { reason: item.reason ?? '' })}</span>
      )}
      {item.state === 'excluded' && (
        <span className="ui-harness__muted">{t('excluded', { reason: item.reason ?? '' })}</span>
      )}
      {item.notes?.map((note, at) => (
        <span key={at} className="ui-harness__muted">
          {note}
        </span>
      ))}
    </span>
  )
}

/** One item: its own tick (none in «already works»); an item with parts folds open to them. */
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
  const key = harnessItemKey(parent, item)
  const leaves = harnessLeaves(parent, [item], works)
  const tick = works ? null : <NodeTick label={item.name} leaves={leaves} picking={picking} />
  if (!item.children)
    return (
      <li className={cx('ui-harness__item', item.state && 'ui-harness__item--skip')}>
        {tick}
        <ItemText item={item} t={picking.t} />
      </li>
    )
  return (
    <li>
      <Collapsible defaultOpen={picking.expanded.includes(key)} className="ui-harness__node">
        <div className="ui-harness__item">
          {tick}
          <CollapsibleTrigger className="ui-harness__trigger">
            <span className="ui-harness__item-main">
              <span className="ui-harness__item-name">{item.name}</span>
              <Amount leaves={leaves} picking={picking} />
              <Badge tone="outline" size="sm">
                {HARNESS_SOURCE_NAMES[item.source]}
              </Badge>
            </span>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <ul className="ui-harness__items ui-harness__items--nested">
            {item.children.map((child) => (
              <ItemRow key={child.name} parent={key} item={child} works={works} picking={picking} />
            ))}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}

/**
 * One group of the offer: a tick for the whole group (all / some / none; none for «already
 * works»), its name, how many are picked and where they go; it folds open to pick item by item.
 */
export function HarnessGroupRow({
  group,
  scope,
  picked,
  onPick,
  expanded,
  t,
}: {
  group: HarnessGroup
  scope: HarnessScope
  picked: ReadonlySet<string>
  onPick: (next: Set<string>) => void
  /** Groups (by kind) and items with parts (by key) shown unfolded. */
  expanded: readonly string[]
  t: T
}) {
  const picking: Picking = { picked, onPick, expanded, t }
  const title = t(groupTitle(group.kind, scope))
  const works = group.kind === 'works'
  const leaves = harnessGroupLeaves(group)
  return (
    <Collapsible className="ui-harness__group" defaultOpen={expanded.includes(group.kind)}>
      <div className="ui-harness__head">
        {works ? (
          <CheckCircle2 aria-hidden className="ui-harness__works" />
        ) : (
          <NodeTick label={title} leaves={leaves} picking={picking} />
        )}
        <CollapsibleTrigger className="ui-harness__trigger">
          <span className="ui-harness__title">
            <span className="ui-harness__name">
              {title}
              {works ? (
                <Count>{leaves.length}</Count>
              ) : (
                <Amount leaves={leaves} picking={picking} />
              )}
            </span>
            <span className="ui-harness__muted">{t(groupTarget(group.kind, scope))}</span>
          </span>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <ul className="ui-harness__items">
          {group.items.map((item) => (
            <ItemRow
              key={`${item.source}:${item.name}`}
              parent={group.kind}
              item={item}
              works={works}
              picking={picking}
            />
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}
