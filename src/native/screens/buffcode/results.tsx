/** @jsxRuntime automatic */
// «Результаты» on the phone (#1066): the files the agent handed over in chats, newest first — the
// page the web has (#969), in the phone's rows. A card opens the file in the app's viewer and
// names the chat that made it; a file deleted since keeps its card and says so.
import '../../strings/results.ts'
import { Image, Pressable, View } from 'react-native'
import { Button } from '../../Button.tsx'
import { EmptyState } from '../../Feedback.tsx'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import type { Install, InstallStatus } from '../../model.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { FileViewer } from './file-viewer.tsx'
import type { SessionScreenProps } from './session.tsx'
import { Gutter, isLive, MachineShell, skeletonRows } from './shell.tsx'

/** One handed-over file, as the host words it. */
export interface ResultItem {
  id: string
  name: string
  /** «PNG · 312 КБ · 30 нояб.» */
  meta: string
  /** The chat that made it, by its title. */
  chat: string
  icon?: IconName
  /** A picture made small: its address. */
  picture?: string
  /** A text's first lines. */
  excerpt?: string
  /** Deleted since it was handed over. */
  missing?: boolean
}

function ResultRow({
  item,
  disabled,
  onOpen,
  onChat,
}: {
  item: ResultItem
  disabled: boolean
  onOpen?: () => void
  onChat?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  const from = t('results.from', { title: item.chat })
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: theme.radius.lg,
        backgroundColor: c.card,
        overflow: 'hidden',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[item.name, item.meta, item.missing ? t('results.gone') : '']
          .filter(Boolean)
          .join(', ')}
        accessibilityState={{ disabled: disabled || !!item.missing }}
        disabled={disabled || !!item.missing}
        onPress={onOpen}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space(3),
          padding: theme.space(3),
          opacity: item.missing ? 0.6 : 1,
          backgroundColor: pressed ? c.muted : 'transparent',
        })}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: theme.radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            backgroundColor: c.muted,
          }}
        >
          {item.picture ? (
            <Image
              source={{ uri: item.picture }}
              style={{ width: 56, height: 56 }}
              resizeMode="cover"
            />
          ) : (
            <Icon name={item.icon ?? 'fileText'} color={c.mutedForeground} />
          )}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontWeight: '600' }}>
            {item.name}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {item.missing ? `${t('results.gone')} · ${item.meta}` : item.meta}
          </Text>
          {item.excerpt && !item.missing && (
            <Text variant="caption" tone="muted" numberOfLines={2}>
              {item.excerpt}
            </Text>
          )}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={from}
        onPress={onChat}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space(2),
          minHeight: theme.touch,
          paddingHorizontal: theme.space(3),
          borderTopWidth: 1,
          borderTopColor: c.border,
          backgroundColor: pressed ? c.muted : 'transparent',
        })}
      >
        <Icon name="messageSquare" size={16} color={c.mutedForeground} />
        <Text variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
          {from}
        </Text>
        <Icon name="chevronRight" size={16} color={c.mutedForeground} />
      </Pressable>
    </View>
  )
}

export function ResultsScreen({
  install,
  status,
  items,
  loading = false,
  failed = false,
  more = false,
  loadingMore = false,
  openFile,
  onOpen,
  onChat,
  onMore,
  onMenu,
  onRetry,
  onCloseFile,
  onSaveFile,
  onShareFile,
  onCopyFile,
  onPreviewFile,
}: {
  install: Install
  status: InstallStatus
  items: ResultItem[]
  loading?: boolean
  /** The list could not be read: a line and «Повторить». */
  failed?: boolean
  /** The machine has more than the list holds. */
  more?: boolean
  loadingMore?: boolean
  openFile?: SessionScreenProps['openFile']
  onOpen?: (item: ResultItem) => void
  /** The chat that made the file. */
  onChat?: (item: ResultItem) => void
  onMore?: () => void
  onMenu?: () => void
  onRetry?: () => void
  onCloseFile?: () => void
  onSaveFile?: () => void
  onShareFile?: () => void
  onCopyFile?: () => void
  onPreviewFile?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  return (
    <MachineShell
      install={install}
      status={status}
      title={t('sidebar.results')}
      onMenu={onMenu}
      {...(openFile ? { onBack: onCloseFile } : {})}
      scroll={!openFile}
    >
      {openFile ? (
        <FileViewer
          path={openFile.path}
          content={openFile.content}
          image={openFile.image}
          page={openFile.page}
          preview={openFile.preview}
          binary={openFile.binary}
          loading={openFile.loading}
          progress={openFile.progress}
          language={openFile.language}
          disabled={!live}
          onBack={onCloseFile}
          partial={openFile.partial}
          fetching={openFile.fetching}
          onSave={onSaveFile}
          onShare={onShareFile}
          onCopy={onCopyFile}
          onPreview={onPreviewFile}
        />
      ) : (
        <View style={{ paddingTop: theme.space(3), gap: theme.space(3) }}>
          {loading ? (
            skeletonRows(theme, 4)
          ) : failed ? (
            <EmptyState
              icon="wifiOff"
              title={t('results.failed')}
              action={onRetry ? { label: t('common.retry'), onPress: onRetry } : undefined}
            />
          ) : items.length === 0 ? (
            <EmptyState icon="galleryVerticalEnd" title={t('results.empty')} />
          ) : (
            <Gutter gap={theme.space(3)}>
              <Text variant="caption" tone="muted">
                {t('results.lead')}
              </Text>
              {items.map((item) => (
                <ResultRow
                  key={item.id}
                  item={item}
                  disabled={!live}
                  onOpen={() => onOpen?.(item)}
                  onChat={() => onChat?.(item)}
                />
              ))}
              {more && (
                <Button variant="ghost" loading={loadingMore} onPress={onMore}>
                  {t('results.more')}
                </Button>
              )}
            </Gutter>
          )}
        </View>
      )}
    </MachineShell>
  )
}
