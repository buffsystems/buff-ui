/** @jsxRuntime automatic */
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Badge } from '../../Badge.tsx'
import { IconButton } from '../../Button.tsx'
import '../../strings/harness.ts'
import { useT, useTheme } from '../../theme.tsx'
import { TickBox } from '../../TickBox.tsx'
import type { Translate } from '../../i18n.ts'
import {
  harnessAmount,
  harnessTick,
  harnessToggle,
  type HarnessGroupKind,
  type HarnessLeaf,
  type HarnessScope,
} from '../../../shared/harness-import-model.ts'

// The small parts of the Claude Code and Codex offer (#1138): words of a group, the three-state
// tick, the amount, the unfold button, the nested rows.

export const groupTitle = (t: Translate, kind: HarnessGroupKind, scope: HarnessScope) =>
  t(kind === 'memory' && scope === 'project' ? 'harness.memoryProject' : `harness.${kind}`)

export const groupTarget = (t: Translate, kind: HarnessGroupKind, scope: HarnessScope) => {
  if (scope === 'project' && (kind === 'mcp' || kind === 'commands')) return t('harness.repoTo')
  if (scope === 'project' && kind === 'memory') return t('harness.memoryProjectTo')
  return t(`harness.${kind}To`)
}

/** What a row needs to pick: the picked leaves, how to change them, what is unfolded. */
export interface Picking {
  picked: ReadonlySet<string>
  onPick: (next: Set<string>) => void
  expanded: readonly string[]
}

/**
 * The tick of a node: the same square mark as a multiple choice (Choice), filled with a check
 * when all is picked and with a dash when some is; pressing ticks or clears it all.
 */
export function Tick({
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
    <TickBox
      label={label}
      tick={tick}
      disabled={!leaves.some((leaf) => leaf.selectable)}
      onPress={() => picking.onPick(harnessToggle(leaves, picking.picked, tick !== 'all'))}
    />
  )
}

/** «6», or «4 из 6» while only some are picked. */
export function Amount({ leaves, picking }: { leaves: HarnessLeaf[]; picking: Picking }) {
  const t = useT()
  const { picked, total } = harnessAmount(leaves, picking.picked)
  return (
    <Badge>
      {harnessTick(leaves, picking.picked) === 'some'
        ? t('harness.partOf', { picked, total })
        : total}
    </Badge>
  )
}

/** The unfold button at a row's end. */
export function Unfold({ open, onPress }: { open: boolean; onPress: () => void }) {
  const t = useT()
  return (
    <IconButton
      icon={open ? 'chevronDown' : 'chevronRight'}
      label={open ? t('harness.hide') : t('harness.show')}
      onPress={onPress}
    />
  )
}

/** Rows nested under a row of the same card, a step in, a hairline above each. */
export function Nested({ children }: { children: ReactNode[] }) {
  const theme = useTheme()
  return (
    <View style={{ paddingLeft: theme.space(8) }}>
      {children.map((child, i) => (
        <View key={i} style={{ borderTopWidth: 1, borderTopColor: theme.colors.border }}>
          {child}
        </View>
      ))}
    </View>
  )
}
