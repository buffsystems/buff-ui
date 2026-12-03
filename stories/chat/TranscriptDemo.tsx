// The transcript of the chat stories (#969) put together the way the web client does: turns in
// the reading column, the dock at the bottom. Fixtures only.
import { useEffect, useState, type ReactNode } from 'react'
import {
  Brain,
  ChevronDown,
  Copy,
  Download,
  FilePen,
  FilePlus2,
  FileText,
  GitBranch,
  Globe,
  HardDrive,
  Image as ImageIcon,
  ListChecks,
  Pencil,
  Plug,
  RotateCcw,
  Share2,
  SquareTerminal,
  Upload,
  Wrench,
} from 'lucide-react'
import {
  ActivityGroup,
  ActivityList,
  ActivityMore,
  ActivityStep,
  ActivitySummary,
  AssistantMessage,
  AttachmentChips,
  Button,
  ChatHeader,
  ChatLayout,
  Composer,
  ComposerMenu,
  ComposerMenuInfo,
  ComposerMenuItem,
  ComposerMenuLabel,
  ComposerMenuSeparator,
  ComposerMenuSwitch,
  FileCard,
  IconButton,
  Markdown,
  MessageActions,
  PictureTiles,
  SendButton,
  StepDetail,
  ThoughtPeek,
  ThinkingPicker,
  TierPicker,
  Tooltip,
  UserMessage,
  useLayoutMode,
  useLocale,
  type ActivityState,
  type SendMode,
} from '../../src/react/index.ts'
import { useChatWords } from './frame.tsx'
import { CHART, transcriptWords, type TranscriptWords } from './transcript-fixtures.ts'

export const useTranscriptWords = (): TranscriptWords => transcriptWords(useLocale())
const noop = () => {}
const pathHref = (path: string) => (path.startsWith('/home/user/') ? `#file=${path}` : null)

export function Answer({ source }: { source: string }) {
  return <Markdown source={source} pathHref={pathHref} onPath={noop} />
}

export function UserActions() {
  const t = useTranscriptWords()
  return (
    <MessageActions
      label={t.user}
      items={[
        { id: 'copy', icon: Copy, label: t.copy, onSelect: noop },
        { id: 'edit', icon: Pencil, label: t.edit, onSelect: noop },
      ]}
    />
  )
}

export function AnswerActions({ always = false, tier = false }) {
  const t = useTranscriptWords()
  return (
    <MessageActions
      label={t.assistant}
      always={always}
      aside={tier ? `${t.tier} · ${t.time}` : t.time}
      items={[
        { id: 'copy', icon: Copy, label: t.copy, onSelect: noop },
        { id: 'retry', icon: RotateCcw, label: t.retry, onSelect: noop },
        { id: 'branch', icon: GitBranch, label: t.branch, onSelect: noop },
        { id: 'share', icon: Share2, label: t.share, onSelect: noop },
      ]}
    />
  )
}

export type Density = 'normal' | 'thinking' | 'verbose'

/** A path as a step shows it: the folder may be cut, the file's name stays. */
const cut = (path: string) => {
  const at = path.lastIndexOf('/') + 1
  return { target: path.slice(0, at), targetTail: path.slice(at) }
}

/** The steps of the long turn: a folded run, a failed step the agent recovered from, a call
 *  through a connection, reasoning between steps (text only from the «thinking» density up), and
 *  — the list being long — a row that brings back the steps left out. */
