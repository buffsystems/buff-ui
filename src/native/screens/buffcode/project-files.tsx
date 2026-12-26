/** @jsxRuntime automatic */
import { View } from 'react-native'
import { EmptyState } from '../../Feedback.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { FileViewer } from './file-viewer.tsx'
import type { SessionScreenProps } from './session.tsx'
import { Gutter, isLive, MachineShell, skeletonRows } from './shell.tsx'
import type { Install, InstallStatus } from '../../model.ts'

/** One entry of a project's folder, as the host words it. */
export interface ProjectEntry {
  name: string
  kind: 'dir' | 'file'
  /** «312 КБ · вчера» for a file; absent for a folder. */
  meta?: string
}

/**
 * A project's files (#972: PR-04): what its chats have made lies in one folder, shared by all of
 * them — and could be seen only from inside a chat, through that chat's «Файлы». Here the folder
 * is browsed from the project itself; a file opens in the app's viewer.
 */
export function ProjectFilesScreen({
  install,
  status,
  project,
  folder,
  entries,
  loading = false,
  failed = false,
  openFile,
  onOpen,
  onUp,
  onBack,
  onMenu,
  title,
  onRetry,
  onCloseFile,
  onSaveFile,
  onShareFile,
  onCopyFile,
  onPreviewFile,
}: {
  install: Install
  status: InstallStatus
  /** The project's name. */
  project: string
  /** Where inside the project the list is: «reports/2026»; empty — its root. */
  folder: string
  entries: ProjectEntry[]
  loading?: boolean
  /** The folder could not be read: a line and «Повторить». */
  failed?: boolean
  openFile?: SessionScreenProps['openFile']
  onOpen?: (entry: ProjectEntry) => void
  /** One folder up; absent at the project's root. */
  onUp?: () => void
  onBack?: () => void
  /** The page of the menu (#1066: the cloud's «Файлы»): the hamburger instead of «back». */
  onMenu?: () => void
  /** The page's name; absent — «Файлы проекта». */
  title?: string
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
      title={title ?? t('buffcode.projectFiles')}
      {...(folder || project ? { subtitle: [project, folder].filter(Boolean).join(' · ') } : {})}
      onBack={onBack}
      onMenu={onMenu}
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
            skeletonRows(theme, 5)
          ) : failed ? (
            <EmptyState
              icon="wifiOff"
              title={t('buffcode.projectFilesFailed')}
              action={onRetry ? { label: t('common.retry'), onPress: onRetry } : undefined}
            />
          ) : (
            <Gutter gap={theme.space(3)}>
              {onUp && (
                <RowGroup>
                  <Row icon="arrowLeft" title={t('buffcode.projectFilesUp')} onPress={onUp} />
                </RowGroup>
              )}
              {entries.length === 0 ? (
                <Text tone="muted" align="center" style={{ padding: theme.space(6) }}>
                  {t(folder ? 'buffcode.folderEmpty' : 'buffcode.projectFilesEmpty')}
                </Text>
              ) : (
                <RowGroup>
                  {entries.map((entry) => (
                    <Row
                      key={`${entry.kind}:${entry.name}`}
                      icon={entry.kind === 'dir' ? 'folder' : 'fileText'}
                      title={entry.name}
                      {...(entry.meta ? { subtitle: entry.meta } : {})}
                      lines={2}
                      chevron={entry.kind === 'dir'}
                      disabled={!live}
                      onPress={() => onOpen?.(entry)}
                    />
                  ))}
                </RowGroup>
              )}
            </Gutter>
          )}
        </View>
      )}
    </MachineShell>
  )
}
