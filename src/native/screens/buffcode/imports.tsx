/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
import { Callout, EmptyState } from '../../Feedback.tsx'
import { Input } from '../../Field.tsx'
import { ProgressBar } from '../../Download.tsx'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup, SectionTitle } from '../../Row.tsx'
import { ConfirmSheet, Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import '../../strings/import.ts'
import { useT, useTheme } from '../../theme.tsx'
import {
  IMPORT_GUIDES,
  IMPORT_SOURCE_NAMES,
  IMPORT_SOURCES,
  importProgress,
  type ImportSource,
  type ImportView,
} from '../../../shared/import-model.ts'
import type { Locale } from '../../../shared/locale.ts'
import { ListSkeleton } from '../cabinet/parts.tsx'
import { Gutter, isLive, MachineShell } from './shell.tsx'

type Open =
  | { kind: 'guide'; source: ImportSource }
  | { kind: 'import'; id: string }
  | { kind: 'rename'; importId: string; project: string; name: string }
  | { kind: 'remove'; id: string }
  | { kind: 'memory'; text: string }
  | null

/** «Из ChatGPT»; архив, который не прочитался, — по имени файла. */
const titleOf = (view: Pick<ImportView, 'source' | 'file'>, t: ReturnType<typeof useT>) =>
  view.source
    ? t('import.from', { source: IMPORT_SOURCE_NAMES[view.source] })
    : t('import.unknownSource', { file: view.file })

/**
 * Import of chats from other AI services (#973): the archive a service exported becomes chats of
 * this machine — the person picks the file, follows the import, sees what came over and what did
 * not, names ChatGPT's nameless projects, removes an import whole, and brings over the memory the
 * services leave out of their exports.
 */
export function ImportScreen({
  install,
  status,
  locale,
  loading = false,
  failed = false,
  imports,
  uploading,
  memoryPrompt,
  when,
  onChoose,
  onOpenLink,
  onOpenProject,
  onRenameProject,
  onRemove,
  onCopy,
  onMemoryAdd,
  onRetry,
  onMenu,
}: {
  install: Install
  status: InstallStatus
  locale: Locale
  loading?: boolean
  /** The imports could not be read — an old machine knows none. */
  failed?: boolean
  /** Fresh first. */
  imports: ImportView[]
  /** The archive on its way to the machine: its name and how far, 0..1. */
  uploading?: { name: string; progress: number }
  /** The prompt for the old service; absent — not fetched yet. */
  memoryPrompt?: string
  /** «12 марта, 14:05» — when an import started, as the host words it. */
  when: (ms: number) => string
  onChoose?: () => void
  onOpenLink?: (url: string) => void
  onOpenProject?: (id: string) => void
  onRenameProject?: (id: string, name: string) => void
  onRemove?: (id: string) => void
  onCopy?: (text: string) => void
  /** The pasted answer; resolves with how many notes were added. */
  onMemoryAdd?: (text: string) => Promise<number>
  onRetry?: () => void
  onMenu?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  const [open, setOpen] = useState<Open>(null)
  const [added, setAdded] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const running = imports.find((i) => i.state === 'running')
  const shown = open?.kind === 'import' ? imports.find((i) => i.id === open.id) : undefined
  const busy = !!uploading || !!running

  const progressCard = () => {
    if (uploading)
      return (
        <View style={{ gap: theme.space(2) }}>
          <Text tone="fg2">{t('import.uploading', { name: uploading.name })}</Text>
          <ProgressBar value={uploading.progress} />
        </View>
      )
    if (!running) return null
    return (
      <View style={{ gap: theme.space(2) }}>
        <Text variant="label">{t('import.running')}</Text>
        <Text tone="fg2">
          {running.total
            ? t('import.runningOf', { passed: running.passed, total: running.total })
            : t('import.reading')}
        </Text>
        <ProgressBar value={importProgress(running)} />
      </View>
    )
  }

  return (
    <>
      <MachineShell install={install} status={status} title={t('import.title')} onMenu={onMenu}>
        <View style={{ gap: theme.space(5), paddingVertical: theme.space(4) }}>
          <Gutter gap={theme.space(3)}>
            <Text tone="fg2">{t('import.lead')}</Text>
            {busy ? (
              progressCard()
            ) : (
              <View style={{ gap: theme.space(1) }}>
                <Button
                  variant="primary"
                  block
                  leadingIcon="upload"
                  disabled={!live}
                  onPress={onChoose}
                >
                  {t('import.choose')}
                </Button>
                <Text tone="muted" variant="caption">
                  {t('import.chooseHint')}
                </Text>
              </View>
            )}
          </Gutter>
          <Gutter gap={theme.space(2)}>
            <SectionTitle>{t('import.howTo')}</SectionTitle>
            <RowGroup>
              {IMPORT_SOURCES.map((source) => (
                <Row
                  key={source}
                  icon="download"
                  title={IMPORT_SOURCE_NAMES[source]}
                  chevron
                  onPress={() => setOpen({ kind: 'guide', source })}
                />
              ))}
            </RowGroup>
          </Gutter>
          <Gutter gap={theme.space(2)}>
            <RowGroup>
              <Row
                icon="brain"
                title={t('import.memory')}
                subtitle={t('import.memoryHint')}
                lines={3}
                chevron
                disabled={!live}
                onPress={() => {
                  setAdded(null)
                  setOpen({ kind: 'memory', text: '' })
                }}
              />
            </RowGroup>
          </Gutter>
          {loading ? (
            <Gutter>
              <ListSkeleton rows={2} />
            </Gutter>
          ) : failed ? (
            <EmptyState
              icon="history"
              title={t('import.loadFailed')}
              action={onRetry ? { label: t('import.retry'), onPress: onRetry } : undefined}
            />
          ) : imports.length > 0 ? (
            <Gutter gap={theme.space(2)}>
              <SectionTitle>{t('import.history')}</SectionTitle>
              <RowGroup>
                {imports.map((view) => (
                  <Row
                    key={view.id}
                    icon="archive"
                    title={`${titleOf(view, t)} · ${when(view.started)}`}
                    subtitle={
                      view.state === 'failed'
                        ? `${t('import.failed')}: ${view.error ?? ''}`
                        : view.state === 'running'
                          ? t('import.running')
                          : view.imported === 0 && view.skipped > 0
                            ? t('import.allSkipped', { n: view.skipped })
                            : t('import.summary', {
                                chats: view.imported,
                                projects: view.projects.length,
                                notes: view.memory,
                              })
                    }
                    lines={2}
                    chevron
                    onPress={() => setOpen({ kind: 'import', id: view.id })}
                  />
                ))}
              </RowGroup>
            </Gutter>
          ) : null}
        </View>
      </MachineShell>

      {open?.kind === 'guide' && (
        <Sheet
          title={t('import.howToOf', { source: IMPORT_SOURCE_NAMES[open.source] })}
          onClose={() => setOpen(null)}
          footer={
            onOpenLink ? (
              <Button
                block
                leadingIcon="externalLink"
                onPress={() => onOpenLink(IMPORT_GUIDES[open.source].link)}
              >
                {t('import.openService', { source: IMPORT_SOURCE_NAMES[open.source] })}
              </Button>
            ) : undefined
          }
        >
          <View style={{ gap: theme.space(3) }}>
            {IMPORT_GUIDES[open.source].steps[locale].map((step, n) => (
              <Text key={n}>{`${n + 1}. ${step}`}</Text>
            ))}
          </View>
        </Sheet>
      )}

      {open?.kind === 'import' && shown && (
        <Sheet
          title={`${titleOf(shown, t)} · ${when(shown.started)}`}
          onClose={() => setOpen(null)}
          footer={
            shown.state !== 'running' ? (
              <Button
                variant="danger"
                block
                leadingIcon="trash"
                disabled={!live}
                onPress={() => setOpen({ kind: 'remove', id: shown.id })}
              >
                {t('import.remove')}
              </Button>
            ) : undefined
          }
        >
          <ImportDetails
            view={shown}
            live={live}
            onOpenProject={onOpenProject}
            onRename={(project, name) =>
              setOpen({ kind: 'rename', importId: shown.id, project, name })
            }
          />
        </Sheet>
      )}

      {open?.kind === 'rename' && (
        <Sheet
          title={t('import.rename')}
          onClose={() => setOpen({ kind: 'import', id: open.importId })}
          footer={
            <Button
              variant="primary"
              block
              disabled={!open.name.trim()}
              onPress={() => {
                onRenameProject?.(open.project, open.name.trim())
                setOpen({ kind: 'import', id: open.importId })
              }}
            >
              {t('import.renameSave')}
            </Button>
          }
        >
          <Input
            value={open.name}
            onChangeText={(name) => setOpen({ ...open, name })}
            accessibilityLabel={t('import.rename')}
            autoFocus
          />
        </Sheet>
      )}

      {open?.kind === 'remove' && (
        <ConfirmSheet
          title={t('import.removeTitle')}
          text={t('import.removeBody')}
          confirmLabel={t('import.remove')}
          destructive
          onConfirm={() => {
            onRemove?.(open.id)
            setOpen(null)
          }}
          onClose={() => setOpen({ kind: 'import', id: open.id })}
        />
      )}

      {open?.kind === 'memory' && (
        <Sheet
          title={t('import.memory')}
          onClose={() => setOpen(null)}
          unsaved={!!open.text.trim() && added === null}
          footer={
            <Button
              variant="primary"
              block
              disabled={!open.text.trim() || !live}
              onPress={async () => {
                const n = await onMemoryAdd?.(open.text)
                if (n !== undefined) {
                  setAdded(n)
                  setOpen({ kind: 'memory', text: '' })
                }
              }}
            >
              {t('import.memoryAdd')}
            </Button>
          }
        >
          <View style={{ gap: theme.space(3) }}>
            {added !== null && <Callout tone="ok">{t('import.memoryAdded', { n: added })}</Callout>}
            <Text>{t('import.memoryStep1')}</Text>
            {memoryPrompt !== undefined && (
              <View
                style={{
                  padding: theme.space(3),
                  borderRadius: theme.radius.md,
                  backgroundColor: theme.colors.muted,
                  gap: theme.space(2),
                }}
              >
                <Text variant="caption" tone="fg2" numberOfLines={6}>
                  {memoryPrompt}
                </Text>
                <Button
                  size="sm"
                  leadingIcon={copied ? 'check' : 'copy'}
                  onPress={() => {
                    onCopy?.(memoryPrompt)
                    setCopied(true)
                  }}
                >
                  {t(copied ? 'import.memoryCopied' : 'import.memoryCopy')}
                </Button>
              </View>
            )}
            <Text>{t('import.memoryStep2')}</Text>
            <Input
              rows={6}
              value={open.text}
              onChangeText={(text) => setOpen({ kind: 'memory', text })}
              accessibilityLabel={t('import.memoryAnswer')}
              placeholder={t('import.memoryAnswer')}
            />
          </View>
        </Sheet>
      )}
    </>
  )
}

/** What one import brought over: the counts, its projects, what the archive did not hold. */
function ImportDetails({
  view,
  live,
  onOpenProject,
  onRename,
}: {
  view: ImportView
  live: boolean
  onOpenProject?: (id: string) => void
  onRename: (project: string, name: string) => void
}) {
  const t = useT()
  const theme = useTheme()
  if (view.state === 'failed')
    return <Callout tone="crit">{view.error ?? t('import.failed')}</Callout>
  const missing = view.missing.pictures + view.missing.files
  return (
    <View style={{ gap: theme.space(4) }}>
      {view.state === 'running' && <ProgressBar value={importProgress(view)} />}
      <RowGroup>
        <Row
          icon="messageSquare"
          title={t('import.chats')}
          trailing={<Text variant="label">{view.imported}</Text>}
        />
        <Row
          icon="folder"
          title={t('import.personal')}
          trailing={<Text variant="label">{view.personal}</Text>}
        />
        <Row
          icon="brain"
          title={t('import.notes')}
          trailing={<Text variant="label">{view.memory}</Text>}
        />
        {view.skipped > 0 && (
          <Row
            icon="history"
            title={t('import.skipped')}
            subtitle={t('import.skippedHint')}
            lines={2}
            trailing={<Text variant="label">{view.skipped}</Text>}
          />
        )}
      </RowGroup>
      {view.projects.length > 0 && (
        <View style={{ gap: theme.space(2) }}>
          <SectionTitle>{t('import.projects')}</SectionTitle>
          <RowGroup>
            {view.projects.map((p) => (
              <Row
                key={p.id}
                icon="folderGit"
                title={p.name}
                subtitle={
                  p.unnamed ? t('import.projectUnnamed') : t('import.projectChats', { n: p.chats })
                }
                lines={2}
                chevron={!!onOpenProject}
                disabled={!live}
                onPress={onOpenProject ? () => onOpenProject(p.id) : undefined}
                actions={
                  p.unnamed ? (
                    <IconButton
                      icon="pencil"
                      label={t('import.rename')}
                      size="sm"
                      disabled={!live}
                      onPress={() => onRename(p.id, p.name)}
                    />
                  ) : undefined
                }
              />
            ))}
          </RowGroup>
        </View>
      )}
      {missing > 0 && (
        <Callout tone="neutral">
          {t('import.missing', { pictures: view.missing.pictures, files: view.missing.files })}
        </Callout>
      )}
    </View>
  )
}
