/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
import { Choice } from '../../Choice.tsx'
import { Callout, EmptyState } from '../../Feedback.tsx'
import { Input } from '../../Field.tsx'
import { Icon } from '../../Icon.tsx'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup, SectionTitle } from '../../Row.tsx'
import { ConfirmSheet, Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import '../../strings/memory.ts'
import { useT, useTheme } from '../../theme.tsx'
import { ListSkeleton } from '../cabinet/parts.tsx'
import type { TimelineItem } from './model.ts'
import { Gutter, isLive, MachineShell } from './shell.tsx'

/** One thing the agent remembers. */
export interface MemoryNoteRow {
  id: string
  text: string
  /** «вчера» — when it was saved, where the machine says. */
  when?: string
}

/** The notes of one scope — the account's, or a project's. */
export interface MemoryScopeView {
  /** These notes reach the chats. */
  enabled: boolean
  notes: MemoryNoteRow[]
  /** More notes than a chat takes: the oldest are left out. */
  over?: boolean
  /** The scope's standing instructions, as written. */
  instructions: string
}

export type MemoryScopeId = 'account' | 'project'

type Editing =
  | { kind: 'note'; scope: MemoryScopeId; id?: string; text: string; was: string }
  | { kind: 'instructions'; scope: MemoryScopeId; text: string; was: string }
  | { kind: 'remove'; scope: MemoryScopeId; note: MemoryNoteRow }
  | null

/**
 * What the agent remembers across chats (#972: PR-05, PR-06): the standing instructions and the
 * notes of the account and of a project — read, written, switched off. The web client has had
 * this; the phone showed none of it, though the same memory shapes every answer there.
 */
export function MemoryScreen({
  install,
  status,
  loading = false,
  failed = false,
  enabled,
  account,
  project,
  projectName,
  useAccount,
  onEnabled,
  onScopeEnabled,
  onUseAccount,
  onPickProject,
  onSaveNote,
  onRemoveNote,
  onSaveInstructions,
  onRetry,
  onMenu,
}: {
  install: Install
  status: InstallStatus
  loading?: boolean
  /** Memory could not be read — an old machine has none: a line and «Повторить». */
  failed?: boolean
  /** Memory as a whole: instructions and notes alike. */
  enabled: boolean
  account?: MemoryScopeView
  /** The chosen project's memory; absent — the machine has no project to show. */
  project?: MemoryScopeView
  projectName?: string
  /** The account's notes also reach the project's chats. */
  useAccount?: boolean
  onEnabled?: (on: boolean) => void
  onScopeEnabled?: (scope: MemoryScopeId, on: boolean) => void
  onUseAccount?: (on: boolean) => void
  /** Another project's memory; absent — there is one project. */
  onPickProject?: () => void
  /** A new note (no `id`) or a changed one. */
  onSaveNote?: (scope: MemoryScopeId, text: string, id?: string) => void
  onRemoveNote?: (scope: MemoryScopeId, id: string) => void
  onSaveInstructions?: (scope: MemoryScopeId, text: string) => void
  onRetry?: () => void
  onMenu?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const live = isLive(status)
  const [editing, setEditing] = useState<Editing>(null)
  const scope = (id: MemoryScopeId, view: MemoryScopeView, title: string, hint: string) => (
    <View style={{ gap: theme.space(3) }}>
      <Gutter gap={theme.space(2)}>
        <SectionTitle>{title}</SectionTitle>
        <Choice
          multiple
          label={t('memory.scopeOn')}
          hint={hint}
          picked={view.enabled}
          disabled={!live || !enabled}
          onPress={() => onScopeEnabled?.(id, !view.enabled)}
        />
        {id === 'project' && useAccount !== undefined && (
          <Choice
            multiple
            label={t('memory.useAccount')}
            hint={t('memory.useAccountHint')}
            picked={useAccount}
            disabled={!live || !enabled}
            onPress={() => onUseAccount?.(!useAccount)}
          />
        )}
      </Gutter>
      <Gutter>
        <RowGroup>
          <Row
            icon="fileText"
            title={t('memory.instructions')}
            subtitle={view.instructions.trim() || t('memory.instructionsEmpty')}
            lines={2}
            chevron
            disabled={!live}
            onPress={() =>
              setEditing({
                kind: 'instructions',
                scope: id,
                text: view.instructions,
                was: view.instructions,
              })
            }
          />
        </RowGroup>
      </Gutter>
      {view.over && (
        <Gutter>
          <Callout tone="warn">{t('memory.over')}</Callout>
        </Gutter>
      )}
      <Gutter>
        <RowGroup>
          {view.notes.map((note) => (
            <Row
              key={note.id}
              icon="star"
              title={note.text}
              {...(note.when ? { subtitle: note.when } : {})}
              lines={3}
              disabled={!live}
              onPress={() =>
                setEditing({
                  kind: 'note',
                  scope: id,
                  id: note.id,
                  text: note.text,
                  was: note.text,
                })
              }
              actions={
                <IconButton
                  icon="trash"
                  label={t('memory.removeNote')}
                  size="sm"
                  disabled={!live}
                  onPress={() => setEditing({ kind: 'remove', scope: id, note })}
                />
              }
            />
          ))}
          <Row
            icon="plus"
            title={t('memory.addNote')}
            disabled={!live}
            onPress={() => setEditing({ kind: 'note', scope: id, text: '', was: '' })}
          />
        </RowGroup>
      </Gutter>
    </View>
  )
  const text = editing && editing.kind !== 'remove' ? editing.text : ''
  return (
    <>
      <MachineShell install={install} status={status} title={t('memory.title')} onMenu={onMenu}>
        <View style={{ gap: theme.space(5), paddingVertical: theme.space(4) }}>
          {loading ? (
            <Gutter>
              <ListSkeleton rows={4} />
            </Gutter>
          ) : failed || !account ? (
            <EmptyState
              icon="star"
              title={t('memory.failed')}
              text={t('memory.failedText')}
              action={onRetry ? { label: t('common.retry'), onPress: onRetry } : undefined}
            />
          ) : (
            <>
              <Gutter gap={theme.space(2)}>
                <Text tone="fg2">{t('memory.lead')}</Text>
                <Choice
                  multiple
                  label={t('memory.all')}
                  hint={t(enabled ? 'memory.allHint' : 'memory.offLead')}
                  picked={enabled}
                  disabled={!live}
                  onPress={() => onEnabled?.(!enabled)}
                />
              </Gutter>
              {scope('account', account, t('memory.accountNotes'), t('memory.accountNotesHint'))}
              {project && (
                <>
                  {onPickProject && (
                    <Gutter>
                      <RowGroup>
                        <Row
                          icon="folderGit"
                          title={t('memory.project')}
                          subtitle={projectName ?? ''}
                          trailing={
                            <Icon
                              name="chevronDown"
                              size={18}
                              color={theme.colors.mutedForeground}
                            />
                          }
                          onPress={onPickProject}
                        />
                      </RowGroup>
                    </Gutter>
                  )}
                  {scope(
                    'project',
                    project,
                    onPickProject || !projectName
                      ? t('memory.projectNotes')
                      : t('memory.projectNotesOf', { name: projectName }),
                    t('memory.projectNotesHint'),
                  )}
                </>
              )}
            </>
          )}
        </View>
      </MachineShell>
      {editing && editing.kind !== 'remove' && (
        <Sheet
          title={t(
            editing.kind === 'instructions'
              ? 'memory.instructions'
              : editing.id
                ? 'memory.editNote'
                : 'memory.addNote',
          )}
          onClose={() => setEditing(null)}
          unsaved={editing.text !== editing.was}
          footer={
            <Button
              variant="primary"
              block
              disabled={editing.kind === 'note' && !text.trim()}
              onPress={() => {
                if (editing.kind === 'instructions') onSaveInstructions?.(editing.scope, text)
                else onSaveNote?.(editing.scope, text.trim(), editing.id)
                setEditing(null)
              }}
            >
              {t('common.save')}
            </Button>
          }
        >
          <Input
            rows={editing.kind === 'instructions' ? 8 : 4}
            value={text}
            onChangeText={(next) => setEditing({ ...editing, text: next })}
            placeholder={t(
              editing.kind === 'instructions'
                ? 'memory.instructionsPlaceholder'
                : 'memory.notePlaceholder',
            )}
            accessibilityLabel={t(
              editing.kind === 'instructions' ? 'memory.instructionsField' : 'memory.note',
            )}
            autoFocus
          />
        </Sheet>
      )}
      {editing?.kind === 'remove' && (
        <ConfirmSheet
          title={t('memory.removeTitle')}
          text={editing.note.text}
          confirmLabel={t('common.delete')}
          destructive
          onConfirm={() => {
            onRemoveNote?.(editing.scope, editing.note.id)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

type MemoryItem = Extract<TimelineItem, { kind: 'memory' }>

/**
 * «Сохранено в память» in the chat: what the agent just remembered, with the way to take it
 * back — and, once it is taken back or changed, said so (R3-07).
 */
export function MemorySaved({ item, onForget }: { item: MemoryItem; onForget?: () => void }) {
  const t = useT()
  const theme = useTheme()
  const label = t(
    item.status === 'removed'
      ? 'memory.removed'
      : item.status === 'edited'
        ? 'memory.edited'
        : 'memory.saved',
  )
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2), minHeight: 36 }}
    >
      <Icon name="star" size={14} color={theme.colors.mutedForeground} />
      <View style={{ flex: 1 }}>
        <Text variant="caption" tone="muted">
          {label}
        </Text>
        <Text
          variant="caption"
          tone="fg2"
          numberOfLines={2}
          style={item.status === 'removed' ? { textDecorationLine: 'line-through' } : undefined}
        >
          {item.text}
        </Text>
      </View>
      {onForget && item.status !== 'removed' && (
        <Button
          size="sm"
          variant="ghost"
          accessibilityLabel={`${t('memory.removeNote')}: ${item.text}`}
          onPress={onForget}
        >
          {t('memory.undo')}
        </Button>
      )}
    </View>
  )
}
