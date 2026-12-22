/** @jsxRuntime automatic */
// One turn on screen (#969, plan §2.1): the person's message, ONE line of what the agent did
// (its steps open under it), the plan, what it handed over, the answer with its actions, and —
// when the turn did not end with an answer — how it ended and what to do next.
import { memo, useEffect, useState, type ReactNode } from 'react'
import {
  Brain,
  Copy,
  GitBranch,
  Hourglass,
  ListChecks,
  Pencil,
  RotateCcw,
  Undo2,
} from 'lucide-react'
import { ActivityProgress, ActivitySummary } from '../Activity.tsx'
import { AttachmentChips } from '../AttachmentChips.tsx'
import { AttachmentPreview, type AttachmentShown } from '../AttachmentPreview.tsx'
import { Button } from '../Button.tsx'
import { Callout } from '../Callout.tsx'
import { MemoryChip, PlanCard, TodoCard } from '../ChatCards.tsx'
import { HelperCard } from '../HelperCard.tsx'
import { AskedCard } from '../AskedCard.tsx'
import { Turn as TurnBox, TurnStatus } from '../ChatParts.tsx'
import { Markdown } from '../Markdown.tsx'
import { AssistantMessage, MessageActions, UserMessage, type MessageAction } from '../Message.tsx'
import { toast } from '../toast.ts'
import type { MemorySavedRec, SentFileRec } from '../../shared/chat/index.ts'
import { fileMark } from '../../shared/chat/attachment-marks.ts'
import { viewOf } from '../../shared/chat/attachment-view.ts'
import { sizeWords } from '../../shared/chat/words.ts'
import { Moment } from './Moment.tsx'
import { useChatHost } from './host.tsx'
import type { NoteStatus } from '../../shared/chat/index.ts'
import {
  opensByDefault,
  piecesOf,
  progressOf,
  type Density,
  type AskedCard as AskedCardRec,
  type HelperCard as HelperCardRec,
  type SaidPiece,
} from '../../shared/chat/index.ts'
import { downloadBlob } from './host.tsx'
import type { FileLinks } from '../../shared/chat/index.ts'
import { PictureTiles } from '../PictureTiles.tsx'
import { SentFiles } from './SentFiles.tsx'
import { ShowWhole } from './ShowWhole.tsx'
import {
  ExpandAll,
  STEPS_CLOSED,
  StepsToPanel,
  StepsView,
  Thought,
  type StepsState,
} from './StepsView.tsx'
import type { Turn } from '../../shared/chat/index.ts'
import { clock, headlineOf, summaryLine, workBadges, workedLine } from '../../shared/chat/index.ts'

export interface TurnActions {
  /** Absent in a helper's chat (R13-04): it is a view of the helper's work, never changed. */
  retry?: (turn: Turn) => void
  /** Absent in a helper's chat. */
  edit?: (turn: Turn) => void
  /** Absent on a machine that cannot branch, and in a helper's chat. */
  branch?: (turn: Turn) => void
  /** Rewind the chat to this turn's request (#1159). Absent where it cannot, and in a helper's chat. */
  revert?: (turn: Turn) => void
  /** Absent on a machine without memory notes. */
  forget?: (note: MemorySavedRec) => Promise<void>
  /** What became of a saved note since; null — not known yet. */
  noteStatus?: (note: MemorySavedRec) => NoteStatus | null
  /** Asks for a message the transcript holds only the start of. */
  whole?: (message: string) => Promise<void>
  /**
   * The app's own card for a failed turn, in place of the plain words: where it can offer what
   * mends the failure — sign in, another model — and not only say it (the desktop window).
   */
  failure?: (turn: Turn) => ReactNode
  /**
   * The app's own addition under a finished turn's answer — the files the turn changed, with a
   * way to take them back (the desktop window).
   */
  after?: (turn: Turn) => ReactNode
  /**
   * Whether this turn's request can be asked again / changed. Absent — any turn's can. The
   * desktop window asks again only the last request, and neither for a command of its shell.
   */
  canRetry?: (turn: Turn) => boolean
  canEdit?: (turn: Turn) => boolean
  /** A helper's chat (#1057): its address, where the app has one, and the way to open it. */
  helperHref?: (session: string) => string
  openHelper?: (session: string) => void
}

async function copy(text: string, done: string, failed: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    toast(done, 'success', 2000)
  } catch {
    toast(failed, 'error')
  }
}

