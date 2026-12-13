/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
import { ProgressBar } from '../../Download.tsx'
import { Icon } from '../../Icon.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import '../../strings/harness.ts'
import { useT, useTheme } from '../../theme.tsx'
import {
  harnessDefaultPick,
  type HarnessOfferView,
  type HarnessResultGroup,
  type HarnessScope,
} from '../../../shared/harness-import-model.ts'
import { groupTitle, type Picking } from './harness-parts.tsx'
import { Group } from './harness-rows.tsx'

/**
 * The offer to bring the paired machine's Claude Code and Codex setup over to Buff Code (#1138):
 * the same offer the window and the console make, for the machine or one of its projects, picked
 * whole or item by item. The first answer from any device is the answer; closing the sheet is
 * «Не переносить», remembered too.
 */
export function HarnessOfferSheet({
  machine,
  offer,
  expanded = [],
  picked: pickedAtStart,
  onMove,
  onDecline,
}: {
  /** The machine's name, for the machine's offer. */
  machine: string
  offer: HarnessOfferView
  /** Groups (by kind) and items with parts (by key) shown unfolded. */
  expanded?: string[]
  /** Picked when it opens (keys of leaves); everything that can be, by default. */
  picked?: string[]
  /** The picked leaves' keys. */
  onMove: (keys: string[]) => void
  onDecline: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const [picked, setPicked] = useState<ReadonlySet<string>>(() =>
    pickedAtStart ? new Set(pickedAtStart) : harnessDefaultPick(offer.groups),
  )
  const picking: Picking = { picked, onPick: setPicked, expanded }
  const machineScope = offer.scope === 'machine'
  return (
    <Sheet
      onClose={onDecline}
      title={
        machineScope
          ? t('harness.offerMachine')
          : t('harness.offerProject', { project: offer.project ?? '' })
      }
      footer={
        <View style={{ gap: theme.space(2) }}>
          <Button
            variant="primary"
            block
            disabled={picked.size === 0}
            onPress={() => onMove([...picked])}
          >
            {t('harness.move')}
          </Button>
          <Button variant="ghost" block onPress={onDecline}>
            {t('harness.decline')}
          </Button>
        </View>
      }
    >
      <View style={{ gap: theme.space(4) }}>
        <Text tone="fg2">
          {machineScope
            ? t('harness.offerMachineLead', { machine })
            : t('harness.offerProjectLead')}
        </Text>
        <RowGroup>
          {offer.groups.map((group) => (
            <Group key={group.kind} group={group} scope={offer.scope} picking={picking} />
          ))}
        </RowGroup>
        <Text variant="caption" tone="muted">
          {t('harness.later')}
        </Text>
      </View>
    </Sheet>
  )
}

/** The chats coming over in the background: a quiet card over the machine's chats. */
export function HarnessProgress({ done, total }: { done: number; total: number }) {
  const t = useT()
  const theme = useTheme()
  return (
    <View style={{ gap: theme.space(2) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(3) }}>
        <Icon name="download" size={20} color={theme.colors.mutedForeground} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text tone="fg2" numberOfLines={1}>
            {t('harness.progress', { done, total })}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {t('harness.progressFrom')}
          </Text>
        </View>
      </View>
      <ProgressBar value={total ? done / total : 0} />
    </View>
  )
}

/** What came of the move, group by group: brought over, already here, skipped and why, what came over not whole. */
export function HarnessResultSheet({
  scope,
  groups,
  onClose,
}: {
  scope: HarnessScope
  groups: readonly HarnessResultGroup[]
  onClose: () => void
}) {
  const t = useT()
  return (
    <Sheet
      title={t('harness.result')}
      onClose={onClose}
      footer={
        <Button variant="primary" block onPress={onClose}>
          {t('harness.done')}
        </Button>
      }
    >
      <RowGroup>
        {groups.map((group) => (
          <Row
            key={group.kind}
            title={groupTitle(t, group.kind, scope)}
            subtitle={t('harness.counts', {
              moved: group.moved,
              already: group.already,
              skipped: group.skipped.length,
            })}
            {...resultNote(group)}
          />
        ))}
      </RowGroup>
    </Sheet>
  )
}

/** The skipped items and why, then what came over not whole; red only when something was skipped. */
function resultNote(group: HarnessResultGroup): {
  footnote?: string
  footnoteTone?: 'destructive'
  footnoteLines?: number
} {
  const lines = [...group.skipped, ...(group.notes ?? [])].map((s) => `${s.name} — ${s.reason}`)
  if (lines.length === 0) return {}
  return {
    footnote: lines.join('\n'),
    ...(group.skipped.length ? { footnoteTone: 'destructive' as const } : {}),
    footnoteLines: lines.length * 2,
  }
}
