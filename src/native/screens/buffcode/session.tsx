/** @jsxRuntime automatic */
import { ChatIconGlyph } from '../../ChatIcon.tsx'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Animated,
  Platform,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
import { Text } from '../../Text.tsx'
import { useKeyboardShown } from '../../keyboard.ts'
import { OwnChange, useFollowEnd } from '../../follow-end.ts'
import { NATIVE_DRIVER } from '../../motion.ts'
import { useNearTop } from '../../near-top.ts'
import { useEndPull, type PullArea } from '../../end-pull.ts'
import { useLasting } from '../../../shared/use-lasting.ts'
import { StickyScroll } from '../../sticky-scroll.ts'
import { steady, useSteady } from '../../steady.ts'
import { SelectionCopied, useStill } from '../../still.ts'
import { keptItems } from '../../../shared/kept-items.ts'
import { ConfirmSheet } from '../../Sheet.tsx'
import type { Attachment, Install, InstallStatus } from '../../model.ts'
import type { Download } from '../../download.ts'
import { Callout } from '../../Feedback.tsx'
import { COLUMN, column, useWide } from '../../wide.ts'
import { useT, useTheme } from '../../theme.tsx'
import '../../strings/account.ts'
import { useChatAnnouncements } from './announce.ts'
import {
  ChatComposer,
  ComposerSheets,
  useComposerSheets,
  type ChatChoice,
} from './chat-composer.tsx'
import type { ModelChoice } from './composer-model.tsx'
import { QueuedMessages, SentUnread, type QueuedMessage } from './queue.tsx'
import { RevertedBar, RevertSheet } from './revert.tsx'
import type { RevertPreview } from '../../../shared/chat/revert.ts'
import { GoalBar, GoalTaskSheet } from './goal-bar.tsx'
import { SlashSuggestions } from './commands.tsx'
import { DockSending } from './dock-frame.tsx'
import { PermissionDock } from './docks.tsx'
import { McpDock, WebSearchDock, type McpValues } from './docks-more.tsx'
import { FilesView, FileViewer, TerminalView } from './files-terminal.tsx'
import { GitChip } from './git.tsx'
import { TrustStrip } from './trust.tsx'
import type {
  BcProject,
  BackgroundTask,
  BcSession,
  ChangedFile,
  Dock,
  FileChoice,
  GoalBarState,
  FileNode,
  GitState,
  PermissionMode,
  SlashCommand,
  SubagentRef,
  TimelineItem,
  TrustItem,
  Usage,
} from './model.ts'
import { LongChatDock, PlanDock, QuestionDock, type LongChatRemember } from './question-dock.tsx'
import { ClaudeChatNote, type ClaudeChatNoteProps } from './claude-chat-note.tsx'
import { BackgroundNote, JumpToLatest, ReadOnlyNote, WaitingAboveNote } from './session-parts.tsx'
import { LastMoment, momentPlace } from './last-moment.tsx'
import { PullHint, UpdatingLine, useUpdatingHeight } from './updating.tsx'
import { isLive, MachineShell } from './shell.tsx'
import { BackgroundTasksLine, BackgroundTasksSheet } from './background-tasks.tsx'
import { SubagentsLine, SubagentsSheet } from './subagents.tsx'
import { useChatTail } from '../../chat-tail.ts'
import { TimelineRow, type RowHandlers } from './timeline-row.tsx'
import { NearScreenProvider, useNearArea } from '../../near-screen.tsx'
import { ChangesView, UsageView } from './changes-usage.tsx'
import { sessionViews, ViewSwitcher, type SessionView } from './views.tsx'
import type { WorkMode } from './work-mode.tsx'

