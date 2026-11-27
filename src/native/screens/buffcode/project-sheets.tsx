/** @jsxRuntime automatic */
import { useState } from 'react'
import { Button } from '../../Button.tsx'
import { Choice } from '../../Choice.tsx'
import { Input } from '../../Field.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useT } from '../../theme.tsx'

/** A project's name: a new project's, or the one being renamed. */
export function ProjectNameSheet({
  name = '',
  creating = false,
  onSave,
  onClose,
}: {
  name?: string
  /** A new project: the sheet says what a project is. */
  creating?: boolean
  onSave?: (name: string) => void
  onClose?: () => void
}) {
  const t = useT()
  const [value, setValue] = useState(name)
  const ready = value.trim() !== '' && value.trim() !== name.trim()
  return (
    <Sheet
      title={t(creating ? 'buffcode.projectNew' : 'common.rename')}
      onClose={onClose}
      footer={
        <Button variant="primary" block disabled={!ready} onPress={() => onSave?.(value.trim())}>
          {t(creating ? 'buffcode.projectCreate' : 'common.save')}
        </Button>
      }
    >
      {creating && <Text tone="fg2">{t('buffcode.projectNewLead')}</Text>}
      <Input
        value={value}
        placeholder={t('buffcode.projectName')}
        accessibilityLabel={t('buffcode.projectName')}
        autoFocus
        onChangeText={setValue}
      />
    </Sheet>
  )
}

/** The «…» of a project: its memory, rename, delete — each offered only where the host can do it. */
export function ProjectActionsSheet({
  name,
  onMemory,
  onRename,
  onDelete,
  onClose,
}: {
  name: string
  onMemory?: () => void
  onRename?: () => void
  onDelete?: () => void
  onClose?: () => void
}) {
  const t = useT()
  return (
    <Sheet title={name} onClose={onClose}>
      <RowGroup>
        {onMemory && <Row icon="star" title={t('buffcode.projectMemory')} onPress={onMemory} />}
        {onRename && <Row icon="pencil" title={t('common.rename')} onPress={onRename} />}
        {onDelete && (
          <Row icon="trash" title={t('buffcode.projectDelete')} onPress={onDelete} destructive />
        )}
      </RowGroup>
    </Sheet>
  )
}

/**
 * «Delete the project?» (R3-09): the folder and its files always go, and it is said so; the
 * project's chats stay outside projects unless the person picks to delete them too — then the
 * button names what goes.
 */
export function DeleteProjectSheet({
  name,
  folder,
  chatsText,
  confirmLabel,
  deleteChats,
  onDeleteChats,
  onConfirm,
  onClose,
}: {
  name: string
  /** The folder as the person knows it: «projects/shop». */
  folder?: string
  /** «В проекте 3 чата. Что с ними сделать?»; absent — the project has no chats to ask about. */
  chatsText?: string
  /** «Удалить проект» / «Удалить проект и 3 чата». */
  confirmLabel: string
  deleteChats: boolean
  onDeleteChats?: (on: boolean) => void
  onConfirm?: () => void
  onClose?: () => void
}) {
  const t = useT()
  return (
    <Sheet
      title={t('buffcode.projectDeleteTitle', { name })}
      onClose={onClose}
      footer={
        <>
          <Button variant="destructive" block onPress={onConfirm}>
            {confirmLabel}
          </Button>
          <Button variant="ghost" block onPress={onClose}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      {/* A path says something to the owner of a computer; on a cloud machine it is noise. */}
      <Text tone="fg2">
        {folder ? t('buffcode.projectDeleteFolder', { folder }) : t('buffcode.projectDeleteCloud')}
      </Text>
      {chatsText && (
        <>
          <Text>{chatsText}</Text>
          <Choice
            label={t('buffcode.projectKeepChats')}
            hint={t('buffcode.projectKeepChatsHint')}
            picked={!deleteChats}
            onPress={() => onDeleteChats?.(false)}
          />
          <Choice
            label={t('buffcode.projectDeleteChats')}
            hint={t('buffcode.projectDeleteChatsHint')}
            picked={deleteChats}
            onPress={() => onDeleteChats?.(true)}
          />
        </>
      )}
    </Sheet>
  )
}