export function Steps({
  density,
  running = false,
  all = false,
}: {
  density: Density
  running?: boolean
  /** «Expand all» was pressed on the line above. */
  all?: boolean
}) {
  const t = useTranscriptWords()
  const [group, setGroup] = useState(density === 'verbose' || all)
  const [opened, setOpened] = useState<string | null>(density === 'verbose' ? 'run' : null)
  const [more, setMore] = useState(false)
  useEffect(() => setGroup(all || density === 'verbose'), [all, density])
  const verbose = density === 'verbose'
  const detail = (id: string) =>
    verbose ? { open: opened === id, onOpenChange: (o: boolean) => setOpened(o ? id : null) } : {}
  const thought = (
    <ThoughtPeek
      as="li"
      title={t.thinkingLabel}
      text={t.thinking}
      expandLabel={t.thinkingLabel}
      collapseLabel="—"
      defaultOpen={density !== 'normal'}
    />
  )
  return (
    <ActivityList
      label={t.steps}
      note={density === 'normal' ? `${t.thoughtFor} · ${t.failedSteps}` : t.failedSteps}
    >
      {thought}
      <ActivityStep
        icon={FileText}
        verb={t.read}
        {...cut('/home/user/october/statment.csv')}
        duration={t.sec(1)}
        status="error"
        statusLabel={t.stepFailed}
        code={verbose ? 'read' : undefined}
        {...detail('fail')}
      >
        <StepDetail label={t.output}>{t.failOut}</StepDetail>
      </ActivityStep>
      <ActivityGroup
        icon={FileText}
        label={t.readMany}
        duration={t.sec(9)}
        open={group}
        onOpenChange={setGroup}
      >
        {['statement.csv', 'categories.json', 'september/expenses.csv'].map((name) => (
          <ActivityStep
            key={name}
            icon={FileText}
            verb={t.read}
            {...cut(`/home/user/october/${name}`)}
            duration={t.sec(1)}
            code={verbose ? 'read' : undefined}
          />
        ))}
      </ActivityGroup>
      {more ? (
        <ActivityStep
          icon={Plug}
          verb={t.connection}
          duration={t.sec(3)}
          code={verbose ? 'bank_get_statement' : undefined}
        />
      ) : (
        <ActivityMore label={t.moreSteps} onClick={() => setMore(true)} />
      )}
      <ActivityStep
        icon={SquareTerminal}
        verb={t.ran}
        target={t.command}
        duration={t.sec(14)}
        code={verbose ? 'shell' : undefined}
        {...detail('run')}
      >
        <StepDetail label={t.input}>{t.command}</StepDetail>
        <StepDetail label={t.output}>{t.commandOut}</StepDetail>
      </ActivityStep>
      {thought}
      <ActivityStep
        icon={Globe}
        verb={t.searched}
        target="категории MCC 5411"
        duration={t.sec(2)}
      />
      <ActivityStep icon={FilePlus2} verb={t.created} {...cut('/home/user/october/expenses.csv')} />
      <ActivityStep icon={FilePen} verb={t.edited} {...cut('/home/user/october/build_report.py')} />
      <ActivityStep icon={ImageIcon} verb={t.drew} duration={t.sec(11)} />
      {running && (
        <ActivityStep
          icon={Wrench}
          verb={t.reading}
          {...cut('/home/user/october/statement.csv')}
          status="running"
          statusLabel={t.stepRunning}
        />
      )}
    </ActivityList>
  )
}

export function Summary({
  state,
  label,
  open: openAtStart = false,
  action,
  children,
}: {
  state: ActivityState
  label: string
  open?: boolean
  action?: ReactNode
  children?: ReactNode
}) {
  const t = useTranscriptWords()
  const [open, setOpen] = useState(openAtStart)
  const icon = state === 'running' || state === 'done' ? (children ? Wrench : Brain) : ListChecks
  return (
    <ActivitySummary
      state={state}
      icon={icon}
      label={label}
      {...(state === 'running' ? { said: t.runningSaid, meta: t.runningClock } : {})}
      open={open}
      onOpenChange={children ? setOpen : undefined}
      action={action}
    >
      {children}
    </ActivitySummary>
  )
}

/** A turn's line with its steps: «Expand all» rides the opened line, pinned with it. */
export function StepsSummary({
  state,
  label,
  open = false,
  density,
  running = false,
}: {
  state: ActivityState
  label: string
  open?: boolean
  density: Density
  running?: boolean
}) {
  const t = useTranscriptWords()
  const [all, setAll] = useState(false)
  return (
    <Summary
      state={state}
      label={label}
      open={open}
      action={
        <Button variant="ghost" size="sm" onClick={() => setAll(!all)}>
          {all ? t.collapseAll : t.expandAll}
        </Button>
      }
    >
      <Steps density={density} running={running} all={all} />
    </Summary>
  )
}

export function Cards() {
  const t = useTranscriptWords()
  const download = (
    <Tooltip content={t.download}>
      <IconButton icon={Download} aria-label={t.download} size="sm" />
    </Tooltip>
  )
  return (
    <>
      <PictureTiles
        label={t.pictures}
        openLabel={t.openImage}
        items={[
          {
            id: 'chart',
            name: t.imageName,
            alt: t.image,
            src: CHART,
            href: '#file=chart',
            onOpen: noop,
            actions: download,
          },
        ]}
      />
      <FileCard
        name={t.fileName}
        meta={t.fileMeta}
        note={t.fileNote}
        href="#file=report"
        onOpen={noop}
        actions={download}
      />
    </>
  )
}

