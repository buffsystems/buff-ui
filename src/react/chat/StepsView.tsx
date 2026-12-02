/** @jsxRuntime automatic */
// The opened steps of a turn (#969, plan §2.3–2.5): a row per call, long runs folded, the
// model's reasoning between them as text from the «with reasoning» view up, and — in the
// detailed view — what each step took and gave.
import { useState, type Dispatch, type SetStateAction } from 'react'
import {
  BookmarkPlus,
  Code,
  FilePen,
  FilePlus2,
  FileText,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  MessageSquareText,
  PanelRight,
  Plug,
  Search,
  Sparkles,
  SquareTerminal,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import {
  ActivityGroup,
  ActivityList,
  ActivityMore,
  ActivityStep,
  StepDetail,
  ThoughtPeek,
} from '../Activity.tsx'
import { Button } from '../Button.tsx'
import { IconButton } from '../IconButton.tsx'
import { Markdown } from '../Markdown.tsx'
import { Tooltip } from '../Tooltip.tsx'
import { useChatHost } from './host.tsx'
import { ShowWhole } from './ShowWhole.tsx'
import { showsDetails, showsReasoning, type Density } from '../../shared/chat/index.ts'
import {
  boundEntries,
  groupEntries,
  targetParts,
  type Entry,
  type Step,
  type StepFamily,
  type StepGroup,
  type Thought as ThoughtEntry,
  type Turn,
} from '../../shared/chat/index.ts'
import {
  groupLabel,
  noteLine,
  plainText,
  plural,
  span,
  stepDetails,
  stepsNote,
  stepWords,
} from '../../shared/chat/index.ts'

export const FAMILY_ICON: Record<StepFamily, LucideIcon> = {
  read: FileText,
  folder: FolderOpen,
  edit: FilePen,
  create: FilePlus2,
  shell: SquareTerminal,
  search: Search,
  webSearch: Globe,
  webOpen: Globe,
  helper: Users,
  skill: Sparkles,
  connection: Plug,
  draw: ImageIcon,
  code: Code,
  memory: BookmarkPlus,
  other: Wrench,
}

/** One step as a row that opens to what it took and gave: the same row wherever steps are shown. */
export function StepRow({ step, density }: { step: Step; density: Density }) {
  const { t } = useChatHost()
  const [open, setOpen] = useState(false)
  const verbose = showsDetails(density)
  const words = stepWords(step, t, verbose)
  // Every step opens to what it took and gave (#1064), in every view — as on the phone.
  const details = stepDetails(step, t)
  const target = words.target ? targetParts(words.target) : undefined
  return (
    <ActivityStep
      icon={FAMILY_ICON[step.family]}
      verb={words.verb}
      target={target?.head}
      targetTail={target?.tail}
      code={words.code}
      duration={step.ms !== undefined ? span(step.ms, t) : undefined}
      status={step.status}
      statusLabel={t(step.status === 'error' ? 'act.stepFailed' : 'act.stepRunning')}
      {...(details.length > 0 || step.clipped ? { open, onOpenChange: setOpen } : {})}
    >
      {details.map((detail) => (
        <StepDetail key={detail.label} label={detail.label}>
          {detail.text}
        </StepDetail>
      ))}
      {step.clipped && <ShowWhole message={step.message} />}
    </ActivityStep>
  )
}

function EntryRow({ entry, density }: { entry: Entry; density: Density }) {
  if (entry.kind === 'step') return <StepRow step={entry} density={density} />
  if (entry.kind === 'note')
    return <ActivityStep icon={MessageSquareText} verb={noteLine(entry.text)} wrap />
  return <Thought thought={entry} density={density} as="li" />
}

function GroupRow({
  group,
  density,
  open,
  onOpenChange,
}: {
  group: StepGroup
  density: Density
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t, locale } = useChatHost()
  return (
    <ActivityGroup
      icon={FAMILY_ICON[group.family]}
      label={groupLabel(group, t, locale)}
      duration={group.ms !== undefined ? span(group.ms, t) : undefined}
      open={open}
      onOpenChange={onOpenChange}
    >
      {group.steps.map((step) => (
        <StepRow key={step.id} step={step} density={density} />
      ))}
    </ActivityGroup>
  )
}

/** What a turn's opened list keeps while it is closed and opened again (R2-23). */
export interface StepsState {
  /** Folded runs opened by the person. */
  opened: ReadonlySet<string>
  /** The middle of a long list is shown. */
  whole: boolean
}
export const STEPS_CLOSED: StepsState = { opened: new Set(), whole: false }

/** The rows of the opened list as the view shows them. */
export function shownRows(turn: Turn): (Entry | StepGroup)[] {
  // The reasoning stands in its place among the steps in every view (#1016), as on claude.ai:
  // the plain view shows it as a window of its last lines, the others whole.
  return groupEntries(turn.entries)
}

/** «Развернуть всё» / «Свернуть всё» — for the opened line, pinned with it; null — no runs. */
/** Opens a turn's steps in the side panel: at the end of the steps' line, beside «Развернуть всё». */
export function StepsToPanel({ onPanel }: { onPanel: () => void }) {
  const { t } = useChatHost()
  return (
    <Tooltip content={t('panel.stepsOpen')}>
      <IconButton icon={PanelRight} aria-label={t('panel.stepsOpen')} size="sm" onClick={onPanel} />
    </Tooltip>
  )
}

export function ExpandAll({
  turn,
  state,
  onState,
}: {
  turn: Turn
  state: StepsState
  onState: Dispatch<SetStateAction<StepsState>>
}) {
  const { t } = useChatHost()
  const groups = shownRows(turn).filter((e): e is StepGroup => e.kind === 'group')
  if (groups.length === 0) return null
  const all = state.whole && groups.every((g) => state.opened.has(g.id))
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() =>
        onState(
          all
            ? { opened: new Set(), whole: state.whole }
            : { opened: new Set(groups.map((g) => g.id)), whole: true },
        )
      }
    >
      {t(all ? 'act.collapseAll' : 'act.expandAll')}
    </Button>
  )
}

