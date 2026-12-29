/*
  `@buff/ui/native` — the React Native face of the design system (#629): the theme made of
  the shared tokens, the primitives, and the presentational screens of the mobile app. Icons
  come from the host (`NativeProvider icons=`), so the package carries no native dependency.
*/
export {
  faceWeight,
  makeTheme,
  NATIVE_FACES,
  NATIVE_ITALIC_FACES,
  NativeProvider,
  useIcons,
  useLocale,
  useT,
  useTheme,
} from './theme.tsx'
export type { FontWeight, NativeHost, NativeProviderProps, NativeTheme, Scheme } from './theme.tsx'
export { ICON_NAMES } from './icons.ts'
export type { IconComponent, IconName, IconProps, IconSet } from './icons.ts'
export { defineStrings, makeTranslate, rubles, registeredStrings } from './i18n.ts'
export type { Dictionary, Locale, Translate } from './i18n.ts'
export { DEFAULT_LOCALE, isLanguageChoice, pickLocale, resolveLocale } from '../shared/locale.ts'
export type { LanguageChoice } from '../shared/locale.ts'
export {
  IMPORT_SOURCE_NAMES,
  IMPORT_SOURCES,
  type ImportProjectView,
  type ImportSource,
  type ImportView,
} from '../shared/import-model.ts'
export {
  aiContextEffective,
  aiContextParse,
  aiContextWords,
  formatTokens,
} from '../shared/ai-modes.ts'
export { S as commonStrings } from './strings/common.ts'
export { auditSectionAbout, auditSectionTitle } from './strings/audit-sections.ts'

export { Icon } from './Icon.tsx'
export { ChatIconGlyph, ChatIconMark } from './ChatIcon.tsx'
export { ChatIconFilterButton, ChatIconFilterSheet, ChatIconSheet } from './ChatIconSheets.tsx'
export { Text, toneColor } from './Text.tsx'
export type { TextProps, TextTone, TextVariant } from './Text.tsx'
export { Button, IconButton } from './Button.tsx'
export {
  BellProvider,
  NotificationsBell,
  TopBarBell,
  bellCount,
  type BellState,
} from './NotificationsBell.tsx'
export type { ButtonProps, ButtonSize, ButtonVariant } from './Button.tsx'
export { Badge, StatusDot, toneColors } from './Badge.tsx'
export type { Tone } from './Badge.tsx'
export { Chip, ChipRow } from './Chip.tsx'
export { Choice } from './Choice.tsx'
export { Card, KeyValue, SectionHeader } from './Card.tsx'
export { Disclosure } from './Disclosure.tsx'
export { ErrorDetails } from './ErrorDetails.tsx'
export { Row, RowGroup, SectionTitle } from './Row.tsx'
export { Callout, EmptyState, Separator, Skeleton, Spinner, Toast } from './Feedback.tsx'
export { DownloadProgress, ProgressBar } from './Download.tsx'
export type { PullArea, PullEvent } from './end-pull.ts'
export { downloadLabel, downloadShare, sizeLabel, type Download } from './download.ts'
export { Avatar, avatarColorFor, avatarColorOf } from './Avatar.tsx'
export { Screen, TabBar, TopBar } from './Screen.tsx'
export { InSight } from '../shared/use-now.ts'
export type { TabItem } from './Screen.tsx'
export { Field, Input, Segmented, SelectField } from './Field.tsx'
export type { InputProps } from './Field.tsx'
export { ConfirmSheet, Sheet } from './Sheet.tsx'
export { CodeBlock, DiffView, HighlightedCode, InlineCode, Terminal } from './Code.tsx'
export { highlight, highlightLine } from './highlight.ts'
export type { Token, TokenKind } from './highlight.ts'
export { Prose } from './Prose.tsx'
export { NativePluginsProvider, useNativePlugins } from './plugin/host.tsx'
export type {
  NativePluginFrameViewProps,
  NativePluginRef,
  NativePluginsHost,
} from './plugin/host.tsx'
export { NativePluginFrame } from './plugin/PluginFrame.tsx'
export { besideFiles, ProseFilesContext, type ProseFiles } from './SelectableFlow.tsx'
export { MessageActions } from './MessageActions.tsx'
export { headingAnchors, headingSlug, parseMarkdown } from './markdown.ts'
export { AnchoredScroll, ProseAnchorsContext, type ProseAnchors } from './prose-anchors.tsx'
export type { Block as MarkdownBlock } from './markdown.ts'
export { CodeInput, QrPlaceholder, SasCode, ScannerFrame } from './Pairing.tsx'

export type {
  Attachment,
  AttentionItem,
  AttentionKind,
  CloudState,
  Install,
  InstallKind,
  InstallStatus,
  PairUsageView,
  Person,
  PicturePolicy,
} from './model.ts'
export { S as homeStrings } from './strings/home.ts'
export { S as statusStrings } from './strings/status.ts'
export { S as settingsStrings } from './strings/settings.ts'
export { S as starterStrings } from './strings/starter.ts'
export { S as tourStrings } from './strings/tour.ts'
export { S as sidebarStrings } from './strings/sidebar.ts'
export { S as incomingStrings } from './strings/incoming.ts'
export {
  InstallBanner,
  NoInternetNote,
  RevokedScreen,
  statusLabel,
  statusTone,
} from './screens/status.tsx'
export { SidebarDrawer } from './screens/sidebar.tsx'
export type {
  DrawerChat,
  DrawerPage,
  DrawerProject,
  DrawerScheduled,
  MachineDrawerContent,
} from './screens/sidebar-machine.tsx'
export type {
  SidebarContent,
  SidebarProject,
  SidebarRecent,
  SidebarSection,
  SidebarSession,
} from './screens/sidebar.tsx'
export {
  EnterCodeScreen,
  PairedScreen,
  PairErrorScreen,
  SasScreen,
  ScanScreen,
  WelcomeScreen,
} from './screens/pairing.tsx'
export type { PairError } from './screens/pairing.tsx'
export { StarterCards } from './screens/starter.tsx'
export { TourScreen } from './screens/tour.tsx'
export type { StarterLink } from './screens/starter.tsx'
export {
  AttentionRow,
  HomeScreen,
  installDetail,
  installIcon,
  InstallRow,
  InstallSwitchButton,
  InstallSwitcherSheet,
} from './screens/home.tsx'

export { StartScreen, START_IDEAS, UsageMeter } from './screens/start.tsx'
export type { StartIdea, StartShut, StartTarget, StartUsage } from './screens/start.tsx'
export { SendChoiceSheet, SubscriptionSheet, TargetSheet } from './screens/start-sheets.tsx'
export { PlansSheet } from './screens/plans-sheet.tsx'
export type { StartPlan } from './screens/plans-sheet.tsx'
export type { StartProject, StartRecent } from './screens/sidebar-start.tsx'
export * from './screens/cabinet/index.ts'
export * from './screens/buffcode/index.ts'
export * from './screens/notifications/index.ts'
export * from './screens/settings/index.ts'
export * from './screens/account/index.ts'
export * from './screens/share/index.ts'
export * from './screens/improve/index.ts'
export { IncomingBar, incomingLine, IncomingScreen } from './screens/incoming.tsx'
export { DropOverlay } from './DropOverlay.tsx'
export type { IncomingPlace } from './screens/incoming.tsx'
export type { FileChoice, SubagentRef, TodoItem, TodoStatus } from './screens/buffcode/model.ts'
