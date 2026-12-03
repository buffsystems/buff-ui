/** @jsxRuntime automatic */
/*
  The phone's face of the one chat composer (#1074). What it shows and with what words is
  `composerView`'s (shared with the web and the desktop window); here it is only drawn: where the
  message goes and the project over the box, the model's chip with its sheet, the work mode and the
  permissions as icons. The sheets it opens put the keyboard away first: they stand where it was.
*/
import { useState } from 'react'
import { Keyboard, View } from 'react-native'
import type { IconName } from '../../icons.ts'
import { Text } from '../../Text.tsx'
import { useLocale, useTheme } from '../../theme.tsx'
import {
  composerView,
  type ChatChoice,
  type ComposerView,
  type SheetRow,
  type SheetRowId,
} from '../../../shared/composer.ts'
import { Composer, type ComposerProps } from './composer.tsx'
import { ModelChip, ModelSheet, OptionsSheet } from './composer-model.tsx'
import { ComposerChip } from './composer-parts.tsx'

export type { ChatChoice, ChatProject, ChatTarget } from '../../../shared/composer.ts'

const TARGET_ICON: Record<NonNullable<ComposerView['target']>['kind'], IconName> = {
  buff: 'brain',
  computer: 'cpu',
  connect: 'qrCode',
}

const away = (then?: () => void) => (then ? () => (Keyboard.dismiss(), then()) : undefined)

/** The chips over the box: where the message goes, the project; a line when the project is missing. */
function OverTheBox({ view, choice }: { view: ComposerView; choice: ChatChoice }) {
  const theme = useTheme()
  const { target, project } = view
  if (!target && !project) return null
  const toTarget = away(choice.target?.onPress)
  const toProject = away(choice.project?.onPress)
  return (
    <View
      style={{ paddingHorizontal: theme.space(3), paddingTop: theme.space(2), gap: theme.space(1) }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space(2) }}>
        {target && (
          <ComposerChip
            icon={TARGET_ICON[target.kind]}
            label={target.label}
            accent
            accessibilityLabel={target.spoken}
            {...(toTarget ? { onPress: toTarget } : {})}
          />
        )}
        {project && (
          <ComposerChip
            icon="folderGit"
            label={project.label}
            chevron
            error={project.error}
            disabled={project.disabled}
            accessibilityLabel={project.spoken}
            {...(toProject ? { onPress: toProject } : {})}
          />
        )}
      </View>
      {view.projectNeeded && (
        <Text variant="caption" tone="destructive" accessibilityLiveRegion="polite">
          {view.projectNeeded}
        </Text>
      )}
    </View>
  )
}

/** The chat's composer (#1074): the box (`Composer`) with what the chat runs with around it. */
export function ChatComposer({
  choice,
  ...box
}: Omit<ComposerProps, 'chips' | 'mode' | 'onModePick' | 'work' | 'onWorkPick'> & {
  choice: ChatChoice
}) {
  const locale = useLocale()
  const [sheet, setSheet] = useState(false)
  // A row of the sheet opened for its options: it takes the sheet's place.
  const [picking, setPicking] = useState<SheetRow | null>(null)
  const view = composerView(choice, locale, { disabled: !!box.disabled })
  const pick: Record<SheetRowId, ((id: string) => void) | undefined> = {
    thinking: choice.onPickVariant,
    context: choice.onPickContext,
    agent: choice.onPickAgent,
    details: undefined,
    manage: undefined,
  }
  const onRow = (id: SheetRowId) => {
    setSheet(false)
    const row = view.sheet.rows.find((r) => r.id === id)
    if (row?.options) setPicking(row)
    else (id === 'details' ? choice.onDetails : choice.onManageModels)?.()
  }
  return (
    <>
      <OverTheBox view={view} choice={choice} />
      <Composer
        {...box}
        {...(view.work ? { work: view.work } : {})}
        {...(choice.onWork ? { onWorkPick: choice.onWork } : {})}
        {...(view.mode ? { mode: view.mode } : {})}
        {...(choice.onMode ? { onModePick: choice.onMode } : {})}
        chips={
          view.model && (
            <ModelChip
              view={view.model}
              onPress={() => (
                Keyboard.dismiss(),
                view.model?.sheet ? setSheet(true) : choice.onModel?.()
              )}
            />
          )
        }
      />
      {sheet && (
        <ModelSheet
          sheet={view.sheet}
          onPick={(id) => (setSheet(false), choice.onPickModel?.(id))}
          onRow={onRow}
          onClose={() => setSheet(false)}
        />
      )}
      {picking && (
        <OptionsSheet
          row={picking}
          onPick={(id) => (setPicking(null), pick[picking.id]?.(id))}
          onClose={() => setPicking(null)}
        />
      )}
    </>
  )
}
