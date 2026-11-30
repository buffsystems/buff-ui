/** @jsxRuntime automatic */
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { avatarColors, type AvatarColor, type ColorToken } from '../../../tokens/tokens.ts'
import { Button } from '../../Button.tsx'
import { Field, Input } from '../../Field.tsx'
import { Icon } from '../../Icon.tsx'
import { Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import '../../strings/project.ts'
import { useT, useTheme } from '../../theme.tsx'

/** What a project is made with (#1008), and what of it «Изменить сведения» changes. */
export interface ProjectForm {
  name: string
  /** For people only: the agent never gets it. */
  description: string
  color: AvatarColor
  /** For the agent: written into the project's instructions; a new project's only. */
  instructions: string
}

/** The palette a project's colour comes from, as the web picks it: grey — «none chosen» — last. */
export const PROJECT_COLORS: readonly AvatarColor[] = [
  ...avatarColors.filter((c) => c !== 'gray'),
  'gray',
]

/** What `project.update` is asked to change: only the fields that differ; '' clears a description. */
export function projectFormChanges(
  was: Pick<ProjectForm, 'name' | 'description' | 'color'>,
  now: Pick<ProjectForm, 'name' | 'description' | 'color'>,
): { name?: string; description?: string; color?: AvatarColor } {
  const name = now.name.trim()
  const description = now.description.trim()
  return {
    ...(name && name !== was.name.trim() ? { name } : {}),
    ...(description !== was.description.trim() ? { description } : {}),
    ...(now.color !== was.color ? { color: now.color } : {}),
  }
}

/** The palette's colours as round swatches, one picked. */
export function ColourSwatches({
  value,
  onChange,
}: {
  value: AvatarColor
  onChange: (color: AvatarColor) => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('project.colour')}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space(2) }}
    >
      {PROJECT_COLORS.map((color) => {
        const picked = color === value
        const token = `avatar${color[0]!.toUpperCase()}${color.slice(1)}` as ColorToken
        return (
          <Pressable
            key={color}
            accessibilityRole="radio"
            accessibilityLabel={t(`project.colour${color[0]!.toUpperCase()}${color.slice(1)}`)}
            accessibilityState={{ checked: picked }}
            aria-checked={picked}
            onPress={() => onChange(color)}
            style={{
              width: theme.touch,
              height: theme.touch,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: theme.colors[token],
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: picked
                  ? `0 0 0 2px ${theme.colors.background}, 0 0 0 4px ${theme.colors.foreground}`
                  : undefined,
              }}
            >
              {picked && <Icon name="check" size={18} color="#ffffff" />}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

/**
 * A new project (#1008), as the market's leaders make one: what it is about, what it is for, how
 * the agent works in it, its colour — only the name is needed. Or «Изменить сведения» of one
 * made: the name, the description, the colour (its instructions have a sheet of their own).
 * `waiting` — the machine is still starting: everything can be filled, «Создать» waits for it.
 */
export function ProjectFormSheet({
  creating = false,
  initial,
  busy = false,
  waiting = false,
  onSave,
  onClose,
}: {
  creating?: boolean
  initial?: Partial<ProjectForm>
  busy?: boolean
  waiting?: boolean
  onSave?: (form: ProjectForm) => void
  onClose?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const [was] = useState<ProjectForm>(() => ({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    color: initial?.color ?? PROJECT_COLORS[0]!,
    instructions: initial?.instructions ?? '',
  }))
  const [form, setForm] = useState(was)
  const set = (part: Partial<ProjectForm>) => setForm((f) => ({ ...f, ...part }))
  const changed = creating
    ? form.name.trim() !== '' || form.description.trim() !== '' || form.instructions.trim() !== ''
    : Object.keys(projectFormChanges(was, form)).length > 0
  const ready = form.name.trim() !== '' && changed && !busy && !waiting
  const save = () =>
    onSave?.({
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),
    })
  return (
    <Sheet
      title={t(creating ? 'buffcode.projectNew' : 'project.details')}
      onClose={onClose}
      unsaved={changed && !busy}
      footer={
        <Button variant="primary" block disabled={!ready} onPress={save}>
          {waiting
            ? t('project.machineStarting')
            : t(creating ? 'buffcode.projectCreate' : 'common.save')}
        </Button>
      }
    >
      <View style={{ gap: theme.space(4) }}>
        {creating && <Text tone="fg2">{t('buffcode.projectNewLead')}</Text>}
        <Field label={t('project.what')}>
          <Input
            value={form.name}
            placeholder={t('buffcode.projectName')}
            accessibilityLabel={t('project.what')}
            autoFocus={creating}
            onChangeText={(name) => set({ name })}
          />
        </Field>
        <Field label={t('project.goal')} hint={t('project.goalHint')}>
          <Input
            rows={3}
            value={form.description}
            placeholder={t('project.goalPlaceholder')}
            accessibilityLabel={t('project.goal')}
            onChangeText={(description) => set({ description })}
          />
        </Field>
        {creating && (
          <Field label={t('project.instructions')} hint={t('project.instructionsHint')}>
            <Input
              rows={4}
              value={form.instructions}
              placeholder={t('project.instructionsNew')}
              accessibilityLabel={t('project.instructions')}
              onChangeText={(instructions) => set({ instructions })}
            />
          </Field>
        )}
        <Field label={t('project.colour')}>
          <ColourSwatches value={form.color} onChange={(color) => set({ color })} />
        </Field>
      </View>
    </Sheet>
  )
}

/**
 * Standing instructions (#1008): how the agent behaves and answers — a project's, from its page
 * and its «…», or the account's and a project's on the memory page. A large box, saved whole;
 * emptied — there are none.
 */
export function InstructionsSheet({
  title,
  text,
  placeholder,
  label,
  onSave,
  onClose,
}: {
  title: string
  text: string
  placeholder: string
  /** What a screen reader calls the box. */
  label: string
  onSave?: (text: string) => void
  onClose?: () => void
}) {
  const t = useT()
  const [value, setValue] = useState(text)
  const changed = value !== text
  return (
    <Sheet
      title={title}
      onClose={onClose}
      unsaved={changed}
      footer={
        <Button variant="primary" block disabled={!changed} onPress={() => onSave?.(value)}>
          {t('common.save')}
        </Button>
      }
    >
      <Input
        rows={10}
        value={value}
        onChangeText={setValue}
        placeholder={placeholder}
        accessibilityLabel={label}
        autoFocus
      />
    </Sheet>
  )
}