export function StepsView({
  turn,
  density,
  detailed = false,
  state: kept,
  onState: keep,
}: {
  turn: Turn
  density: Density
  /** Each step opens to what it took and gave, whatever the view (the side panel). */
  detailed?: boolean
  /** Held by the turn, so a closed and reopened list is as it was; absent — the list's own. */
  state?: StepsState
  onState?: Dispatch<SetStateAction<StepsState>>
}) {
  const { t, locale } = useChatHost()
  const [own, setOwn] = useState<StepsState>({ opened: new Set(), whole: detailed })
  const state = kept ?? own
  const setState = keep ?? setOwn
  const shown = shownRows(turn)
  const bounded = state.whole ? null : boundEntries(shown)
  // Each thought says how long it took in its own title: the note does not repeat it.
  const note = stepsNote(turn, t, locale, true)
  const row = (entry: Entry | StepGroup) =>
    entry.kind === 'group' ? (
      <GroupRow
        key={entry.id}
        group={entry}
        density={density}
        open={state.opened.has(entry.id)}
        onOpenChange={(open) =>
          setState((have) => {
            const opened = new Set(have.opened)
            if (open) opened.add(entry.id)
            else opened.delete(entry.id)
            return { ...have, opened }
          })
        }
      />
    ) : (
      <EntryRow key={entry.id} entry={entry} density={density} />
    )
  return (
    <ActivityList label={t('act.list')} note={note}>
      {bounded && bounded.hidden.length > 0 ? (
        <>
          {bounded.head.map(row)}
          <ActivityMore
            label={plural('act.more', bounded.hiddenSteps || bounded.hidden.length, t, locale)}
            onClick={() => setState((have) => ({ ...have, whole: true }))}
          />
          {bounded.tail.map(row)}
        </>
      ) : (
        shown.map(row)
      )}
    </ActivityList>
  )
}

/**
 * A thought of the model (#1016): «Размышляет» while it comes, «Думал 12 с» after; the plain view
 * shows its last lines, the views with the reasoning open it whole.
 */
export function Thought({
  thought,
  density,
  as,
}: {
  thought: ThoughtEntry
  density: Density
  as?: 'div' | 'li'
}) {
  const { t } = useChatHost()
  const title = thought.streaming
    ? t('act.thinkingNow')
    : thought.ms !== undefined && thought.ms >= 1000
      ? t('act.thought', { time: span(thought.ms, t) })
      : t('act.reasoning')
  return (
    <ThoughtPeek
      title={title}
      // The window shows plain words (#1064); opened whole, the text is as the model formatted it.
      text={plainText(thought.text)}
      streaming={!!thought.streaming}
      expandLabel={t('act.thoughtExpand')}
      collapseLabel={t('act.thoughtCollapse')}
      defaultOpen={showsReasoning(density)}
      {...(as ? { as } : {})}
    >
      <Markdown source={thought.text} streaming={!!thought.streaming} />
    </ThoughtPeek>
  )
}
