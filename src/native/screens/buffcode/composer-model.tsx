/** @jsxRuntime automatic */
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { Sheet } from '../../Sheet.tsx'
import { useTheme } from '../../theme.tsx'
import type { ComposerView, SheetRow, SheetRowId } from '../../../shared/composer.ts'
import { ComposerChip } from './composer-parts.tsx'

export type { ModelChoice } from '../../../shared/composer.ts'

/**
 * The model in the composer's row (#1072): one chip — the model and its thinking, as one choice
 * of how the agent answers; a press opens `ModelSheet`. The words are `composerView`'s.
 */
export function ModelChip({
  view,
  onPress,
}: {
  view: NonNullable<ComposerView['model']>
  onPress?: () => void
}) {
  return (
    <ComposerChip
      label={view.label}
      chevron
      disabled={view.disabled}
      accessibilityLabel={view.spoken}
      {...(onPress ? { onPress } : {})}
    />
  )
}

const ROW_ICON: Record<SheetRowId, IconName> = {
  thinking: 'brain',
  context: 'layers',
  agent: 'bot',
  details: 'info',
  manage: 'slidersHorizontal',
}

/**
 * How the agent answers (#1072, #1074): the models to pick from with what each is for, then the
 * rows the chat offers — the thinking, the context window, the agent, the chat's details — each
 * with its value under its name, so a long value does not cut the name short.
 */
export function ModelSheet({
  sheet,
  onPick,
  onRow,
  onClose,
}: {
  sheet: ComposerView['sheet']
  onPick?: (id: string) => void
  onRow?: (id: SheetRowId) => void
  onClose?: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  return (
    <Sheet title={sheet.title} onClose={onClose}>
      <RowGroup>
        {sheet.models.map((m) => (
          <Row
            key={m.id}
            title={m.name}
            {...(m.hint ? { subtitle: m.hint } : {})}
            {...(m.id === sheet.current
              ? { trailing: <Icon name="check" size={18} color={c.primary} /> }
              : {})}
            onPress={() => onPick?.(m.id)}
          />
        ))}
      </RowGroup>
      {sheet.rows.length > 0 && (
        <RowGroup>
          {sheet.rows.map((row) => (
            <Row
              key={row.id}
              icon={ROW_ICON[row.id]}
              title={row.title}
              {...(row.value ? { subtitle: row.value } : {})}
              trailing={<Icon name="chevronRight" size={16} color={c.mutedForeground} />}
              onPress={() => onRow?.(row.id)}
            />
          ))}
        </RowGroup>
      )}
    </Sheet>
  )
}

/** A row's choice (#1074): its options with what each means, the one in force marked. */
export function OptionsSheet({
  row,
  onPick,
  onClose,
}: {
  row: SheetRow
  onPick?: (id: string) => void
  onClose?: () => void
}) {
  const theme = useTheme()
  return (
    <Sheet title={row.title} onClose={onClose}>
      <RowGroup>
        {(row.options ?? []).map((o) => (
          <Row
            key={o.id}
            title={o.title}
            {...(o.hint ? { subtitle: o.hint } : {})}
            {...(o.id === row.current
              ? { trailing: <Icon name="check" size={18} color={theme.colors.primary} /> }
              : {})}
            onPress={() => onPick?.(o.id)}
          />
        ))}
      </RowGroup>
    </Sheet>
  )
}
