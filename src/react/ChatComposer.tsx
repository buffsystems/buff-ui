/** @jsxRuntime automatic */
/*
  The browser's face of the one chat composer (#1074): the web client and the desktop window send
  through it, the phone through its native twin. What it shows and with what words is
  `composerView`'s (src/shared/composer.ts); here it is only drawn — where the message goes and
  the project over the box; in the box's row «+» (the host's menu), the work mode and the
  permissions as icons with their menus, the model's chip with its panel (the models, then the
  rows — the thinking, the context window, the agent — each opening its options in place).
*/
import { useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  Bot,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  FolderGit2,
  Info,
  Layers,
  Map,
  Pencil,
  Play,
  QrCode,
  ShieldAlert,
  ShieldQuestion,
  SlidersHorizontal,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import {
  composerView,
  type ChatChoice,
  type ComposerView,
  type ModeView,
  type SheetRow,
  type SheetRowId,
  type WorkMode,
} from '../shared/composer.ts'
import type { PermissionMode } from '../shared/chat-model.ts'
import { Composer, type ComposerProps } from './Composer.tsx'
import { cx } from './cx.ts'
import { IconButton } from './IconButton.tsx'
import { useLocale } from './locale.tsx'
import { RadioGroup, RadioItem } from './RadioGroup.tsx'
import { ResponsiveOverlay } from './ResponsiveOverlay.tsx'

const TARGET_ICON: Record<NonNullable<ComposerView['target']>['kind'], LucideIcon> = {
  buff: Brain,
  computer: Cpu,
  connect: QrCode,
}
const WORK_ICON: Record<WorkMode, LucideIcon> = { work: Play, plan: Map, setup: Wrench }
const MODE_ICON: Record<PermissionMode, LucideIcon> = {
  ask: ShieldQuestion,
  edit: Pencil,
  full: ShieldAlert,
  custom: SlidersHorizontal,
}
const ROW_ICON: Record<SheetRowId, LucideIcon> = {
  thinking: Brain,
  context: Layers,
  agent: Bot,
  details: Info,
  manage: SlidersHorizontal,
}

/** The chips over the box: where the message goes, the project; a line when the project is missing. */
function OverTheBox({ view, choice }: { view: ComposerView; choice: ChatChoice }) {
  const { target, project } = view
  if (!target && !project) return null
  const To = target && TARGET_ICON[target.kind]
  return (
    <div className="ui-composer-over">
      <div className="ui-composer-over__chips">
        {target && To && (
          <button
            type="button"
            className="ui-chip ui-composer-over__target"
            aria-label={target.spoken}
            onClick={choice.target?.onPress}
          >
            <To aria-hidden />
            <span>{target.label}</span>
          </button>
        )}
        {project && (
          <button
            type="button"
            className={cx('ui-chip', project.error && 'ui-chip--error')}
            aria-label={project.spoken}
            aria-invalid={project.error || undefined}
            disabled={project.disabled}
            onClick={choice.project?.onPress}
          >
            <FolderGit2 aria-hidden />
            <span>{project.label}</span>
            <ChevronDown aria-hidden />
          </button>
        )}
      </div>
      {view.projectNeeded && (
        <p className="ui-composer-over__error" role="status">
          {view.projectNeeded}
        </p>
      )}
    </div>
  )
}

/** A mode as an icon (#1072): its menu over it, the one in force marked, each with what it means. */
function ModeButton<Id extends string>({
  view,
  icons,
  tone,
  disabled,
  onPick,
}: {
  view: ModeView<Id>
  icons: Record<Id, LucideIcon>
  tone?: 'accent' | 'warning'
  disabled: boolean
  onPick?: (id: Id) => void
}) {
  const [open, setOpen] = useState(false)
  const current = view.options.find((o) => o.id === view.value)
  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={setOpen}
      title={view.label}
      tooltip={`${view.label}: ${current?.title ?? ''}`}
      side="top"
      align="start"
      className="ui-composer-menu"
      trigger={
        <IconButton
          icon={icons[view.value] as LucideIcon}
          aria-label={`${view.label}: ${current?.title ?? ''}`}
          size="sm"
          disabled={disabled}
          className={cx(
            tone === 'accent' && 'ui-composer-mode--accent',
            tone === 'warning' && 'ui-composer-mode--warning',
          )}
        />
      }
    >
      <div className="ui-menu-list" role="menu" aria-label={view.label}>
        {view.options.map((o) => {
          const Icon: LucideIcon = icons[o.id]
          return (
            <button
              key={o.id}
              type="button"
              role="menuitemradio"
              aria-checked={o.id === view.value}
              className="ui-menu-row"
              onClick={() => (setOpen(false), o.id !== view.value && onPick?.(o.id))}
            >
              <Icon aria-hidden className="ui-menu-row__icon" />
              <span className="ui-menu-row__text">
                <span>{o.title}</span>
                {o.hint && <span className="ui-menu-row__hint">{o.hint}</span>}
              </span>
              {o.id === view.value && <Check aria-hidden className="ui-menu-row__trailing" />}
            </button>
          )
        })}
      </div>
    </ResponsiveOverlay>
  )
}