export interface SessionScreenProps {
  install: Install
  status: InstallStatus
  session: BcSession
  project: BcProject
  items: TimelineItem[]
  running?: boolean
  /** The machine works on the latest turn (#742): since when, for the clock of its line. */
  working?: { since?: number }
  /** When the agent last spoke or did something (#1223), in words: said by the chat's last item. */
  lastMoment?: string
  /** The turn is over, a background task of the chat still goes (#1215): it will go on by itself. */
  background?: boolean
  /** The chat's background tasks (#1226): their count over the box, a press lists them. */
  backgroundTasks?: readonly BackgroundTask[]
  onStopBackgroundTask?: (id: string) => void
  view?: SessionView
  dock?: Dock
  /** Which ask the dock is: another one starts clean, with none of the last one's picks (#1236). */
  dockId?: string
  /** The answer to the dock is on its way (#1236): the dock says so and takes no second one. */
  dockSending?: boolean
  /** The session's goal, shown above the composer (#711). */
  goal?: GoalBarState
  /** The session's subagents (#753, #762): the working ones behind the composer's icon; a tap opens one read-only. */
  subagents?: SubagentRef[]
  /** A subagent's session (#753): no composer and no docks, the parent session answers. */
  readOnly?: boolean
  /**
   * A chat started in Claude Code (#1198): followed here, continued only there — its note stands
   * in place of the composer. A message is still branched from; the chat itself is not changed.
   */
  claudeChat?: ClaudeChatNoteProps
  /** Messages sent while the agent worked (#812): they wait for the end of its turn. */
  queued?: QueuedMessage[]
  onQueuedCancel?: (id: string) => void
  onQueuedSend?: (id: string) => void
  /** Sent into the agent's current turn, not read by it yet (#1297): under the turn at work. */
  sent?: QueuedMessage[]
  trust?: TrustItem[]
  git?: GitState
  changes?: ChangedFile[]
  nodes?: FileNode[]
  /** The opened file; a picture carries `image` (a data: URI) and shows as the picture (#27). */
  openFile?: {
    path: string
    content: string
    language?: string
    image?: string
    /** A page (#808): the host's rendering of it, with «Code» one tap away. */
    page?: ReactNode
    /** The host's viewer of the whole file (#710). */
    preview?: ReactNode
    binary?: { mime: string; bytes: number }
    loading?: boolean
    /** How much of it came (#809). */
    progress?: Download
    /** Only its first part is here; the rest is on its way to be handed on (#1282). */
    partial?: boolean
    fetching?: Download
  }
  terminal?: string[]
  usage?: Usage
  prompt?: string
  attachments?: Attachment[]
  /** The `/` autocomplete is open with this query. */
  slashQuery?: string
  commands?: SlashCommand[]
  model?: string
  /** The models to pick from in the composer's sheet (#1072), and the chosen one's id. */
  models?: ModelChoice[]
  modelId?: string
  onPickModel?: (id: string) => void
  /** The model's thinking mode (#759) by its variant id, named in the context line. */
  variant?: string
  agent?: string
  mode?: PermissionMode
  /** The plan mark (#760): the composer's mode icon shows the plan. */
  plan?: boolean
  loading?: boolean
  /** Where the timeline opens: at the latest message (default) or at the top (a story). */
  initialScroll?: 'end' | 'top'
  onBack?: () => void
  onMenu?: () => void
  onDetails?: () => void
  /** The model's name in the context line opens the model picker (CO-02). */
  onModel?: () => void
  /** The model's thinking modes (#759), picked in the model's sheet; none — the model has none. */
  variants?: string[]
  onPickVariant?: (id: string) => void
  /** The work mode (#894): Work, Plan, Setup — named in the context line, switched in the details. */
  work?: WorkMode
  onView?: (view: SessionView) => void
  onMore?: () => void
  onSide?: () => void
  onPrompt?: (text: string) => void
  /** Where the caret stands in the box (#1146): the next attachment's mark goes there. */
  onPromptSelection?: (at: number) => void
  onSend?: () => void
  onStop?: () => void
  onAttach?: () => void
  onRemoveAttachment?: (id: string) => void
  /** An attachment of the box opened by its chip or its mark (#1201): the host shows it. */
  onOpenAttachment?: (id: string) => void
  /** Older messages above the loaded ones; absent when the timeline starts here. Also asked by
   *  itself as the reader scrolls up near the top (#766). */
  onEarlier?: () => void
  /** The earlier page is on its way. */
  loadingEarlier?: boolean
  /** The latest messages are being asked for (#1242); said once it lasts. */
  updating?: boolean
  /** The chat was pulled up past its end: ask for the latest messages again; ends when they came. */
  onUpdate?: () => Promise<unknown>
  /** Android: the host's view that tells of a pull past the list's end. */
  pullArea?: PullArea
  /** Over the chat's first message, once the timeline starts there: a run's card (#1100). */
  head?: ReactNode
  /** The terminal's command line and whether its command still runs. */
  terminalCommand?: string
  terminalRunning?: boolean
  onTerminalCommand?: (text: string) => void
  onTerminalRun?: () => void
  onTerminalInterrupt?: () => void
  /** The open file goes to a place on the phone (#1282). */
  onSaveFile?: () => void
  onShareFile?: () => void
  /** The open file's whole text goes to the clipboard (#936). */
  onCopyFile?: () => void
  onGoalPause?: () => void
  onGoalResume?: () => void
  onGoalClear?: () => void
  /** The system's viewer of the open file (#710). */
  onPreviewFile?: () => void
  onAddFileToChat?: () => void
  onCommands?: () => void
  onPickCommand?: (name: string) => void
  onMode?: () => void
  /** The permission mode picked from its menu in the composer (#1072). */
  onModePick?: (mode: PermissionMode) => void
  /** The work modes this machine offers (#894), and the one picked in the composer (#1072). */
  works?: WorkMode[]
  onWorkPick?: (work: WorkMode) => void
  onGit?: () => void
  onTrustCheck?: () => void
  onTrustHide?: () => void
  onDecide?: (decision: 'once' | 'always' | 'reject', reason?: string) => void
  /** The answers of every question, in their order; a plan's one answer comes the same way. */
  onReply?: (answers: string[][]) => void
  /** «Пропустить» under the agent's questions. */
  onQuestionDismiss?: () => void
  /** The long-chat question's answer and how long it is kept (#1157). */
  onLongChatReply?: (answer: string, remember: LongChatRemember) => void
  onMcpSend?: (values: McpValues) => void
  onMcpDecline?: () => void
  /** A link in a form (#765): the app opens it outside. */
  onMcpOpen?: (url: string) => void
  onWebSearch?: (providerId: string) => void
  onWebSearchOff?: () => void
  onOpenFile?: (path: string) => void
  /** A file the agent handed over (#708): the app shows it or gives it to the system. */
  onOpenSent?: (file: { path: string; name: string; mime: string }) => void
  /** A picture the person sent was tapped (#1033): the app shows it whole. */
  onOpenPicture?: (picture: { name: string; uri: string }) => void
  /**
   * A picture's tile — the agent's file or the person's attachment, by its id — is on the screen or
   * near it (#1295): the host asks for its preview now, not when the chat opens.
   */
  onNearPicture?: (id: string) => void
  /** A file the person sent was tapped, by its chip or its mark (#1201): the host shows it. */
  onOpenSentAttachment?: (attachment: Attachment) => void
  /** A subagent's card or its line in the bar was tapped (#753). */
  onOpenSubagent?: (sessionID: string) => void
  /** A way on after the model refused a request with files (#757). */
  onFileChoice?: (choice: FileChoice, id: string) => void
  /** A compaction's summary was opened (#761): fetch the whole text. */
  onOpenCompaction?: (id: string) => void
  /** «Show all» under an item the timeline holds only the start of (#903). */
  onShowAll?: (item: TimelineItem) => void
  /** «Отменить» beside «Сохранено в память» (#972); `id` — the memory item. */
  onForgetMemory?: (id: string) => void
  /** The plan's limit as the chat says it (#972): a line, and whether a new message is taken. */
  limit?: { text: string; lead?: string; closed: boolean }
  /** «Использование» beside that line: the account's usage page. */
  onLimitUsage?: () => void
  /** What that button says when the limit is not the account's: «Claude Code». */
  limitAction?: string
  /** Closes the limit's warning (#1050); absent — it cannot be closed (a limit used up). */
  onLimitDismiss?: () => void
  /** «Повторить» under a stopped or failed turn (#972); `id` — its activity item. */
  onRetry?: (id: string) => void
  /** A message is on its way to the machine: another is not sent until it is taken. */
  sending?: boolean
  /** The message the chat is opened at (a search's hit): shown instead of the chat's end. */
  focusItem?: string
  /** Copy a message (#947): its text or Markdown. */
  onCopyMessage?: (text: string) => void
  /** Share a message (#947): a public link with this message picked. */
  onShareMessage?: (id: string) => void
  /** Rewind the chat to the person's message (#1159); the host then opens `revert`. */
  onRevertMessage?: (id: string) => void
  /** Branch a new chat from an answer (#1159). */
  onBranchMessage?: (id: string) => void
  /** The rewind asked about: what it does with the files, as the machine sees it. */
  revert?: RevertPreview
  /** The answer to it: with the files, only the conversation, or not at all (null). */
  onRevertChoice?: (files: boolean | null) => void
  /** The chat is rewound and the rewind can still be taken back: how many files came back. */
  reverted?: { files: number }
  onBringBack?: () => void
  onCloseFile?: () => void
  onRepair?: () => void
}

