export { cx } from './cx.ts'
export { Button, buttonClass } from './Button.tsx'
export type { ButtonProps, ButtonSize, ButtonVariant } from './Button.tsx'
export { IconButton } from './IconButton.tsx'
export type { IconButtonProps, IconButtonSize, IconButtonVariant } from './IconButton.tsx'
export { Badge } from './Badge.tsx'
export type { BadgeProps, BadgeTone } from './Badge.tsx'
export { Chip, ChipRow, Segmented } from './Chip.tsx'
export type { ChipProps, SegmentedOption } from './Chip.tsx'
export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './Card.tsx'
export type { CardHeaderProps } from './Card.tsx'
export {
  Field,
  Input,
  Label,
  Select,
  Textarea,
  useFieldControl,
  useFieldLabelId,
} from './Field.tsx'
export { Kbd } from './Kbd.tsx'
export { Spinner } from './Spinner.tsx'
export { WorkingMark } from './WorkingMark.tsx'
export { Skeleton, SkeletonBlock } from './Skeleton.tsx'
export { StatusDot } from './StatusDot.tsx'
export type { StatusTone } from './StatusDot.tsx'
export { Separator } from './Separator.tsx'
export { Dialog, DialogBody, DialogFooter } from './Dialog.tsx'
export type { DialogProps, DialogSize } from './Dialog.tsx'
export { Drawer, DrawerBody, DrawerFooter } from './Drawer.tsx'
export type { DrawerProps, DrawerSide, DrawerSize } from './Drawer.tsx'
export { ConfirmDialog } from './ConfirmDialog.tsx'
export type { ConfirmDialogProps } from './ConfirmDialog.tsx'
export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './DropdownMenu.tsx'
export type { DropdownMenuContentProps } from './DropdownMenu.tsx'
export {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from './ContextMenu.tsx'
export {
  Popover,
  PopoverAnchor,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from './Popover.tsx'
export type { PopoverContentProps } from './Popover.tsx'
export { Tooltip } from './Tooltip.tsx'
export { TabPanel, Tabs } from './Tabs.tsx'
export type { TabItem } from './Tabs.tsx'
export { Switch } from './Switch.tsx'
export { Avatar, avatarColor, nameColor } from './Avatar.tsx'
export { avatarColors } from '../tokens/tokens.ts'
export type { AvatarColor } from '../tokens/tokens.ts'
export type { AvatarProps } from './Avatar.tsx'
export { Combobox } from './Combobox.tsx'
export type { ComboboxOption } from './Combobox.tsx'
export { Toaster } from './Toaster.tsx'
export { dismissToast, toast } from './toast.ts'
export type { ToastAction, ToastKind, ToastOptions } from './toast.ts'
export { Table } from './Table.tsx'
export { StatGrid, StatTile } from './StatTile.tsx'
export { PageHeader, SectionHeader } from './PageHeader.tsx'
export { Callout } from './Callout.tsx'
export { SignInOffer } from './SignInOffer.tsx'
export type { CalloutTone } from './Callout.tsx'
export { ThemeToggle } from './ThemeToggle.tsx'
export { LanguageToggle } from './LanguageToggle.tsx'
export {
  LANGUAGE_STORAGE_KEY,
  LocaleProvider,
  readStoredLanguage,
  systemLanguages,
  useLanguage,
  useLocale,
} from './locale.tsx'
export { useWords, wordsFor } from './words.ts'
export type { Words } from './words.ts'
export { DEFAULT_LOCALE, isLanguageChoice, pickLocale, resolveLocale } from '../shared/locale.ts'
export type { LanguageChoice, Locale } from '../shared/locale.ts'
export { applyTheme, readStoredTheme, resolveTheme, THEME_STORAGE_KEY, useTheme } from './theme.ts'
export type { EffectiveTheme, Theme } from './theme.ts'
export { Checkbox, Count, EmptyState, IconTile, Panel } from './Surface.tsx'
export { ActionRow, Nav, NavGroup, NavItem } from './Nav.tsx'
export type { NavItemProps } from './Nav.tsx'
export { SelectMenu } from './SelectMenu.tsx'
export type { SelectMenuOption, SelectMenuProps } from './SelectMenu.tsx'
export { RadioGroup, RadioItem } from './RadioGroup.tsx'
export { Collapsible, CollapsibleContent, CollapsibleTrigger } from './Collapsible.tsx'
export { Accordion, AccordionItem } from './Accordion.tsx'
export { ScrollArea } from './ScrollArea.tsx'
export { ResizeHandle } from './ResizeHandle.tsx'
export type { ResizeHandleProps } from './ResizeHandle.tsx'
export { CommandList, matchesCommand } from './CommandList.tsx'
export type { CommandItem, CommandListProps } from './CommandList.tsx'
export { SplitButton } from './SplitButton.tsx'
export type { SplitButtonProps } from './SplitButton.tsx'
export { InlineInput } from './InlineInput.tsx'
export type { InlineInputProps } from './InlineInput.tsx'
export { TextShimmer } from './TextShimmer.tsx'
export { ProgressCircle } from './ProgressCircle.tsx'
export type { ProgressCircleProps } from './ProgressCircle.tsx'
export { AnimatedNumber } from './AnimatedNumber.tsx'
export { CopyField } from './CopyField.tsx'
export type { CopyFieldProps } from './CopyField.tsx'
export { TabStrip, TabStripTab, TabStripTrigger } from './TabStrip.tsx'
export type {
  TabStripCloseProps,
  TabStripOrientation,
  TabStripProps,
  TabStripTabProps,
  TabStripTriggerProps,
} from './TabStrip.tsx'
// The app shell and the chat set (#969).
export { BrandMark } from './BrandMark.tsx'
export { AppShell } from './AppShell.tsx'
export type { AppShellProps } from './AppShell.tsx'
export { SidebarBrand, SidebarFrame, SidebarNote, SidebarRail, SidebarSection } from './Sidebar.tsx'
export { ChatRow, SidebarDate, SidebarGroup } from './ChatRow.tsx'
export { RunGroupRow } from './RunGroupRow.tsx'
export { RunCard } from './RunCard.tsx'
export type { RunCardProps } from './RunCard.tsx'
export type { RunGroupRowProps } from './RunGroupRow.tsx'
export { ChatStateIcon } from './ChatStateIcon.tsx'
export { ChatIconGlyph, ChatIconMark } from './ChatIcon.tsx'
export { ChatIconPicker } from './ChatIconPicker.tsx'
export { ChatIconFilter } from './ChatIconFilter.tsx'
export { Crumbs } from './Crumbs.tsx'
export { BackgroundTasks, type BackgroundTasksProps } from './BackgroundTasks.tsx'
export type { ChatRowProps, ChatRowStatus } from './ChatRow.tsx'
export { Meter, UsageMeter, UsageWindows } from './Usage.tsx'
export type { MeterTone, UsageMeterProps, UsageWindowView } from './Usage.tsx'
export { ShortcutList } from './Shortcuts.tsx'
export type { ShortcutView } from './Shortcuts.tsx'
export { CommandDialog } from './CommandDialog.tsx'
export { SearchButton, SearchDialog } from './SearchDialog.tsx'
export type { SearchDialogProps } from './SearchDialog.tsx'
export { useChatSearch } from '../shared/search/index.ts'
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
} from '../shared/search/index.ts'
export { MenuList, MenuListItem, MenuListSeparator } from './MenuList.tsx'
export {
  FileList,
  FileListBar,
  FileListSkeleton,
  FilePreview,
  FilePreviewImage,
  FilePreviewNote,
  FilePreviewPage,
  FilePreviewText,
  FileRow,
} from './Files.tsx'
export type { FileRowProps } from './Files.tsx'
export { SidePanel } from './SidePanel.tsx'
export { TopBar } from './TopBar.tsx'
export { ResponsiveOverlay } from './ResponsiveOverlay.tsx'
export { SettingsGroup, SettingsLayout, SettingsRow } from './SettingsLayout.tsx'
export type { SettingsLayoutProps, SettingsSection } from './SettingsLayout.tsx'
export { useLayoutMode } from './use-layout-mode.ts'
export {
  BREAKPOINTS,
  clampPanelWidth,
  clampSidebarWidth,
  layoutMode,
  MIN_MAIN,
  SIDEBAR_MAX,
  SIDEBAR_MIN,
  sidebarFits,
} from '../shared/layout.ts'
export type { FormFactor, LayoutMode, Pointer } from '../shared/layout.ts'
export { Composer, ComposerSuggest, SendButton, suggestOptionId } from './Composer.tsx'
export type { ComposerProps, SendMode, SuggestItem } from './Composer.tsx'
export { ChatComposer } from './ChatComposer.tsx'
export { useKeyboardInset } from './use-keyboard-inset.ts'
export { KEYBOARD_MIN, keyboardInset } from '../shared/keyboard.ts'
export { QueueChips } from './QueueChips.tsx'
export type { QueuedMessage } from './QueueChips.tsx'
export { OtpInput } from './OtpInput.tsx'
export type { OtpInputProps } from './OtpInput.tsx'
export { PasswordInput } from './PasswordInput.tsx'
export { AuthCard, AuthForm, AuthLinks } from './AuthCard.tsx'
export { OTP_LENGTH, otpClock, RESEND_WAIT, resendWait } from '../shared/otp.ts'
export { enterSends, isSendKey } from '../shared/send-key.ts'
export type { PressedKey } from '../shared/send-key.ts'
export * from './pairing/index.ts'
// Режимы ИИ (#832, эпик #783): уровень мышления и окно контекста по шагам и ролям.
export { AiThinkingSelect } from './ai-modes/AiThinkingSelect.tsx'
export type { AiThinkingSelectProps } from './ai-modes/AiThinkingSelect.tsx'
export { AiContextSelect } from './ai-modes/AiContextSelect.tsx'
export type { AiContextSelectProps } from './ai-modes/AiContextSelect.tsx'
export { AiModeMatrix } from './ai-modes/AiModeMatrix.tsx'
export type { AiModeMatrixProps } from './ai-modes/AiModeMatrix.tsx'
export { AiModeChip, AiModePanel } from './ai-modes/AiModeChip.tsx'
export type { AiModeChipProps, AiModePanelProps } from './ai-modes/AiModeChip.tsx'
export { AiModeParams } from './ai-modes/AiModeParams.tsx'
export type { AiModeParamsProps } from './ai-modes/AiModeParams.tsx'
export { AiModeNote } from './ai-modes/AiModeNote.tsx'
export {
  aiModeGroups,
  cellValue,
  groupSummary,
  patchCell,
  phaseLabel,
  subagentsApply,
} from './ai-modes/model.ts'
export type {
  AiModeCell,
  AiModeGroup,
  AiModeStepDef,
  AiModeRoleDef,
  AiModeCellView,
} from './ai-modes/model.ts'
export {
  AI_CONTEXT_PRESETS,
  AI_THINKING_LEVELS,
  aiContextOptions,
  aiContextPreset,
  aiContextWords,
  aiModeSummary,
  aiThinkingWords,
  formatTokens,
  isAiThinkingLevel,
} from '../shared/ai-modes.ts'
export type { AiContextOption, AiContextPreset, AiThinkingLevel } from '../shared/ai-modes.ts'
export { Markdown } from './Markdown.tsx'
export type { MarkdownProps } from './Markdown.tsx'
export { ChatPluginsProvider, useChatPlugins } from './plugin/host.tsx'
export type { ChatPluginRef, ChatPluginsHost } from './plugin/host.tsx'
export { PluginFrame } from './plugin/PluginFrame.tsx'
export type { PluginFrameProps } from './plugin/PluginFrame.tsx'
export { markdownHtml } from './markdown-html.ts'
export type { MarkdownOptions, MarkdownWords } from './markdown-html.ts'
export {
  ComposerMenu,
  ComposerMenuInfo,
  ComposerMenuItem,
  ComposerMenuLabel,
  ComposerMenuSeparator,
  ComposerMenuSwitch,
} from './ComposerMenu.tsx'
export { TierPicker } from './TierPicker.tsx'
export { ThinkingPicker } from './ThinkingPicker.tsx'
export type { ThinkingOption, TierOption } from './TierPicker.tsx'
export { DropOverlay, useFileDrop } from './DropOverlay.tsx'
export { StatusRow } from './StatusRow.tsx'
export type { StatusRowTone } from './StatusRow.tsx'
export { AttachmentChips } from './AttachmentChips.tsx'
export type { AttachmentChip } from './AttachmentChips.tsx'
export { AttachmentPreview } from './AttachmentPreview.tsx'
export type { AttachmentShown } from './AttachmentPreview.tsx'
export { AssistantMessage, MessageActions, UserMessage } from './Message.tsx'
export type { MessageAction } from './Message.tsx'
export {
  ActivityGroup,
  ActivityList,
  ActivityMore,
  ActivityStep,
  ActivitySummary,
  ActivityProgress,
  StepDetail,
  ThoughtPeek,
} from './Activity.tsx'
export type { ActivityState, StepStatus } from './Activity.tsx'
export { FileCard, MemoryChip, PlanCard, TodoCard } from './ChatCards.tsx'
export { HelperCard } from './HelperCard.tsx'
export { AskedCard } from './AskedCard.tsx'
export type { AskedRow } from './AskedCard.tsx'
export {
  ColorSwatches,
  Facts,
  NoteRow,
  NotesList,
  ResultCard,
  ResultGrid,
  SidebarNest,
} from './Library.tsx'
export type { SwatchOption } from './Library.tsx'
export type { TodoEntry } from './ChatCards.tsx'
export {
  ChatHeader,
  ChatLayout,
  FormDock,
  NoticeRow,
  PlanDock,
  ScrollToEnd,
  TranscriptSkeleton,
  Turn,
  TurnStatus,
} from './ChatParts.tsx'

// The chat's turn as every client draws it (#972): the web client and the desktop window.
export { ChatHostProvider, downloadBlob, useChatHost, type ChatHost } from './chat/host.tsx'
export { TurnView, type TurnActions } from './chat/TurnView.tsx'
export { RevertDialog, RevertedBar } from './chat/Revert.tsx'
export { ClaudeChatNote, type ClaudeChatNoteProps } from './chat/ClaudeChatNote.tsx'
export {
  ExpandAll,
  FAMILY_ICON,
  STEPS_CLOSED,
  StepsToPanel,
  StepRow,
  StepsView,
  Thought,
  shownRows,
  type StepsState,
} from './chat/StepsView.tsx'
export { SentFiles } from './chat/SentFiles.tsx'
export { PictureTiles, type PictureTile } from './PictureTiles.tsx'
export { CompactionNote } from './chat/CompactionNote.tsx'
export { ShowWhole, WholeMessage, type Whole } from './chat/ShowWhole.tsx'
export { useLasting } from '../shared/use-lasting.ts'
export { useTranscriptFollow, type TranscriptFollow } from './chat/follow.ts'
export { TranscriptRows } from './chat/Transcript.tsx'
export {
  ChatImport,
  HarnessImportSection,
  HarnessOffer,
  HarnessProgress,
  HarnessResult,
} from './import/index.ts'
export * from './improve/index.ts'
