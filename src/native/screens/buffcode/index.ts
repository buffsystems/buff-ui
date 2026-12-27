/*
  The Buff Code machine screens (#629): what the window shows of a machine, as phone screens.
  Importing this module registers the area's strings.
*/
import '../../strings/buffcode.ts'
import '../../strings/buffcode-side.ts'
import '../../strings/buffcode-work.ts'
import '../../strings/project.ts'

export type {
  // The cabinet exports its own ChangedFile / Question / QuestionOption: these carry a prefix.
  ChangedFile as BcChangedFile,
  ActivityRow,
  ActivityState,
  ActivityStep,
  Automation,
  AutomationRun,
  BcAgent,
  BcModel,
  BcProject,
  BcSession,
  CompactionStatus,
  Dock,
  FileNode,
  GitState,
  GoalBarState,
  McpField,
  McpRequest,
  PermissionMode,
  PermissionRequest,
  StarterOffer,
  Question as BcQuestion,
  QuestionOption as BcQuestionOption,
  SessionDetails,
  SessionOrigin,
  SideMessage,
  SlashCommand,
  StepKind,
  TimelineItem,
  ToolStatus,
  TrustItem,
  Usage,
  WebSearchRequest,
  Workflow,
  WorkflowArg,
  WorkflowRun,
} from './model.ts'
export { Eyebrow, Gutter, isLive, MachineShell, ORIGIN_ICON, originLabel } from './shell.tsx'
export { ProjectRow, ProjectsScreen, type ProjectSort, type ProjectsView } from './projects.tsx'
export {
  DeleteSessionSheet,
  SessionActionsSheet,
  SessionGroups,
  SessionRow,
  SessionsScreen,
} from './sessions.tsx'
export { MODE_KEY, NewSessionScreen, PermissionModeControl } from './new-session.tsx'
export { PickerSheet } from './picker.tsx'
export { FolderSheet } from './folder-sheet.tsx'
export { variantHint, variantLabel } from './variant.ts'
export { contextLabel, contextOptions } from './context.ts'
export type { ContextOption } from './context.ts'
export { AssistantTurn, TimelinePart, UserTurn } from './timeline-parts.tsx'
export { BackgroundWork, statusTone, ToolCall } from './tool-parts.tsx'
export { Composer, type ComposerProps } from './composer.tsx'
export {
  ChatComposer,
  type ChatChoice,
  type ChatProject,
  type ChatTarget,
} from './chat-composer.tsx'
export { ModelChip, ModelSheet, type ModelChoice } from './composer-model.tsx'
export { QueuedMessages, SentUnread, type QueuedMessage } from './queue.tsx'
export { AttachmentChip, ComposerChip } from './composer-parts.tsx'
export { AttachmentSheet } from './attachment-sheet.tsx'
export { DockFrame, PermissionDock } from './docks.tsx'
export { McpDock, WebSearchDock } from './docks-more.tsx'
export type { McpValues } from './docks-more.tsx'
export { LongChatDock, PLAN_APPROVE, PlanDock, QuestionDock } from './question-dock.tsx'
export type { LongChatRemember } from './question-dock.tsx'
export { ActionPaletteSheet, filterCommands, SlashSuggestions } from './commands.tsx'
export type { PaletteAction } from './commands.tsx'
export { sessionViews, ViewMenu, ViewSwitcher } from './views.tsx'
export { ChangedFileCard, ChangesView, UsageView } from './changes-usage.tsx'
export type { SessionView } from './views.tsx'
export { FilesView, FileViewer, TerminalView } from './files-terminal.tsx'
export { SessionScreen } from './session.tsx'
export type { SessionScreenProps } from './session.tsx'
export { GitChip, GitSheet } from './git.tsx'
export { TrustSheet, TrustStrip } from './trust.tsx'
export { SideConversationScreen } from './side.tsx'
export { SessionDetailsSheet } from './session-details.tsx'
export { WorkModeControl, workModeLabel, type WorkMode } from './work-mode.tsx'
export { AutomationCard, AutomationsScreen } from './automations.tsx'
export { AutomationHistorySheet, DeleteAutomationSheet } from './automation-sheets.tsx'
export { AutomationEditorScreen } from './automation-editor.tsx'
export type { AutomationDraft, ScheduleKind } from './automation-editor.tsx'
export { WorkflowCard, WorkflowsScreen } from './workflows.tsx'
export { WorkflowStartSheet } from './workflow-start.tsx'
export { WorkflowRunScreen } from './workflow-run.tsx'
export {
  MemorySaved,
  MemoryScreen,
  type MemoryNoteRow,
  type MemoryScopeId,
  type MemoryScopeView,
} from './memory.tsx'
export {
  ConnectionsScreen,
  type ConnectionErrors,
  type ConnectionForm,
  type ConnectionPair,
  type ConnectionRow,
  type ConnectionStatus,
} from './connections.tsx'
export { DeleteProjectSheet, ProjectActionsSheet } from './project-sheets.tsx'
export {
  ColourSwatches,
  InstructionsSheet,
  PROJECT_COLORS,
  ProjectFormSheet,
  projectFormChanges,
  type ProjectForm,
} from './project-form.tsx'
export type { RecentHit, TextSearch } from './search-hits.tsx'
export { ChatSearchScreen, SearchField } from './chat-search.tsx'
export { useChatSearch } from '../../../shared/search/index.ts'
export type {
  ChatSearch,
  ChatSearchInput,
  SearchAction,
  SearchChat,
  SearchGroup,
  SearchGroupId,
  SearchHit,
  SearchPage,
  SearchProject,
  SearchRow,
} from '../../../shared/search/index.ts'
export { ProjectFilesScreen, type ProjectEntry } from './project-files.tsx'
export { ResultsScreen, type ResultItem } from './results.tsx'
export { MachineSettingsScreen, type MachinePage } from './machine-settings.tsx'
export {
  ClaudeCodeScreen,
  type ClaudeCodeState,
  type ClaudeCodeView,
  type ClaudeCodeWindow,
  type ClaudeSessionRow,
} from './claude-code.tsx'
export { ClaudeChatNote, type ClaudeChatNoteProps } from './claude-chat-note.tsx'
export { PluginsScreen, type PluginRow } from './plugins.tsx'
export { ImportScreen } from './imports.tsx'
export { HarnessOfferSheet, HarnessProgress, HarnessResultSheet } from './harness.tsx'
export { RunCard } from './run-card.tsx'
export type { RunCardInfo } from './run-card.tsx'
export {
  SendingView,
  sendingFiles,
  type SendingFiles,
  type SendingPhase,
  type SendingProps,
} from './sending.tsx'