const DockView = steady(function DockView({
  dock,
  dockId,
  disabled,
  onDecide,
  onReply,
  onQuestionDismiss,
  onLongChatReply,
  onMcpSend,
  onMcpDecline,
  onMcpOpen,
  onWebSearch,
  onWebSearchOff,
}: Pick<
  SessionScreenProps,
  | 'dock'
  | 'dockId'
  | 'onDecide'
  | 'onReply'
  | 'onQuestionDismiss'
  | 'onLongChatReply'
  | 'onMcpSend'
  | 'onMcpDecline'
  | 'onMcpOpen'
  | 'onWebSearch'
  | 'onWebSearchOff'
> & { disabled: boolean }) {
  if (!dock) return null
  switch (dock.kind) {
    case 'permission':
      return <PermissionDock request={dock.request} disabled={disabled} onDecide={onDecide} />
    case 'question':
      if (dock.plan)
        return <PlanDock disabled={disabled} onReply={(answers) => onReply?.([answers])} />
      if (dock.longChat && dock.questions[0])
        return (
          <LongChatDock
            question={dock.questions[0]}
            disabled={disabled}
            onReply={onLongChatReply}
          />
        )
      return (
        <QuestionDock
          {...(dockId === undefined ? {} : { id: dockId })}
          questions={dock.questions}
          {...(dock.index === undefined ? {} : { index: dock.index })}
          disabled={disabled}
          onReply={onReply}
          {...(onQuestionDismiss ? { onDismiss: onQuestionDismiss } : {})}
        />
      )
    case 'mcp':
      return (
        <McpDock
          request={dock.request}
          disabled={disabled}
          onSend={onMcpSend}
          onDecline={onMcpDecline}
          onOpen={onMcpOpen}
        />
      )
    case 'websearch':
      return (
        <WebSearchDock
          request={dock.request}
          disabled={disabled}
          onEnable={onWebSearch}
          onDisable={onWebSearchOff}
        />
      )
  }
})