/**
 * The model's chip and its panel (#1074): the models, then the chat's rows; a row with options
 * opens them in the panel's place, «←» comes back. A pick applies at once.
 */
function ModelPicker({ view, choice }: { view: ComposerView; choice: ChatChoice }) {
  const [open, setOpen] = useState(false)
  const [row, setRow] = useState<SheetRow | null>(null)
  const model = view.model
  if (!model) return null
  const pick: Record<SheetRowId, ((id: string) => void) | undefined> = {
    thinking: choice.onPickVariant,
    context: choice.onPickContext,
    agent: choice.onPickAgent,
    details: undefined,
    manage: undefined,
  }
  const close = () => (setOpen(false), setRow(null))
  const chip = (
    <button
      type="button"
      className="ui-chip ui-tier-chip"
      aria-label={model.spoken}
      disabled={model.disabled}
      onClick={model.sheet ? undefined : choice.onModel}
    >
      <span className="ui-tier-chip__name">{model.label}</span>
      <ChevronDown aria-hidden />
    </button>
  )
  if (!model.sheet) return chip
  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
      title={row?.title ?? view.sheet.title}
      side="top"
      align="end"
      className="ui-tier-panel"
      trigger={chip}
    >
      {row ? (
        <div className="ui-tier">
          <button
            type="button"
            className="ui-menu-row ui-composer-back"
            onClick={() => setRow(null)}
          >
            <ArrowLeft aria-hidden className="ui-menu-row__icon" />
            <span className="ui-menu-row__text">{row.title}</span>
          </button>
          <RadioGroup
            value={row.current ?? ''}
            aria-label={row.title}
            onValueChange={(id) => (close(), pick[row.id]?.(id))}
          >
            {(row.options ?? []).map((o) => (
              <RadioItem key={o.id} value={o.id} label={o.title} hint={o.hint} />
            ))}
          </RadioGroup>
        </div>
      ) : (
        <div className="ui-tier">
          <RadioGroup
            value={view.sheet.current ?? ''}
            aria-label={view.sheet.title}
            onValueChange={(id) => (close(), choice.onPickModel?.(id))}
          >
            {view.sheet.models.map((m) => (
              <RadioItem key={m.id} value={m.id} label={m.name} hint={m.hint} />
            ))}
          </RadioGroup>
          {view.sheet.rows.length > 0 && (
            <div className="ui-menu-list ui-composer-rows">
              {view.sheet.rows.map((r) => {
                const Icon = ROW_ICON[r.id]
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="ui-menu-row"
                    onClick={() =>
                      r.options
                        ? setRow(r)
                        : (close(),
                          (r.id === 'details' ? choice.onDetails : choice.onManageModels)?.())
                    }
                  >
                    <Icon aria-hidden className="ui-menu-row__icon" />
                    <span className="ui-menu-row__text">
                      <span>{r.title}</span>
                      {r.value && <span className="ui-menu-row__hint">{r.value}</span>}
                    </span>
                    <ChevronRight aria-hidden className="ui-menu-row__trailing" />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </ResponsiveOverlay>
  )
}

/**
 * The chat's composer (#1074): the box (`Composer`) with what the chat runs with around it.
 * `add` — the host's «+» (a `ComposerMenu`: files, commands, connections).
 */
export function ChatComposer({
  choice,
  add,
  ...box
}: Omit<ComposerProps, 'leading' | 'trailing'> & {
  choice: ChatChoice
  add?: ReactNode
}) {
  const locale = useLocale()
  const disabled = !!box.disabled
  const view = composerView(choice, locale, { disabled })
  return (
    <div className="ui-chat-composer">
      <OverTheBox view={view} choice={choice} />
      <Composer
        {...box}
        leading={
          <>
            {add}
            {view.work && (
              <ModeButton
                view={view.work}
                icons={WORK_ICON}
                disabled={disabled || !!view.work.disabled}
                {...(view.work.value !== 'work' ? { tone: 'accent' as const } : {})}
                {...(choice.onWork ? { onPick: choice.onWork } : {})}
              />
            )}
            {view.mode && (
              <ModeButton
                view={view.mode}
                icons={MODE_ICON}
                disabled={disabled}
                {...(view.mode.value === 'full' ? { tone: 'warning' as const } : {})}
                {...(choice.onMode ? { onPick: choice.onMode } : {})}
              />
            )}
          </>
        }
        trailing={<ModelPicker view={view} choice={choice} />}
      />
    </div>
  )
}