/** The composer of a chat, with the «+» menu and the model chip as the web client has them. */
export function DemoComposer({
  mode = 'send' as SendMode,
  text = '',
  menu = false,
  tier = false,
  files = false,
  disabled = false,
}) {
  const w = useChatWords()
  const t = useTranscriptWords()
  const [value, setValue] = useState(text)
  const [menuOpen, setMenuOpen] = useState(menu)
  const [tierOpen, setTierOpen] = useState(tier)
  const [levelOpen, setLevelOpen] = useState(false)
  const [plan, setPlan] = useState(true)
  const [picked, setPicked] = useState('optimal')
  const [level, setLevel] = useState('medium')
  const label = mode === 'stop' ? w.stop : mode === 'queue' ? w.queue : w.send
  return (
    <Composer
      value={value}
      onChange={setValue}
      onSubmit={noop}
      placeholder={w.ask}
      label={w.message}
      disabled={disabled}
      header={
        files && (
          <AttachmentChips
            label={t.attachments}
            removeLabel={t.removeFile}
            onRemove={noop}
            items={[
              { id: '1', name: 'statement-october-2026.csv', size: t.kb, kind: 'file' },
              { id: '2', name: 'receipt.jpg', kind: 'image', state: 'uploading' },
              {
                id: '3',
                name: 'archive-2019-2026.zip',
                kind: 'file',
                state: 'failed',
                problem: t.tooBig,
              },
            ]}
          />
        )
      }
      leading={
        <ComposerMenu label={t.add} open={menuOpen} onOpenChange={setMenuOpen}>
          <ComposerMenuItem icon={Upload} label={t.fromDevice} onSelect={noop} />
          <ComposerMenuItem
            icon={HardDrive}
            label={t.fromStorage}
            hint={t.fromStorageHint}
            onSelect={noop}
          />
          <ComposerMenuSwitch
            icon={ListChecks}
            label={t.planMode}
            hint={t.planModeHint}
            checked={plan}
            onCheckedChange={setPlan}
          />
          <ComposerMenuSeparator />
          <ComposerMenuLabel>{t.connections}</ComposerMenuLabel>
          <ComposerMenuInfo icon={Plug} label={t.connDraw} trailing={t.connOn} />
          <ComposerMenuInfo icon={Plug} label={t.connBank} trailing={t.connAuth} />
          <ComposerMenuItem icon={ChevronDown} label={t.manage} onSelect={noop} />
        </ComposerMenu>
      }
      trailing={
        <>
          {picked !== 'fast' && (
            <ThinkingPicker
              label={t.thinkingLevels}
              levels={t.levels}
              value={level}
              onChange={setLevel}
              open={levelOpen}
              onOpenChange={setLevelOpen}
            />
          )}
          <TierPicker
            label={t.model}
            tiers={t.tiers}
            value={picked}
            onChange={setPicked}
            thinkingLabel={t.thinkingLevels}
            open={tierOpen}
            onOpenChange={setTierOpen}
          />
        </>
      }
      send={<SendButton mode={mode} label={label} disabled={mode === 'send' && !value.trim()} />}
    />
  )
}

/** A chat screen: the title row where the window has no top bar, the transcript, the dock. */
export function ChatDemo({
  children,
  dock,
  floating,
  overlay,
  title,
}: {
  children: ReactNode
  dock: ReactNode
  floating?: ReactNode
  overlay?: ReactNode
  /** The chat's own title, where a story shows a real one. */
  title?: string
}) {
  const w = useChatWords()
  const t = useTranscriptWords()
  const mode = useLayoutMode()
  return (
    <ChatLayout
      label={t.transcript}
      header={mode.topBar ? undefined : <ChatHeader title={<h1>{title ?? w.chatTitle}</h1>} />}
      dock={dock}
      floating={floating}
      overlay={overlay}
    >
      {children}
    </ChatLayout>
  )
}

export function Ask({ long = false }) {
  const t = useTranscriptWords()
  return <UserMessage text={long ? t.askLong : t.ask} actions={<UserActions />} />
}

export function Reply({ children, always = false }: { children: ReactNode; always?: boolean }) {
  return <AssistantMessage actions={<AnswerActions always={always} />}>{children}</AssistantMessage>
}
