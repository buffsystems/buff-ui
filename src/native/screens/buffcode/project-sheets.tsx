/** @jsxRuntime automatic */
import { Button } from '../../Button.tsx'
import { Choice } from '../../Choice.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import '../../strings/project.ts'
import { useT } from '../../theme.tsx'
import { NoticesRow, type MuteView } from '../notifications/mute.tsx'

/**
 * The «…» of a project: its details, its instructions (#1008), its memory, delete — each offered
 * only where the host can do it.
 */
export function ProjectActionsSheet({
  name,
  onDetails,
  onInstructions,
  onMemory,
  mute = null,
  onNotices,
  onDelete,
  onClose,
}: {
  name: string
  /** «Изменить сведения…»: the name, the description, the colour. */
  onDetails?: () => void
  onInstructions?: () => void
  onMemory?: () => void
  /** What silences the project's notifications on this phone (#1243); null — they are on. */
  mute?: MuteView | null
  onNotices?: () => void
  onDelete?: () => void
  onClose?: () => void
}) {
  const t = useT()
  return (
    <Sheet title={name} onClose={onClose}>
      <RowGroup>
        {onDetails && <Row icon="pencil" title={t('project.detailsMenu')} onPress={onDetails} />}
        {onInstructions && (
          <Row icon="fileText" title={t('project.instructionsMenu')} onPress={onInstructions} />
        )}
        {onMemory && <Row icon="star" title={t('buffcode.projectMemory')} onPress={onMemory} />}
        {onNotices && <NoticesRow target="project" mute={mute} onPress={onNotices} />}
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