/** The presses of the composer's chips. */
type ChatPicks = Pick<
  ChatChoice,
  'onPickModel' | 'onModel' | 'onPickVariant' | 'onDetails' | 'onMode' | 'onWork'
>

/** How many screens before the first built row the ones above it are built. */
const BUILD_AHEAD = 3

/** How long after a picture takes its own height the list's growth is no new message. */
const PICTURE_SETTLE_MS = 500

/** Where the list tells of a pull itself (iOS), or nothing is pulled. */
const PlainArea: PullArea = ({ style, children }) => <View style={style}>{children}</View>

/** The session on a phone: the view switcher over one panel, the docks and the composer. */
export function SessionScreen(p: SessionScreenProps) {
  const t = useTheme()
  const tr = useT()
  const live = isLive(p.status)
  const view = p.view ?? 'session'
  const keyboard = useKeyboardShown()
  const kept = useRef<TimelineItem[]>([])
  kept.current = keptItems(kept.current, p.items)
  // While the reader selects text the timeline stands still (#1303).
  const still = useStill(kept.current)
  const items = still.shown
  const since = p.working?.since
  useChatAnnouncements(tr, p.running ?? false, !!p.dock, kept.current)
  // The timeline opens at the latest message, keeps up with the agent while the reader is at the
  // bottom (#703) and offers a way back to it once scrolled up.
  const follow = useFollowEnd(
    p.initialScroll === 'top' || p.focusItem ? 'top' : 'end',
    items.at(-1),
  )
  // Where the chat is scrolled to, for a head that sticks at its top: a helper card's (#1057), a
  // turn's opened steps' (#1216).
  const scrollY = useRef(new Animated.Value(0)).current
  const laidOut = useRef(new Set<() => void>()).current
  const fold = useRef(follow.fold)
  fold.current = follow.fold
  const sticky = useMemo(
    () => ({
      y: scrollY,
      content: () => follow.ref.current?.getInnerViewRef?.(),
      onLaidOut: (hear: () => void) => {
        laidOut.add(hear)
        return () => void laidOut.delete(hear)
      },
      fold: (top: number) => fold.current(top),
    }),
    [scrollY, follow.ref, laidOut],
  )
  // A chat opened from a found place (C2-04) shows that message, once it is in the list.
  const focusAt = p.focusItem
    ? items.findIndex((i) => i.id === p.focusItem || i.id.startsWith(`${p.focusItem}:`))
    : -1
  // Once: the reader is taken to the found place when the chat opens, not thrown there again
  // when the row that shows it changes or a page they loaded later brings it (C4-05).
  const placed = useRef(false)
  const near = useNearArea({
    content: () => follow.ref.current?.getInnerViewRef?.(),
    // Before the found message is shown the view is at no place of its own.
    shown: () => (focusAt >= 0 && !placed.current ? null : follow.inView()),
    scrollBy: follow.shift,
    settling: () => follow.settle(PICTURE_SETTLE_MS),
  })
  /** Where a found message is, when the view was not taken to it; the strip leads there. */
  const [foundAt, setFoundAt] = useState<number | null>(null)
  // The found message is marked for a moment (C3-05): a tint that fades.
  const mark = useRef(new Animated.Value(0)).current
  const fadeMark = () =>
    Animated.timing(mark, {
      toValue: 0,
      duration: 1800,
      delay: 600,
      useNativeDriver: NATIVE_DRIVER,
    }).start()
  // The host gave the place up (the message is gone, or too far back): the chat shows its end.
  const hadFocus = useRef(!!p.focusItem)
  useEffect(() => {
    if (hadFocus.current && !p.focusItem) follow.toEnd()
    hadFocus.current = !!p.focusItem
  })
  // The end of the chat is built first, the rows above as the reader comes near them (#1303).
  const tail = useChatTail(items, { all: p.initialScroll === 'top', keep: focusAt })
  // An earlier page landing above is not «something new below» (C3-06) — while it loads and as
  // it lands.
  const earlier = p.loadingEarlier ?? false
  const settle = useRef(follow.settle)
  settle.current = follow.settle
  useEffect(() => {
    settle.current()
  }, [earlier])
  // A pull is answered at once; the chat's own asking is said only when it lasts.
  const [asked, setAsked] = useState(false)
  const updating = useLasting((p.updating ?? false) || asked, asked ? 0 : undefined)
  const { onUpdate } = p
  const pull = useEndPull(
    onUpdate && !asked
      ? () => {
          setAsked(true)
          const done = () => setAsked(false)
          void onUpdate().then(done, done)
        }
      : undefined,
  )
  const Area = p.pullArea ?? PlainArea
  const updatingHeight = useUpdatingHeight()
  const above = useNearTop(still.behind ? undefined : tail.more, BUILD_AHEAD)
  const top = useNearTop(
    p.loadingEarlier || still.behind || tail.hidden > 0 ? undefined : p.onEarlier,
  )
  const lastItem = items.at(-1)
  const moment = p.lastMoment ? momentPlace(lastItem) : null
  // The rows are drawn again only when their own item changes (#1303): their presses are steady.
  const handlers = useSteady<RowHandlers>({
    onOpenSent: p.onOpenSent,
    onOpenPicture: p.onOpenPicture,
    onNearPicture: p.onNearPicture,
    onOpenAttachment: p.onOpenSentAttachment,
    onOpenSubagent: p.onOpenSubagent,
    onFileChoice: p.onFileChoice,
    onOpenCompaction: p.onOpenCompaction,
    onShowAll: p.onShowAll,
    onCopyMessage: p.onCopyMessage,
    onShareMessage: p.onShareMessage,
    onRevertMessage: p.readOnly || p.claudeChat ? undefined : p.onRevertMessage,
    onBranchMessage: p.readOnly ? undefined : p.onBranchMessage,
    onForgetMemory: p.readOnly ? undefined : p.onForgetMemory,
  })
  const { own, onFound } = useSteady({
    own: follow.own,
    onFound: (e: LayoutChangeEvent) => {
      if (placed.current) return
      placed.current = true
      mark.setValue(1)
      // The reader already took the list in hand while pages were read (C4-04): the place is
      // theirs. The mark stays on the row, so coming to it they see what was found…
      // …and the strip offers the way to it (C7-05): said in words, for a screen reader too, not
      // by colour alone.
      if (follow.inHand()) return setFoundAt(e.nativeEvent.layout.y)
      follow.goTo(e.nativeEvent.layout.y)
      fadeMark()
    },
  })
  // The working subagents (#762): the composer's icon and its list.
  const working = (p.subagents ?? []).filter((x) => x.status === 'running')
  const [subagentsOpen, setSubagentsOpen] = useState(false)
  const tasks = p.backgroundTasks ?? []
  const [tasksOpen, setTasksOpen] = useState(false)
  // What the chat runs with, as the composer shows it (#1074); its sheets are drawn over the
  // whole screen, not in the composer's strip at the foot of the chat (#1101).
  const picks = useSteady<ChatPicks>({
    onPickModel: p.onPickModel,
    onModel: p.onModel,
    onPickVariant: p.onPickVariant,
    onDetails: p.onDetails,
    onMode: p.onModePick,
    onWork: p.onWorkPick,
  })
  const { onMode, ...others } = picks
  const choice: ChatChoice = {
    ...(p.model ? { model: { name: p.model, ...(p.modelId ? { id: p.modelId } : {}) } } : {}),
    ...(p.models ? { models: p.models } : {}),
    ...(p.variant ? { variant: p.variant } : {}),
    ...(p.variants ? { variants: p.variants } : {}),
    ...(p.mode && !p.install.cloud ? { mode: p.mode, ...(onMode ? { onMode } : {}) } : {}),
    work: p.work ?? (p.plan ? 'plan' : 'work'),
    works: p.works ?? [],
    ...others,
  }
  const composerSheets = useComposerSheets()
  const [goalTask, setGoalTask] = useState(false)
  // The side chat is a copy made at a press: it is said first what the press makes (IA-09).
  const [sideAsked, setSideAsked] = useState(false)
  const { wide, twoPane } = useWide()
  /** What a chat opens beside itself: the changes, a file, the terminal, the usage. */
  const pane = (): ReactNode => {
    if (view === 'changes')
      return (
        <ChangesView
          files={p.changes ?? []}
          loading={p.loading}
          disabled={!live}
          onOpenFile={p.onOpenFile}
        />
      )
    if (view === 'files')
      return p.openFile ? (
        <FileViewer
          path={p.openFile.path}
          content={p.openFile.content}
          image={p.openFile.image}
          page={p.openFile.page}
          preview={p.openFile.preview}
          binary={p.openFile.binary}
          loading={p.openFile.loading}
          progress={p.openFile.progress}
          language={p.openFile.language}
          disabled={!live}
          onBack={p.onCloseFile}
          partial={p.openFile.partial}
          fetching={p.openFile.fetching}
          onSave={p.onSaveFile}
          onShare={p.onShareFile}
          onCopy={p.onCopyFile}
          onPreview={p.onPreviewFile}
          onAddToChat={p.onAddFileToChat}
        />
      ) : (
        <FilesView
          nodes={p.nodes ?? []}
          loading={p.loading}
          cloud={p.install.cloud}
          onOpen={p.onOpenFile}
        />
      )
    if (view === 'terminal' && !p.install.cloud)
      return (
        <TerminalView
          lines={p.terminal ?? []}
          command={p.terminalCommand}
          running={p.terminalRunning}
          disabled={!live}
          onCommand={p.onTerminalCommand}
          onRun={p.onTerminalRun}
          onInterrupt={p.onTerminalInterrupt}
        />
      )
    if (view === 'usage' && p.usage) return <UsageView usage={p.usage} plain={p.install.cloud} />
    return null
  }
  const chat = () => {
    return (
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, overflow: 'hidden' }}>
          <Area style={{ flex: 1 }} active={!!onUpdate && !asked} onPull={pull.onAreaPull}>
            <Animated.View style={{ flex: 1, transform: [{ translateY: pull.shift }] }}>
              <Animated.ScrollView
                ref={follow.ref}
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: t.space(4), gap: t.space(4) }}
                // Dragging the conversation puts the keyboard away (#935); a tap on a button in it
                // still acts at once. In a browser any scroll counts as a drag — the view following
                // the opened composer would take the focus out of it (#1072): there, never.
                keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
                keyboardShouldPersistTaps="handled"
                // Android: a text pressed to be selected takes the focus, and the list went to its
                // top — the words under the finger were others (#1303).
                scrollsChildToFocus={false}
                {...still.touch}
                // Every frame: a helper card's head follows the scroll without lagging (#1057).
                scrollEventThrottle={16}
                // The offset drives a helper card's sticky head on the native side (#1057); the
                // handlers still read the scroll as they did.
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
                  useNativeDriver: NATIVE_DRIVER,
                  listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
                    follow.onScroll(e)
                    near.onScroll()
                    pull.onScroll(e)
                    above.onScroll(e)
                    top.onScroll(e)
                  },
                })}
                // The scroll's last place, which a throttled event may have left out.
                onScrollEndDrag={(e) => {
                  scrollY.setValue(e.nativeEvent.contentOffset.y)
                  pull.onScrollEndDrag(e)
                }}
                // A chat shorter than its window is pulled too (iOS).
                alwaysBounceVertical
                onMomentumScrollBegin={() => near.onFly(true)}
                onMomentumScrollEnd={(e) => {
                  scrollY.setValue(e.nativeEvent.contentOffset.y)
                  near.onFly(false)
                }}
                onScrollBeginDrag={() => {
                  follow.onScrollBeginDrag()
                  pull.onScrollBeginDrag()
                  above.onScrollBeginDrag()
                  top.onScrollBeginDrag()
                }}
                onContentSizeChange={(width, height) => {
                  follow.onContentSizeChange(
                    width,
                    height,
                    updating ? updatingHeight + t.space(4) : 0,
                  )
                  for (const hear of laidOut) hear()
                  near.onLaidOut()
                  tail.onLaidOut()
                }}
                onLayout={(e) => {
                  follow.onLayout(e)
                  near.onLaidOut()
                }}
                // An earlier page lands above: the message being read stays where it was (#766).
                maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
              >
                {(p.onEarlier || tail.hidden > 0) && (
                  <Button
                    size="sm"
                    variant="ghost"
                    leadingIcon="history"
                    loading={p.loadingEarlier ?? false}
                    onPress={tail.hidden > 0 ? tail.more : p.onEarlier}
                  >
                    {tr('buffcode.older')}
                  </Button>
                )}
                {!p.onEarlier && tail.hidden === 0 && p.head}
                <StickyScroll.Provider value={sticky}>
                  <SelectionCopied.Provider value={still.release}>
                    <OwnChange.Provider value={own!}>
                      <NearScreenProvider value={near.area}>
                        {/* Every row sits in a View of its own, so the row a found message is shown
                          by is not re-created when it is found — what was opened in it stays open
                          (C5-07). */}
                        {tail.rows.map((item, i) => (
                          <TimelineRow
                            key={item.id}
                            item={item}
                            disabled={!live}
                            handlers={handlers}
                            {...(moment === 'inline' && item === lastItem
                              ? { when: p.lastMoment! }
                              : {})}
                            {...(since !== undefined &&
                            item.kind === 'activity' &&
                            item.state === 'running'
                              ? { since }
                              : {})}
                            {...(i + tail.hidden === focusAt
                              ? { found: mark, onFound: onFound! }
                              : {})}
                          />
                        ))}
                      </NearScreenProvider>
                      {moment === 'under' && <LastMoment words={p.lastMoment!} />}
                      {/* Under the turn, where the reading of a stopped answer ends — not over it. */}
                      {retried && (
                        <View style={{ alignItems: 'flex-start', gap: t.space(2) }}>
                          {retried.kind === 'activity' && retried.reason && (
                            <Text variant="caption" tone="muted">
                              {retried.reason}
                            </Text>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            leadingIcon="refreshCw"
                            onPress={() => (follow.sent(), p.onRetry?.(retried.id))}
                          >
                            {tr('common.retry')}
                          </Button>
                        </View>
                      )}
                      {/* Not among the items: a message after the running turn would read as the next
                        one, and the turn at work as finished (C2-01). */}
                      {p.sent?.map((item) => (
                        <SentUnread key={item.id} item={item} />
                      ))}
                    </OwnChange.Provider>
                  </SelectionCopied.Provider>
                </StickyScroll.Provider>
                {updating && <UpdatingLine />}
              </Animated.ScrollView>
            </Animated.View>
          </Area>
          {onUpdate && <PullHint progress={pull.progress} armed={pull.armed} />}
          {foundAt !== null ? (
            <JumpToLatest
              found
              onPress={() => {
                follow.goTo(foundAt)
                setFoundAt(null)
                fadeMark()
              }}
            />
          ) : (
            (!follow.atEnd || still.behind) && (
              <JumpToLatest
                fresh={follow.fresh || still.behind}
                updating={updating}
                onPress={() => {
                  still.release()
                  follow.toEnd()
                }}
              />
            )
          )}
        </View>
        {p.trust && p.trust.length > 0 && (
          <TrustStrip
            items={p.trust}
            disabled={!live}
            onCheck={p.onTrustCheck}
            onHide={p.onTrustHide}
          />
        )}
        {p.dock && !p.readOnly && working.length > 0 && (
          <SubagentsLine count={working.length} onPress={() => setSubagentsOpen(true)} />
        )}
        {tasks.length > 0 && !p.readOnly && (
          <BackgroundTasksLine
            count={tasks.length}
            waits={!p.running && !p.dock}
            onPress={() => setTasksOpen(true)}
          />
        )}
        {p.background && !p.running && !p.dock && tasks.length === 0 && <BackgroundNote />}
        {p.goal && !p.dock && (
          <GoalBar
            goal={p.goal}
            disabled={!live}
            onPause={p.onGoalPause}
            onResume={p.onGoalResume}
            onClear={p.onGoalClear}
            onTask={() => setGoalTask(true)}
          />
        )}
        {/* A helper's chat is only read, yet what the helper waits for is answered here too (#1018). */}
        <DockSending.Provider key={p.dockId} value={p.dockSending ?? false}>
          <DockView
            dock={p.dock}
            {...(p.dockId === undefined ? {} : { dockId: p.dockId })}
            disabled={!live}
            onDecide={p.onDecide}
            onReply={p.onReply}
            {...(p.onQuestionDismiss ? { onQuestionDismiss: p.onQuestionDismiss } : {})}
            {...(p.onLongChatReply ? { onLongChatReply: p.onLongChatReply } : {})}
            onMcpSend={p.onMcpSend}
            onMcpOpen={p.onMcpOpen}
            onMcpDecline={p.onMcpDecline}
            onWebSearch={p.onWebSearch}
            onWebSearchOff={p.onWebSearchOff}
          />
        </DockSending.Provider>
        {p.slashQuery !== undefined && (
          <SlashSuggestions
            commands={p.commands ?? []}
            query={p.slashQuery}
            onPick={p.onPickCommand}
          />
        )}
        {/* In a reading column the composer's box is its own edge: a rule as wide as the column
            under a header's rule as wide as the window read as two grids (C2-11). */}
        <View
          style={{
            borderTopWidth: wide && !twoPane ? 0 : 1,
            borderTopColor: t.colors.border,
          }}
        >
          {p.readOnly ? (
            p.dock ? null : (
              <ReadOnlyNote />
            )
          ) : p.claudeChat ? (
            <ClaudeChatNote {...p.claudeChat} />
          ) : p.dock ? (
            // A dock waits for the person: the chat input would compete with it. While they type
            // into the dock the note gives its room to it (#935).
            keyboard || p.dockSending ? null : (
              <WaitingAboveNote />
            )
          ) : (
            <>
              {p.git && p.onGit && (
                <View
                  style={{
                    paddingHorizontal: t.space(4),
                    paddingTop: t.space(2),
                    flexDirection: 'row',
                  }}
                >
                  <GitChip state={p.git} disabled={!live} onPress={p.onGit} />
                </View>
              )}
              {p.reverted && p.onBringBack && (
                <View style={{ paddingHorizontal: t.space(3), paddingTop: t.space(2) }}>
                  <RevertedBar files={p.reverted.files} onBringBack={p.onBringBack} />
                </View>
              )}
              <QueuedMessages
                items={p.queued ?? []}
                disabled={!live}
                onCancel={p.onQueuedCancel}
                onSendNow={(id) => (follow.toEnd(), p.onQueuedSend?.(id))}
              />
              {/* The plan's limit, where the person is (SE-02, R2-14): close to its end, or used
                  up — then with the reason a message is not taken. */}
              {p.limit && (
                <View style={{ paddingHorizontal: t.space(3), paddingTop: t.space(2) }}>
                  <Callout
                    tone="warn"
                    icon="zap"
                    title={p.limit.text}
                    {...(p.onLimitDismiss && !p.limit.closed
                      ? { onDismiss: p.onLimitDismiss, dismissLabel: tr('buffcode.limitHide') }
                      : {})}
                    action={
                      p.onLimitUsage ? (
                        <Button size="sm" variant="outline" onPress={p.onLimitUsage}>
                          {p.limitAction ?? tr('account.usage')}
                        </Button>
                      ) : undefined
                    }
                  >
                    {p.limit.lead ?? ''}
                  </Callout>
                </View>
              )}
              {/* A reading period (R2-31): the notice above says why; a box that takes text and
                  sends nothing would contradict it. */}
              {!p.install.reading && (
                <ChatComposer
                  value={p.prompt}
                  running={p.running}
                  disabled={!live}
                  blocked={p.limit?.closed ?? false}
                  // A send on its way makes the button wait (C5-05) — it is still a send button.
                  sending={p.sending ?? false}
                  attachments={p.attachments}
                  onChange={p.onPrompt}
                  {...(p.onPromptSelection ? { onSelection: p.onPromptSelection } : {})}
                  // The person's own send takes the view to the new message (CH-06).
                  onSend={() => (follow.sent(), p.onSend?.())}
                  onStop={p.onStop}
                  onAttach={p.onAttach}
                  onRemoveAttachment={p.onRemoveAttachment}
                  {...(p.onOpenAttachment ? { onOpenAttachment: p.onOpenAttachment } : {})}
                  subagents={working.length}
                  onSubagents={() => setSubagentsOpen(true)}
                  choice={choice}
                  sheets={composerSheets}
                />
              )}
            </>
          )}
        </View>
      </View>
    )
  }
  const opened = pane()
  const { icon } = p.session
  const glyph = useMemo(() => icon && <ChatIconGlyph icon={icon} size={18} />, [icon])
  const side = useMemo(
    () => (
      <IconButton
        icon="messageSquare"
        label={tr('buffcode.sideTitle')}
        onPress={() => setSideAsked(true)}
        disabled={!live}
      />
    ),
    [tr, live],
  )
  // The newest turn, stopped or failed, may be asked again (the host marks it).
  const retried =
    p.onRetry && !p.readOnly && live
      ? [...items].reverse().find((item) => item.kind === 'activity' && item.retry)
      : undefined
  const views = sessionViews(p.install.cloud)
  const beside = twoPane && opened !== null
  return (
    <MachineShell
      install={p.install}
      status={p.status}
      title={p.session.title}
      writes
      mark={glyph}
      // #1066: the chat's place is read over it on every client — its project, then the machine.
      // A chat outside projects (the host gives no project name) names the machine alone.
      subtitle={p.project.name ? `${p.project.name} · ${p.install.name}` : p.install.name}
      onBack={p.onBack}
      onMenu={p.onMenu}
      onRepair={p.onRepair}
      scroll={false}
      actions={side}
    >
      {/* With two panes the strip is the right pane's own; else it heads the one column. */}
      {!beside && (
        <View style={{ borderBottomWidth: 1, borderBottomColor: t.colors.border }}>
          <View style={column(wide)}>
            <ViewSwitcher
              bare
              current={view}
              views={views}
              changes={p.changes?.length}
              onSelect={p.onView}
              onMore={p.onMore}
            />
          </View>
        </View>
      )}
      {/* A phone shows one thing at a time. A wide window (FF-08, CH-09) keeps the transcript and
          shows what was opened beside it; alone, the transcript keeps a reading width (IA-06).
          The tree keeps ONE shape, and a chat that gave way to a file is hidden, not removed:
          its place in the list and what was opened in it are there on return (R2-23). */}
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center' }}>
        <View
          style={
            opened !== null && !twoPane
              ? { display: 'none' }
              : { flex: 1, ...(opened === null && wide ? { maxWidth: COLUMN } : {}) }
          }
        >
          {chat()}
        </View>
        {opened !== null && (
          <View
            style={{
              flex: 1,
              // Alone on a wide window, what was opened keeps the reading column too — the
              // tabs over it do, and a list edge to edge under them read as another screen.
              ...(wide && !twoPane ? { maxWidth: COLUMN } : {}),
              ...(twoPane ? { borderLeftWidth: 1, borderLeftColor: t.colors.border } : {}),
            }}
          >
            {beside && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <ViewSwitcher
                    current={view}
                    views={views.filter((v) => v !== 'session')}
                    changes={p.changes?.length}
                    onSelect={p.onView}
                    onMore={p.onMore}
                  />
                </View>
                <IconButton
                  icon="x"
                  label={tr('common.close')}
                  onPress={() => p.onView?.('session')}
                />
              </View>
            )}
            {opened}
          </View>
        )}
      </View>
      {sideAsked && (
        <ConfirmSheet
          title={tr('buffcode.sideTitle')}
          text={tr('buffcode.sideAskText')}
          confirmLabel={tr('buffcode.sideOpen')}
          onConfirm={() => (setSideAsked(false), p.onSide?.())}
          onClose={() => setSideAsked(false)}
        />
      )}
      {p.revert && p.onRevertChoice && (
        <RevertSheet
          preview={p.revert}
          onRevert={(files) => p.onRevertChoice?.(files)}
          onClose={() => p.onRevertChoice?.(null)}
        />
      )}
      {goalTask && p.goal?.text ? (
        <GoalTaskSheet text={p.goal.text} onClose={() => setGoalTask(false)} />
      ) : null}
      <ComposerSheets choice={choice} sheets={composerSheets} />
      {tasksOpen && tasks.length > 0 && (
        <BackgroundTasksSheet
          tasks={tasks}
          disabled={!live}
          onOpen={(id) => (setTasksOpen(false), p.onOpenSubagent?.(id))}
          {...(p.onStopBackgroundTask ? { onStop: p.onStopBackgroundTask } : {})}
          onClose={() => setTasksOpen(false)}
        />
      )}
      {subagentsOpen && working.length > 0 && (
        <SubagentsSheet
          subagents={working}
          disabled={!live}
          onOpen={(id) => (setSubagentsOpen(false), p.onOpenSubagent?.(id))}
          onClose={() => setSubagentsOpen(false)}
        />
      )}
    </MachineShell>
  )
}