/**
 * «Сохранено в память» under an answer: what became of the note now — still there (with
 * «Отменить»), changed since or taken out — read from memory, so it holds after a reload. A
 * refusal is said, and the chip keeps what the machine has.
 */
function Saved({
  note,
  forget,
  status,
}: {
  note: MemorySavedRec
  forget?: TurnActions['forget']
  status: NoteStatus | null
}) {
  const { t, refusal } = useChatHost()
  const [busy, setBusy] = useState(false)
  const label =
    status === 'removed' ? 'memory.removed' : status === 'edited' ? 'memory.edited' : 'memory.saved'
  return (
    <MemoryChip
      label={t(label)}
      text={note.text}
      action={
        forget &&
        status === 'saved' && (
          <Button
            variant="ghost"
            size="sm"
            loading={busy}
            onClick={() => {
              setBusy(true)
              forget(note)
                .catch((err: unknown) => toast(refusal?.(err) || t('memory.undoFailed'), 'error'))
                .finally(() => setBusy(false))
            }}
          >
            {t('memory.undo')}
          </Button>
        )
      }
    />
  )
}

const isPicture = (file: SentFileRec): boolean =>
  Boolean(file.data && file.mime?.startsWith('image/'))
const bytesOf = (data: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
const textOf = (data: string): string => new TextDecoder().decode(bytesOf(data))
const dataOf = (file: SentFileRec): string => `data:${file.mime};base64,${file.data}`

/**
 * The files sent with a request: pictures show themselves as tiles and open large (#1033), any
 * other file is a chip that is saved. The transcript holds their bytes back (#1078): pictures are
 * asked for with their message once shown, any other file when it is opened.
 */
function SentWith({
  message,
  files: listed,
  render,
}: {
  message: string
  files: SentFileRec[]
  /** The message drawn with the files (#1146): their view, the numbers of their marks, a mark's press. */
  render: (sent: {
    node: ReactNode
    marks: ReadonlySet<number>
    open: (n: number) => void
  }) => ReactNode
}) {
  const { t, locale, saveFile = downloadBlob, wholeFiles } = useChatHost()
  // #1201: the file opened — what it shows, and its place in the list for «Скачать».
  const [opened, setOpened] = useState<{ i: number; name: string; shown: AttachmentShown } | null>(
    null,
  )
  const [whole, setWhole] = useState<SentFileRec[] | null>(null)
  const files = whole ?? listed
  const heldPicture = listed.some((f) => f.withheld && f.mime?.startsWith('image/'))
  useEffect(() => {
    if (!heldPicture || !wholeFiles) return
    let live = true
    wholeFiles(message).then(
      (got) => live && setWhole(got),
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [message, heldPicture, wholeFiles])
  const withBytes = async (i: number): Promise<SentFileRec | undefined> => {
    if (files[i]?.data || !wholeFiles) return files[i]
    const got = await wholeFiles(message).catch(() => null)
    if (got) setWhole(got)
    return got?.[i]
  }
  // #1146: a file put among the words has a mark there — «[Картинка 1]» — and its number here.
  const rows = files.map((file, i) => ({ file, id: String(i), mark: fileMark(file.mention) }))
  const pictures = rows.filter((row) => isPicture(row.file))
  const others = rows.filter((row) => !isPicture(row.file))
  const nameOf = (file: SentFileRec) => file.name || t('msg.file')
  const save = (i: number) =>
    void withBytes(i).then((file) => {
      if (!file?.data) return
      saveFile(
        new Blob([bytesOf(file.data)], { type: file.mime ?? 'application/octet-stream' }),
        nameOf(file),
      )
    })
  const marks = new Set(rows.flatMap((row) => (row.mark ? [row.mark.n] : [])))
  // #1201: any file opens — a picture large, a text block, a quote or a text file whole, any other
  // by its size, saved from there. Its bytes are asked for when it opens (#1078).
  const shownOf = (row: (typeof rows)[number], file: SentFileRec | undefined): AttachmentShown => {
    if (file?.data && isPicture(file)) return { view: 'picture', src: dataOf(file) }
    const textual = row.mark?.kind === 'text' || row.mark?.kind === 'quote'
    if (file?.data && (textual || viewOf(file.mime, nameOf(file)) === 'text'))
      return { view: 'text', text: textOf(file.data) }
    const bytes = file?.size ?? (file?.data ? bytesOf(file.data).length : undefined)
    return bytes === undefined
      ? { view: 'file' }
      : { view: 'file', size: sizeWords(bytes, t, locale) }
  }
  const show = (i: number) => {
    const row = rows[i]
    if (!row) return
    const name = nameOf(row.file)
    if (row.file.data) return setOpened({ i, name, shown: shownOf(row, row.file) })
    setOpened({ i, name, shown: { view: 'loading' } })
    void withBytes(i).then((file) =>
      setOpened((now) => (now?.i === i ? { i, name, shown: shownOf(row, file) } : now)),
    )
  }
  const open = (n: number) => {
    const i = rows.findIndex((r) => r.mark?.n === n)
    if (i >= 0) show(i)
  }
  const node = (
    <>
      <PictureTiles
        align="end"
        label={t('card.pictures')}
        openLabel={t('card.openImage')}
        items={pictures.map(({ file, id, mark }) => ({
          id,
          name: nameOf(file),
          src: dataOf(file),
          onOpen: () => show(Number(id)),
          ...(mark ? { mark: mark.n } : {}),
        }))}
      />
      <AttachmentChips
        label={t('msg.files')}
        removeLabel=""
        openLabel={t('msg.openFile')}
        items={others.map(({ file, id, mark }) => ({
          id,
          name: nameOf(file),
          kind:
            mark?.kind === 'text' || mark?.kind === 'quote'
              ? mark.kind
              : file.mime?.startsWith('image/')
                ? 'image'
                : 'file',
          ...(mark ? { mark: mark.n } : {}),
          ...(mark?.detail && mark.kind !== 'file' ? { size: mark.detail } : {}),
        }))}
        onOpen={(id) => show(Number(id))}
      />
      {opened && (
        <AttachmentPreview
          name={opened.name}
          shown={opened.shown}
          onClose={() => setOpened(null)}
          {...(opened.shown.view === 'loading' ? {} : { onDownload: () => save(opened.i) })}
        />
      )}
    </>
  )
  return render({ node, marks, open })
}

/**
 * One part of a turn's work (#1056): ONE line of what the agent did, its steps open under it.
 * A turn that handed work to a helper has a part before the helper's card and one after it.
 */
function Work({
  turn,
  caption,
  whole,
  last,
  now,
  density,
  onSteps,
}: {
  turn: Turn
  /** The model's short thought over these actions, where it said nothing (#1072). */
  caption?: string
  /** The whole turn: the side panel shows all of its steps. */
  whole: Turn
  last: boolean
  now: number
  density: Density
  onSteps?: (turn: Turn) => void
}) {
  const { t, locale } = useChatHost()
  const [toggled, setToggled] = useState<boolean | null>(null)
  // The opened list's own state lives with the part: closed and opened again, it is as it was.
  const [stepsState, setStepsState] = useState<StepsState>(STEPS_CLOSED)
  const open = toggled ?? opensByDefault(density, last)
  const running = turn.status === 'running'
  // Running, the line is the latest thing a person understands, and the clock beside it (#1024).
  const line = running ? headlineOf(turn, t).text : summaryLine(turn, now, t, locale)
  const steps = turn.entries.some((e) => e.kind === 'step' || e.kind === 'note')
  // The counts are pills beside the line (#1064): with them the line says the time alone.
  const counted = workBadges(turn, t, locale)
  const badges = counted ? { badges: [counted.rounds, counted.actions], kinds: counted.kinds } : {}
  const label = (counted && !running && workedLine(turn, now, t)) || line
  const thoughts = turn.entries.filter((e) => e.kind === 'thought' && e.text.trim())
  // Steps open; a reasoning-only turn opens to its text in every view (#1016).
  const opens = steps || thoughts.length > 0
  // Closed, a running turn still says how far it got and what the model thinks (#1016).
  const progress = !open ? progressOf(turn, t, locale) : null
  const live = progress?.thinking
    ? turn.entries.find((e) => e.kind === 'thought' && e.id === progress.thinking!.id)
    : undefined
  const ended = turn.status === 'stopped' || turn.status === 'failed'
  const stepsOf = { state: stepsState, onState: setStepsState }
  // The steps' line carries what acts on them: «Развернуть всё» and «open in the panel».
  const expandAll = (
    <>
      <ExpandAll turn={turn} state={stepsState} onState={setStepsState} />
      {onSteps && <StepsToPanel onPanel={() => onSteps(whole)} />}
    </>
  )
  return (
    <>
      {caption && <p className="ui-work-caption">{caption}</p>}
      {line && !ended && (
        <ActivitySummary
          state={turn.status}
          icon={turn.status === 'waiting' ? Hourglass : steps ? ListChecks : Brain}
          label={label ?? line}
          {...badges}
          {...(running ? { said: t('act.running'), meta: clock(now - whole.startedAt) } : {})}
          open={open}
          onOpenChange={opens ? setToggled : undefined}
          action={steps && expandAll}
        >
          {steps ? (
            <StepsView turn={turn} density={density} {...stepsOf} />
          ) : (
            thoughts.map(
              (thought) =>
                thought.kind === 'thought' && (
                  <Thought key={thought.id} thought={thought} density={density} />
                ),
            )
          )}
        </ActivitySummary>
      )}
      {progress && (
        <div className="ui-activity__live">
          <ActivityProgress
            label={t('act.progress')}
            // The line's own pills count the steps (#1064): not said twice.
            steps={counted ? null : progress.steps}
            latest={progress.latest}
          />
          {live?.kind === 'thought' && <Thought thought={live} density="normal" />}
        </div>
      )}
      {ended && steps && (
        <ActivitySummary
          state={turn.status}
          icon={ListChecks}
          label={label ?? ''}
          {...badges}
          open={open}
          onOpenChange={setToggled}
          action={expandAll}
        >
          <StepsView turn={turn} density={density} {...stepsOf} />
        </ActivitySummary>
      )}
    </>
  )
}

const HELPER_STATUS = {
  running: 'helper.running',
  done: 'helper.done',
  error: 'helper.failed',
} as const

/** The agent's questions and the person's answers between the turn's work (#1093). */
function Asked({ card }: { card: AskedCardRec }) {
  const { t } = useChatHost()
  return (
    <AskedCard
      title={t('asked.title')}
      status={card.status}
      statusLabel={t(`asked.${card.status}`)}
      rows={card.items}
      none={t('asked.none')}
      own={t('asked.own')}
    />
  )
}

/** A helper's card between the turn's work (#1057): folded at first, its result inside. */
function Helper({
  card,
  actions,
  links,
}: {
  card: HelperCardRec
  actions: TurnActions
  links: FileLinks | null
}) {
  const host = useChatHost()
  const { t } = host
  const session = card.session
  const href = session ? actions.helperHref?.(session) : undefined
  const open = session && actions.openHelper ? () => actions.openHelper?.(session) : undefined
  return (
    <HelperCard
      agent={card.agent ?? t('helper.default')}
      title={card.title}
      status={card.status}
      statusLabel={t(HELPER_STATUS[card.status])}
      {...(href || open
        ? {
            more: {
              label: t('helper.more'),
              ...(href ? { href } : {}),
              ...(open ? { onOpen: open } : {}),
            },
          }
        : {})}
    >
      {card.output && (
        <>
          <Markdown
            source={card.output}
            textKey={card.id}
            {...(links ? { pathHref: links.textHref, onPath: links.textOpen } : {})}
            {...(host.fileExists ? { pathExists: host.fileExists } : {})}
            {...(host.readFile ? { readImage: host.readFile } : {})}
          />
          {card.clipped && card.status !== 'running' && (
            <ShowWhole message={card.message} whole={actions.whole} />
          )}
        </>
      )}
    </HelperCard>
  )
}

/**
 * What the agent said on its way (#1064): its own text between the parts of its work, read as
 * the answer is — without the answer's actions, which belong to the turn's last text.
 */
function Said({
  said,
  actions,
  links,
}: {
  said: SaidPiece
  actions: TurnActions
  links: FileLinks | null
}) {
  const host = useChatHost()
  return (
    <AssistantMessage>
      <Markdown
        source={said.text}
        textKey={said.id}
        {...(links ? { pathHref: links.textHref, onPath: links.textOpen } : {})}
        {...(host.fileExists ? { pathExists: host.fileExists } : {})}
        {...(host.readFile ? { readImage: host.readFile } : {})}
      />
      {said.clipped && <ShowWhole message={said.message} whole={actions.whole} />}
    </AssistantMessage>
  )
}

export const TurnView = memo(function TurnView({
  turn,
  last,
  now,
  density,
  busy,
  previousModel,
  actions,
  links,
  onSteps,
  editing = false,
}: {
  turn: Turn
  last: boolean
  /** Its request is being edited in the box. */
  editing?: boolean
  /** The clock of a running turn (ms). */
  now: number
  density: Density
  /** The chat is working: nothing can be re-asked meanwhile. */
  busy: boolean
  /** The model of the answer before this one: a model is named only when it changed. */
  previousModel: string | undefined
  actions: TurnActions
  /** Where a file named in the answer or handed over opens. */
  links: FileLinks | null
  /** Opens this turn's steps in the side panel (where there is room for one beside the chat). */
  onSteps?: (turn: Turn) => void
}) {
  const host = useChatHost()
  const { t, locale, modelName } = host
  const running = turn.status === 'running'
  const line = running ? headlineOf(turn, t).text : summaryLine(turn, now, t, locale)
  const steps = turn.entries.some((e) => e.kind === 'step' || e.kind === 'note')
  // The work before a helper, its card, the work after it (#1056).
  const pieces = piecesOf(turn)
  const ended = turn.status === 'stopped' || turn.status === 'failed'
  const number = (n: number) => new Intl.NumberFormat(locale).format(n)
  const time = (at: number) =>
    new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(at)
  const whole = (at: number) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(at)
  const copyAction = (text: string): MessageAction => ({
    id: 'copy',
    icon: Copy,
    label: t('msg.copy'),
    onSelect: () => void copy(text, t('msg.copied'), t('msg.copyFailed')),
  })
  const waitFirst = (label: string) => (busy ? `${label} — ${t('msg.busy')}` : label)
  const model = modelName?.(turn.tier)
  const failure =
    turn.failure?.words?.[locale]?.text ??
    turn.failure?.words?.ru?.text ??
    turn.failure?.words?.en?.text
  // A used-up limit fails again at once: no «retry» until it resets.
  const retry = actions.canRetry?.(turn) === false ? undefined : actions.retry
  const edit = actions.canEdit?.(turn) === false ? undefined : actions.edit
  const retries = turn.failure?.type !== 'provider.quota'

  const user = turn.user
  // The person's message; with its files, their view and the presses of their marks (#1146).
  const said = (
    sent: { node: ReactNode; marks: ReadonlySet<number>; open: (n: number) => void } | null,
  ) =>
    user && (
      <UserMessage
        text={user.text}
        {...(editing ? { marked: t('msg.editingMark') } : {})}
        {...(sent ? { marks: sent.marks, onMark: sent.open } : {})}
        attachments={
          (sent || user.clipped) && (
            <>
              {sent?.node}
              {user.clipped && <ShowWhole message={user.id} whole={actions.whole} />}
            </>
          )
        }
        actions={
          <MessageActions
            label={t('msg.user')}
            aside={<time title={whole(user.at)}>{time(user.at)}</time>}
            items={[
              copyAction(user.text),
              ...(edit
                ? [
                    {
                      id: 'edit',
                      icon: Pencil,
                      label: waitFirst(t('msg.edit')),
                      disabled: busy,
                      onSelect: () => edit?.(turn),
                    },
                  ]
                : []),
              ...(actions.revert
                ? [
                    {
                      id: 'revert',
                      icon: Undo2,
                      label: waitFirst(t('msg.revert')),
                      disabled: busy,
                      onSelect: () => actions.revert?.(turn),
                    },
                  ]
                : []),
            ]}
          />
        }
      />
    )

  return (
    <TurnBox last={last} id={`turn-${turn.id}`}>
      {user &&
        (user.files.length > 0 ? (
          <SentWith message={user.id} files={user.files} render={said} />
        ) : (
          said(null)
        ))}
      {pieces.map((piece) =>
        piece.kind === 'work' ? (
          <Work
            key={piece.turn.id}
            {...(piece.caption ? { caption: piece.caption } : {})}
            turn={piece.turn}
            whole={turn}
            last={last}
            now={now}
            density={density}
            {...(onSteps ? { onSteps } : {})}
          />
        ) : piece.kind === 'said' ? (
          <Said key={piece.said.id} said={piece.said} actions={actions} links={links} />
        ) : piece.kind === 'asked' ? (
          <Asked key={piece.asked.id} card={piece.asked} />
        ) : (
          <Helper key={piece.helper.id} card={piece.helper} actions={actions} links={links} />
        ),
      )}
      {turn.plan && (
        <PlanCard title={t('card.planOfMode')}>
          <Markdown source={turn.plan} />
        </PlanCard>
      )}
      {turn.todos && turn.todos.length > 0 && (
        <TodoCard
          title={t('card.plan')}
          progress={t('card.planProgress', {
            done: turn.todos.filter((item) => item.status === 'completed').length,
            all: turn.todos.length,
          })}
          current={
            (
              turn.todos.find((item) => item.status === 'in_progress') ??
              turn.todos.find((item) => item.status === 'pending')
            )?.content ?? t('todo.allDone')
          }
          items={turn.todos}
          statusLabels={{
            pending: t('todo.pending'),
            in_progress: t('todo.in_progress'),
            completed: t('todo.completed'),
          }}
        />
      )}
      {(turn.answer || turn.files.length > 0 || turn.memory.length > 0) && (
        <AssistantMessage
          actions={
            turn.answer &&
            !turn.answer.streaming && (
              <MessageActions
                label={t('msg.assistant')}
                always={last}
                aside={
                  <>
                    {model && turn.tier !== previousModel ? `${model} · ` : ''}
                    {/* The chat's last answer says how long ago it was, too (#1223). */}
                    {last ? (
                      <Moment turn={turn} />
                    ) : (
                      <time title={whole(turn.answer.at)}>{time(turn.answer.at)}</time>
                    )}
                    {density === 'verbose' && turn.tokens
                      ? ` · ${t('verbose.tokens', {
                          input: number(turn.tokens.input),
                          output: number(turn.tokens.output),
                        })}`
                      : ''}
                  </>
                }
                items={[
                  copyAction(turn.answer.text),
                  ...(turn.user && retries && retry
                    ? [
                        {
                          id: 'retry',
                          icon: RotateCcw,
                          label: waitFirst(t('msg.retry')),
                          disabled: busy,
                          onSelect: () => retry?.(turn),
                        },
                      ]
                    : []),
                  ...(actions.branch
                    ? [
                        {
                          id: 'branch',
                          icon: GitBranch,
                          label: t('msg.branch'),
                          onSelect: () => actions.branch?.(turn),
                        },
                      ]
                    : []),
                ]}
              />
            )
          }
        >
          <SentFiles files={turn.files} links={links} />
          {turn.answer && (
            <Markdown
              source={turn.answer.text}
              streaming={turn.answer.streaming}
              textKey={turn.answer.id}
              {...(links ? { pathHref: links.textHref, onPath: links.textOpen } : {})}
              {...(host.fileExists ? { pathExists: host.fileExists } : {})}
              {...(host.readFile ? { readImage: host.readFile } : {})}
            />
          )}
          {turn.answer?.clipped && !turn.answer.streaming && (
            <ShowWhole message={turn.answer.id} whole={actions.whole} />
          )}
          {turn.memory.map((note) => (
            <Saved
              key={note.id}
              note={note}
              forget={actions.forget}
              status={actions.noteStatus?.(note) ?? null}
            />
          ))}
          {turn.status === 'done' && actions.after?.(turn)}
        </AssistantMessage>
      )}
      {/* Work without an answer under it: how long ago the agent last did something (#1223). */}
      {last && !turn.answer && turn.lastSign && (
        <p className="ui-turn__moment">
          <Moment turn={turn} />
        </p>
      )}
      {ended && (
        <TurnStatus
          tone={turn.status === 'failed' ? 'failed' : 'stopped'}
          label={steps ? (turn.idled ? t('act.idled') : undefined) : (line ?? '')}
          actions={
            turn.user &&
            (retry || edit) && (
              <>
                {retries && retry && (
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => retry?.(turn)}>
                    {t('turn.retry')}
                  </Button>
                )}
                {edit && (
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => edit?.(turn)}>
                    {t('turn.edit')}
                  </Button>
                )}
              </>
            )
          }
        >
          {turn.status === 'failed' &&
            (actions.failure?.(turn) ?? (
              <Callout tone="crit">{failure ?? t('turn.failed')}</Callout>
            ))}
        </TurnStatus>
      )}
    </TurnBox>
  )
})
